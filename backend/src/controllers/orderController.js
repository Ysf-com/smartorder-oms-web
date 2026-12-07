const pool = require("../config/db");

// Pemetaan status Database <-> Label UI Indonesia
const DB_TO_UI_STATUS = {
  DRAFT: "Quotation",
  QUOTATION: "Quotation",
  QUOTATION_SENT: "Quotation",
  WAITING_DP: "Menunggu DP",
  DP_PENDING: "Menunggu DP",
  IN_PRODUCTION: "Produksi",
  PRODUCTION: "Produksi",
  READY_TO_SHIP: "Siap Dikirim",
  READY: "Siap Dikirim",
  COMPLETED: "Selesai",
  DONE: "Selesai",
};

const UI_TO_DB_STATUS = {
  Quotation: "QUOTATION",
  "Menunggu DP": "WAITING_DP",
  Produksi: "IN_PRODUCTION",
  "Siap Dikirim": "READY_TO_SHIP",
  Selesai: "COMPLETED",
};

function mapDbStatusToUi(dbStatus) {
  if (!dbStatus) return "Quotation";
  return DB_TO_UI_STATUS[String(dbStatus).toUpperCase()] || dbStatus;
}

function mapUiStatusToDb(uiStatus) {
  if (!uiStatus) return "QUOTATION";
  return UI_TO_DB_STATUS[uiStatus] || String(uiStatus).toUpperCase();
}

function formatDateId(dateInput) {
  if (!dateInput) return "-";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

function parseDateInputToIso(dateStr) {
  if (!dateStr) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    return dateStr.trim();
  }
  const months = {
    jan: "01",
    feb: "02",
    mar: "03",
    apr: "04",
    mei: "05",
    may: "05",
    jun: "06",
    jul: "07",
    agu: "08",
    aug: "08",
    sep: "09",
    okt: "10",
    oct: "10",
    nov: "11",
    des: "12",
    dec: "12",
  };
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length === 3) {
    const day = parts[0].padStart(2, "0");
    const month = months[parts[1].toLowerCase().slice(0, 3)];
    const year = parts[2];
    if (month && /^\d{4}$/.test(year)) {
      return `${year}-${month}-${day}`;
    }
  }
  const parsed = new Date(dateStr);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return null;
}

function formatSizeBreakdown(sizeBreakdown) {
  if (!sizeBreakdown || typeof sizeBreakdown !== "object") return "-";
  const entries = Object.entries(sizeBreakdown)
    .map(([sz, info]) => {
      const qty = typeof info === "object" && info !== null ? info.qty : info;
      return qty ? `${sz} (${qty})` : null;
    })
    .filter(Boolean);
  return entries.length > 0 ? entries.join(", ") : "-";
}

function parseSizesTextToJson(sizesText) {
  if (!sizesText || typeof sizesText !== "string") return null;
  const result = {};
  const parts = sizesText.split(",");
  let totalQty = 0;

  for (const part of parts) {
    const match = part.trim().match(/^([A-Za-z0-9\s]+?)\s*\((\d+)\)$/);
    if (match) {
      const sz = match[1].trim();
      const qty = parseInt(match[2], 10);
      if (!Number.isNaN(qty) && qty > 0) {
        result[sz] = { qty, surcharge: 0 };
        totalQty += qty;
      }
    }
  }

  return Object.keys(result).length > 0 ? { breakdown: result, totalQty } : null;
}

function getSleeveDescription(sleeveType) {
  const s = (sleeveType || "").toLowerCase();
  if (s.includes("short")) return "Lengan Pendek";
  if (s.includes("long")) return "Lengan Panjang";
  if (s.includes("raglan")) return "Lengan Raglan";
  return "";
}

function extractSavedMethodAndCustomPos(customPrintNotes) {
  if (!customPrintNotes || typeof customPrintNotes !== "string") {
    return { savedMethod: null, savedCustomPos: null };
  }
  const segments = customPrintNotes.split("|").map((s) => s.trim());
  let savedMethod = null;
  let savedCustomPos = null;

  for (const seg of segments) {
    if (seg.toLowerCase().startsWith("metode:")) {
      savedMethod = seg.slice(7).trim();
    } else if (seg.toLowerCase().startsWith("posisi kustom:")) {
      savedCustomPos = seg.slice(14).trim();
    }
  }

  return { savedMethod, savedCustomPos };
}

function buildOrderViewModel(row, items = [], payments = [], statusLogs = []) {
  const primaryItem = items[0] || {};
  const totalQty =
    items.reduce((sum, it) => sum + (Number(it.total_qty) || 0), 0) ||
    Number(primaryItem.total_qty) ||
    0;

  const productBaseName = primaryItem.product_name || "Produk Custom";
  const materialName = primaryItem.material || "";
  const fullProductName = materialName
    ? `${productBaseName} ${materialName}`
    : productBaseName;

  const colorName = primaryItem.color_name || "Standar";
  const sleeveType = primaryItem.sleeve_type || "None";
  const printCode = primaryItem.print_code || "A.custom";

  const { savedMethod, savedCustomPos } = extractSavedMethodAndCustomPos(
    primaryItem.custom_print_notes
  );
  const customMethod =
    savedMethod || primaryItem.custom_method || "Sablon DTF";

  const productSummary =
    items.length > 1
      ? `${productBaseName} • ${colorName} • ${totalQty} pcs (+${items.length - 1} item)`
      : `${productBaseName} • ${colorName} • ${totalQty} pcs`;

  const subtotal = Number(row.subtotal) || 0;
  const discount = Number(row.discount_amount) || 0;
  const total = Number(row.total_amount) || Math.max(0, subtotal - discount);

  const verifiedPayments = payments.filter(
    (p) => String(p.status).toUpperCase() === "VERIFIED"
  );
  const dpPaidFromPayments = verifiedPayments.reduce(
    (sum, p) => sum + (Number(p.amount) || 0),
    0
  );

  const uiStatus = mapDbStatusToUi(row.status);
  const dpPaid =
    uiStatus === "Selesai"
      ? total
      : dpPaidFromPayments > 0
      ? dpPaidFromPayments
      : Number(row.dp_amount) || 0;

  const aiDays = Number(row.ai_predicted_days) || 7;
  const orderDateObj = row.order_date ? new Date(row.order_date) : new Date();
  const aiFinishObj = new Date(orderDateObj);
  aiFinishObj.setDate(aiFinishObj.getDate() + aiDays);

  let aiDiffText = "Sesuai jadwal deadline";
  if (row.deadline_date) {
    const deadlineObj = new Date(row.deadline_date);
    const diffDays = Math.round(
      (deadlineObj.getTime() - aiFinishObj.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays > 0) {
      aiDiffText = `${diffDays} hari sebelum deadline`;
    } else if (diffDays === 0) {
      aiDiffText = "Tepat pada hari deadline";
    } else {
      aiDiffText = `${Math.abs(diffDays)} hari melewati deadline`;
    }
  }

  return {
    dbId: row.id,
    id: row.order_code,
    date: formatDateId(row.order_date),
    rawOrderDate: row.order_date,
    customer: row.customer_institution || row.customer_name || "-",
    contact: row.customer_name || "-",
    phone: row.customer_phone || "-",
    address: row.shipping_address || "-",
    product: productSummary,
    productName: fullProductName,
    method: customMethod,
    color: colorName,
    sleeveType,
    sleeveDesc: getSleeveDescription(sleeveType),
    sizes: formatSizeBreakdown(primaryItem.size_breakdown),
    printPosition: printCode,
    customPosition:
      printCode === "A.custom"
        ? savedCustomPos ||
          primaryItem.print_details ||
          "posisi kustom lainnya"
        : primaryItem.print_details || `Katalog Posisi ${printCode}`,
    quantity: totalQty,
    notes: row.notes || primaryItem.production_notes || "-",
    subtotal,
    discount,
    discountNote: "",
    total,
    dpPaid,
    status: uiStatus,
    deadline: formatDateId(row.deadline_date),
    rawDeadline: row.deadline_date,
    aiEstimationDays: aiDays,
    aiFinishDate: formatDateId(aiFinishObj),
    aiDiffText,
    aiQueueLoad: `Normal (${totalQty} pcs ${customMethod} ${productBaseName})`,
    items,
    payments,
    statusLogs: statusLogs.map((log) => ({
      id: log.id,
      fromStatus: mapDbStatusToUi(log.from_status),
      toStatus: mapDbStatusToUi(log.to_status),
      notes: log.notes,
      changedAt: formatDateId(log.created_at),
    })),
  };
}

// GET /api/orders/catalog
const getOrderCatalog = async (req, res) => {
  try {
    const [productsRes, printConfigsRes, colorsRes, sleevesRes, methodsRes] =
      await Promise.all([
        pool.query(
          `SELECT id, code, name FROM products WHERE is_active = true ORDER BY id ASC`
        ),
        pool.query(
          `SELECT ppc.id, p.name AS product_name, p.code AS product_code,
                  ppc.code, ppc.custom_method, ppc.name, ppc.print_details
           FROM product_print_configs ppc
           JOIN products p ON p.id = ppc.product_id
           WHERE ppc.is_active = true
           ORDER BY ppc.id ASC`
        ),
        pool.query(
          `SELECT id, catalog_number, name, hex_code
           FROM product_colors
           WHERE is_active = true
           ORDER BY catalog_number ASC NULLS LAST, id ASC`
        ),
        pool.query(
          `SELECT DISTINCT sleeve_type FROM product_price_rules WHERE sleeve_type IS NOT NULL`
        ),
        pool.query(
          `SELECT DISTINCT custom_method FROM product_print_configs WHERE custom_method IS NOT NULL`
        ),
      ]);

    const dbSleeves = sleevesRes.rows.map((r) => r.sleeve_type);
    const allSleeves = Array.from(
      new Set([
        ...dbSleeves,
        "Short Sleeve",
        "Short Sleeve Anak",
        "Short Sleeve Oversize",
        "Short Sleeve Slimfit",
        "Long Sleeve",
        "Long Sleeve Anak",
        "Rib Long Sleeve",
        "Raglan",
        "None",
        "lainnya",
      ])
    );

    const dbMethods = methodsRes.rows.map((r) => r.custom_method);
    const allMethods = Array.from(
      new Set([
        ...dbMethods,
        "Sablon DTF",
        "Sablon UV",
        "Sablon Polyflex Glow in The Dark",
        "Sablon Polyflex Bludru",
        "Sablon Polyflex Metallic",
        "Bordir Komputer",
        "lainnya",
      ])
    );

    res.json({
      products: productsRes.rows,
      printConfigs: printConfigsRes.rows,
      colors: colorsRes.rows,
      sleeveTypes: allSleeves,
      customizationTypes: allMethods,
    });
  } catch (err) {
    console.error("Error getOrderCatalog:", err);
    res.status(500).json({ message: "Gagal mengambil master katalog produk." });
  }
};

// GET /api/orders
const getAllOrders = async (req, res) => {
  try {
    const ordersRes = await pool.query(`
      SELECT *
      FROM orders
      ORDER BY created_at DESC, id DESC
    `);

    if (ordersRes.rows.length === 0) {
      return res.json([]);
    }

    const orderIds = ordersRes.rows.map((o) => o.id);

    const [itemsRes, paymentsRes] = await Promise.all([
      pool.query(
        `
        SELECT
          oi.*,
          p.code AS product_code,
          p.name AS product_name,
          pc.name AS color_name,
          pc.hex_code AS color_hex,
          ppc.code AS print_code,
          ppc.custom_method,
          ppc.print_details
        FROM order_items oi
        LEFT JOIN products p ON p.id = oi.product_id
        LEFT JOIN product_colors pc ON pc.id = oi.color_id
        LEFT JOIN product_print_configs ppc ON ppc.id = oi.print_config_id
        WHERE oi.order_id = ANY($1::int[])
        ORDER BY oi.id ASC
        `,
        [orderIds]
      ),
      pool.query(
        `
        SELECT *
        FROM payments
        WHERE order_id = ANY($1::int[])
        ORDER BY id ASC
        `,
        [orderIds]
      ),
    ]);

    const itemsByOrder = new Map();
    for (const item of itemsRes.rows) {
      if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
      itemsByOrder.get(item.order_id).push(item);
    }

    const paymentsByOrder = new Map();
    for (const pay of paymentsRes.rows) {
      if (!paymentsByOrder.has(pay.order_id)) {
        paymentsByOrder.set(pay.order_id, []);
      }
      paymentsByOrder.get(pay.order_id).push(pay);
    }

    const formatted = ordersRes.rows.map((orderRow) =>
      buildOrderViewModel(
        orderRow,
        itemsByOrder.get(orderRow.id) || [],
        paymentsByOrder.get(orderRow.id) || []
      )
    );

    res.json(formatted);
  } catch (err) {
    console.error("Error getAllOrders:", err);
    res.status(500).json({ message: "Gagal mengambil daftar pesanan." });
  }
};

// GET /api/orders/:id (bisa pakai order_code seperti QAOS-202611-001 atau numeric id)
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const isNumeric = /^\d+$/.test(id);

    const orderRes = await pool.query(
      isNumeric
        ? "SELECT * FROM orders WHERE id = $1"
        : "SELECT * FROM orders WHERE order_code = $1",
      [isNumeric ? Number(id) : id]
    );

    if (orderRes.rows.length === 0) {
      return res.status(404).json({ message: "Pesanan tidak ditemukan." });
    }

    const orderRow = orderRes.rows[0];

    const [itemsRes, paymentsRes, logsRes] = await Promise.all([
      pool.query(
        `
        SELECT
          oi.*,
          p.code AS product_code,
          p.name AS product_name,
          pc.name AS color_name,
          pc.hex_code AS color_hex,
          ppc.code AS print_code,
          ppc.custom_method,
          ppc.print_details
        FROM order_items oi
        LEFT JOIN products p ON p.id = oi.product_id
        LEFT JOIN product_colors pc ON pc.id = oi.color_id
        LEFT JOIN product_print_configs ppc ON ppc.id = oi.print_config_id
        WHERE oi.order_id = $1
        ORDER BY oi.id ASC
        `,
        [orderRow.id]
      ),
      pool.query(
        "SELECT * FROM payments WHERE order_id = $1 ORDER BY id ASC",
        [orderRow.id]
      ),
      pool.query(
        "SELECT * FROM order_status_logs WHERE order_id = $1 ORDER BY created_at ASC, id ASC",
        [orderRow.id]
      ),
    ]);

    const detail = buildOrderViewModel(
      orderRow,
      itemsRes.rows,
      paymentsRes.rows,
      logsRes.rows
    );

    res.json(detail);
  } catch (err) {
    console.error("Error getOrderById:", err);
    res.status(500).json({ message: "Gagal mengambil detail pesanan." });
  }
};

// PATCH /api/orders/:id/status
const updateOrderStatus = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    if (!status) {
      return res.status(400).json({ message: "Status baru wajib diisi." });
    }

    const isNumeric = /^\d+$/.test(id);
    await client.query("BEGIN");

    const existingRes = await client.query(
      isNumeric
        ? "SELECT * FROM orders WHERE id = $1 FOR UPDATE"
        : "SELECT * FROM orders WHERE order_code = $1 FOR UPDATE",
      [isNumeric ? Number(id) : id]
    );

    if (existingRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Pesanan tidak ditemukan." });
    }

    const existingOrder = existingRes.rows[0];
    const nextDbStatus = mapUiStatusToDb(status);

    await client.query(
      `
      UPDATE orders
      SET status = $1,
          updated_at = NOW()
      WHERE id = $2
      `,
      [nextDbStatus, existingOrder.id]
    );

    await client.query(
      `
      INSERT INTO order_status_logs (order_id, from_status, to_status, notes)
      VALUES ($1, $2, $3, $4)
      `,
      [
        existingOrder.id,
        existingOrder.status,
        nextDbStatus,
        notes || `Status diperbarui menjadi ${status}`,
      ]
    );

    if (status === "Selesai") {
      const payRes = await client.query(
        "SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE order_id = $1 AND status = 'VERIFIED'",
        [existingOrder.id]
      );
      const alreadyPaid = Number(payRes.rows[0].paid) || 0;
      const totalAmount = Number(existingOrder.total_amount) || 0;
      const remaining = Math.max(0, totalAmount - alreadyPaid);

      if (remaining > 0) {
        await client.query(
          `
          INSERT INTO payments (order_id, payment_stage, amount, payment_method, status, paid_at)
          VALUES ($1, 'FINAL', $2, 'Pelunasan Admin', 'VERIFIED', NOW())
          `,
          [existingOrder.id, remaining]
        );
      }
    }

    await client.query("COMMIT");

    req.params.id = String(existingOrder.id);
    return getOrderById(req, res);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Error updateOrderStatus:", err);
    res.status(500).json({ message: "Gagal memperbarui status pesanan." });
  } finally {
    client.release();
  }
};

// PUT /api/orders/:id
const updateOrderDetails = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const {
      customer,
      contact,
      phone,
      address,
      color,
      sleeve,
      sleeveType,
      method,
      sizes,
      printPosition,
      customPosition,
      deadline,
      notes,
      subtotal,
      discount,
      total,
    } = req.body;

    const isNumeric = /^\d+$/.test(id);
    await client.query("BEGIN");

    const existingRes = await client.query(
      isNumeric
        ? "SELECT * FROM orders WHERE id = $1 FOR UPDATE"
        : "SELECT * FROM orders WHERE order_code = $1 FOR UPDATE",
      [isNumeric ? Number(id) : id]
    );

    if (existingRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Pesanan tidak ditemukan." });
    }

    const existingOrder = existingRes.rows[0];

    const nextSubtotal =
      subtotal !== undefined ? Number(subtotal) : Number(existingOrder.subtotal);
    const nextDiscount =
      discount !== undefined
        ? Number(discount)
        : Number(existingOrder.discount_amount);
    const nextTotal =
      total !== undefined
        ? Number(total)
        : Math.max(0, nextSubtotal - nextDiscount);

    const parsedDeadline =
      parseDateInputToIso(deadline) || existingOrder.deadline_date;

    await client.query(
      `
      UPDATE orders
      SET customer_institution = COALESCE($1, customer_institution),
          customer_name = COALESCE($2, customer_name),
          customer_phone = COALESCE($3, customer_phone),
          shipping_address = COALESCE($4, shipping_address),
          deadline_date = $5,
          notes = COALESCE($6, notes),
          subtotal = $7,
          discount_amount = $8,
          total_amount = $9,
          updated_at = NOW()
      WHERE id = $10
      `,
      [
        customer ?? existingOrder.customer_institution,
        contact ?? existingOrder.customer_name,
        phone ?? existingOrder.customer_phone,
        address ?? existingOrder.shipping_address,
        parsedDeadline,
        notes ?? existingOrder.notes,
        nextSubtotal,
        nextDiscount,
        nextTotal,
        existingOrder.id,
      ]
    );

    const itemRes = await client.query(
      "SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC LIMIT 1",
      [existingOrder.id]
    );

    if (itemRes.rows.length > 0) {
      const firstItem = itemRes.rows[0];
      let nextColorId = firstItem.color_id;
      let nextPrintConfigId = firstItem.print_config_id;

      if (color) {
        const colorLookup = await client.query(
          "SELECT id FROM product_colors WHERE LOWER(name) = LOWER($1) LIMIT 1",
          [color.trim()]
        );
        if (colorLookup.rows.length > 0) {
          nextColorId = colorLookup.rows[0].id;
        }
      }

      if (printPosition && firstItem.product_id) {
        const printLookup = await client.query(
          `
          SELECT id FROM product_print_configs
          WHERE product_id = $1 AND LOWER(code) = LOWER($2)
          LIMIT 1
          `,
          [firstItem.product_id, printPosition.trim()]
        );
        if (printLookup.rows.length > 0) {
          nextPrintConfigId = printLookup.rows[0].id;
        }
      }

      const parsedSizes = parseSizesTextToJson(sizes);
      const nextSleeve = sleeveType || sleeve || firstItem.sleeve_type;

      const noteSegments = [];
      if (method) noteSegments.push(`Metode: ${method.trim()}`);
      if (printPosition === "A.custom" && customPosition) {
        noteSegments.push(`Posisi Kustom: ${customPosition.trim()}`);
      }
      const nextCustomPrintNotes =
        noteSegments.length > 0
          ? noteSegments.join(" | ")
          : firstItem.custom_print_notes;

      await client.query(
        `
        UPDATE order_items
        SET color_id = $1,
            print_config_id = $2,
            sleeve_type = $3,
            size_breakdown = COALESCE($4::jsonb, size_breakdown),
            total_qty = COALESCE($5, total_qty),
            line_total = $6,
            custom_print_notes = $7
        WHERE id = $8
        `,
        [
          nextColorId,
          nextPrintConfigId,
          nextSleeve,
          parsedSizes ? JSON.stringify(parsedSizes.breakdown) : null,
          parsedSizes ? parsedSizes.totalQty : null,
          nextSubtotal,
          nextCustomPrintNotes,
          firstItem.id,
        ]
      );
    }

    await client.query("COMMIT");

    req.params.id = String(existingOrder.id);
    return getOrderById(req, res);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Error updateOrderDetails:", err);
    res.status(500).json({ message: "Gagal menyimpan perubahan pesanan." });
  } finally {
    client.release();
  }
};

module.exports = {
  getAllOrders,
  getOrderCatalog,
  getOrderById,
  updateOrderStatus,
  updateOrderDetails,
};