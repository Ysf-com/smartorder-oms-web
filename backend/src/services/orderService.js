const pool = require("../config/db");

function parseDateInputToIso(dateStr) {
  if (!dateStr) return null;
  const value = String(dateStr).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}
async function getOrderCatalog() {
  try {
  const [productsRes, printConfigsRes, colorsRes, sleevesRes, methodsRes,
    materialsRes, availableSizesRes, priceRulesRes, productColorsRes, sleeveCatalogRes, sizesRes] =
      await Promise.all([
        pool.query(
          `SELECT id, code, name, min_grosir_qty FROM products WHERE is_active = true ORDER BY id ASC`
        ),
        pool.query(
          `SELECT ppc.print_config_id AS id, ppc.id AS product_product_config_id,
                  p.name AS product_name, p.code AS product_code,
                  pc.customization_code AS code, pc.custom_method,
                  pc.print_details AS name, pc.print_details
           FROM product_print_configs ppc
           JOIN products p ON p.id = ppc.product_id
           JOIN print_configs pc ON pc.id = ppc.print_config_id
           WHERE ppc.is_active = true AND pc.is_active = true
           ORDER BY ppc.id ASC`
        ),
        pool.query(
          `SELECT id, catalog_number, name, hex_code
           FROM colors
           WHERE is_active = true
           ORDER BY catalog_number ASC NULLS LAST, id ASC`
        ),
        pool.query(
          `SELECT DISTINCT st.name AS sleeve_type FROM product_price_rules pr
           JOIN sleeve_types st ON st.id = pr.sleeve_type_id`
        ),
        pool.query(
          `SELECT DISTINCT custom_method FROM print_configs WHERE custom_method IS NOT NULL`
        ),
        pool.query(
          `SELECT m.id, m.code, m.name, pm.product_id
           FROM materials m JOIN product_materials pm ON pm.material_id = m.id
           WHERE m.is_active = true ORDER BY m.name, pm.product_id`
        ),
        pool.query(
          `SELECT pas.product_id, pas.material_id, pas.sleeve_type_id,
                  st.name AS sleeve_type, pas.size_id, s.code AS size_code, s.sort_order
           FROM product_available_sizes pas
           JOIN sizes s ON s.id = pas.size_id
           LEFT JOIN sleeve_types st ON st.id = pas.sleeve_type_id
           ORDER BY pas.product_id, pas.material_id, st.name NULLS FIRST, s.sort_order, s.code`
        ),
        pool.query(
          `SELECT id, product_id, material_id, sleeve_type_id, size_id,
                  print_config_id, price_tier, selling_price
           FROM product_price_rules ORDER BY product_id, material_id, size_id, price_tier`
        ),
        pool.query(
          `SELECT product_id, color_id FROM product_colors ORDER BY product_id, color_id`
        ),
        pool.query(`SELECT id, name FROM sleeve_types WHERE is_active = true ORDER BY name`),
        pool.query(`SELECT id, code, sort_order FROM sizes ORDER BY sort_order, code`),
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
        "Raglan Long Sleeve",
        "Raglan Short Sleeve",
        "Raglan 3/4",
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

    return {
      products: productsRes.rows,
      printConfigs: printConfigsRes.rows,
      colors: colorsRes.rows,
      sleeveTypes: allSleeves,
      customizationTypes: allMethods,
      materials: materialsRes.rows,
      availableSizes: availableSizesRes.rows,
      priceRules: priceRulesRes.rows,
      productColors: productColorsRes.rows,
      sleeveCatalog: sleeveCatalogRes.rows,
      sizes: sizesRes.rows,
    };
  } catch (err) {
    console.error("Error getOrderCatalog:", err);
    throw err;
  }
};

// GET /api/orders

async function createOrder(body) {
  const client = await pool.connect();
  let createdOrderId;
  try {
    const customerName = String(body.customer_name || "").trim();
    const whatsapp = String(body.customer_whatsapp || "").trim();
    const items = Array.isArray(body.items) ? body.items : [];
    const orderDate = parseDateInputToIso(String(body.order_date || ""));
    const deadline = parseDateInputToIso(String(body.deadline || ""));
    const finalPaymentDueDate = body.final_payment_due_date
      ? parseDateInputToIso(String(body.final_payment_due_date))
      : null;

    if (!customerName || !whatsapp || !orderDate || !deadline || items.length === 0) {
      throw Object.assign(new Error("Nama pemesan, WhatsApp, tanggal pesanan, tenggat, dan minimal satu item wajib diisi."), { status: 400 });
    }
    if (body.final_payment_due_date && !finalPaymentDueDate) {
      throw Object.assign(new Error("Batas pelunasan tidak valid."), { status: 400 });
    }

    await client.query("BEGIN");
    const orderMonth = orderDate.slice(0, 7).replace("-", "");
    const numberPrefix = `QAOS-${orderMonth}-`;
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [numberPrefix]);
    const numberRes = await client.query(
      `SELECT COALESCE(MAX(NULLIF(regexp_replace(order_number, '^.*-', ''), '')::integer), 0) + 1 AS next_number
       FROM orders WHERE order_number LIKE $1`,
      [`${numberPrefix}%`]
    );
    const orderNumber = `${numberPrefix}${String(numberRes.rows[0].next_number).padStart(3, "0")}`;

    let subtotal = 0;
    const preparedItems = [];
    for (const [itemIndex, item] of items.entries()) {
      const productId = Number(item.product_id);
      const materialId = Number(item.material_id);
      const printConfigId = item.print_config_id ? Number(item.print_config_id) : null;
      const sleeveTypeId = item.sleeve_type_id && item.sleeve_type_id !== "none" ? Number(item.sleeve_type_id) : null;
      const quantities = item.quantities && typeof item.quantities === "object"
        ? Object.entries(item.quantities).filter(([, qty]) => Number(qty) > 0)
        : [];
      const totalQuantity = quantities.reduce((sum, [, qty]) => sum + Number(qty), 0);
      if (!productId || !materialId || !totalQuantity) {
        throw Object.assign(new Error(`Lengkapi produk, bahan, dan kuantitas pada item ${itemIndex + 1}.`), { status: 400 });
      }

      const productRes = await client.query(
        `SELECT p.min_grosir_qty FROM products p
         JOIN product_materials pm ON pm.product_id = p.id AND pm.material_id = $2
         WHERE p.id = $1 AND p.is_active = true`,
        [productId, materialId]
      );
      if (productRes.rows.length === 0) {
        throw Object.assign(new Error(`Produk atau bahan pada item ${itemIndex + 1} tidak tersedia.`), { status: 400 });
      }
      if (item.color_id) {
        const colorRes = await client.query(
          `SELECT 1 FROM product_colors WHERE product_id = $1 AND color_id = $2`,
          [productId, Number(item.color_id)]
        );
        if (colorRes.rows.length === 0) {
          throw Object.assign(new Error(`Warna pada item ${itemIndex + 1} tidak tersedia untuk produk ini.`), { status: 400 });
        }
      }
      if (printConfigId) {
        const configRes = await client.query(
          `SELECT 1 FROM product_print_configs
           WHERE product_id = $1 AND print_config_id = $2 AND is_active = true`,
          [productId, printConfigId]
        );
        if (configRes.rows.length === 0) {
          throw Object.assign(new Error(`Metode cetak item ${itemIndex + 1} tidak sesuai dengan produk.`), { status: 400 });
        }
      }

      const priceTier = totalQuantity >= Number(productRes.rows[0].min_grosir_qty) ? "GROSIR" : "SATUAN";
      const manualPrice = item.manual_unit_price !== "" && item.manual_unit_price != null
        ? Number(item.manual_unit_price)
        : null;
      const overrideReason = String(item.price_override_reason || "").trim();
      if (manualPrice !== null && (!Number.isFinite(manualPrice) || manualPrice < 0 || !overrideReason)) {
        throw Object.assign(new Error(`Harga manual dan alasan perubahan wajib valid pada item ${itemIndex + 1}.`), { status: 400 });
      }

      const preparedLines = [];
      for (const [sizeCode, rawQty] of quantities) {
        const qty = Number(rawQty);
        const sizeRes = await client.query(
          `SELECT s.id FROM product_available_sizes pas
           JOIN sizes s ON s.id = pas.size_id
           WHERE pas.product_id = $1 AND pas.material_id = $2
             AND pas.sleeve_type_id IS NOT DISTINCT FROM $3 AND s.code = $4
           LIMIT 1`,
          [productId, materialId, sleeveTypeId, sizeCode]
        );
        if (!sizeRes.rows.length) {
          throw Object.assign(new Error(`Ukuran ${sizeCode} tidak tersedia pada item ${itemIndex + 1}.`), { status: 400 });
        }

        let unitPrice = manualPrice;
        if (unitPrice === null) {
          const ruleRes = await client.query(
            `SELECT selling_price FROM product_price_rules
             WHERE product_id = $1 AND material_id = $2
               AND sleeve_type_id IS NOT DISTINCT FROM $3
               AND size_id = $4 AND print_config_id IS NOT DISTINCT FROM $5
               AND price_tier = $6
             LIMIT 1`,
            [productId, materialId, sleeveTypeId, sizeRes.rows[0].id, printConfigId, priceTier]
          );
          if (!ruleRes.rows.length) {
            throw Object.assign(new Error(`Harga katalog untuk ukuran ${sizeCode} belum tersedia. Isi harga manual beserta alasannya.`), { status: 400 });
          }
          unitPrice = Number(ruleRes.rows[0].selling_price);
        }

        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;
        preparedLines.push({ sizeId: sizeRes.rows[0].id, sizeCode, quantity: qty, unitPrice, lineTotal });
      }

      preparedItems.push({ item, productId, materialId, printConfigId, sleeveTypeId, priceTier,
        manualPrice: manualPrice !== null, overrideReason, preparedLines });
    }

    const discount = Number(body.discount_amount) || 0;
    const additionalCost = Number(body.additional_cost) || 0;
    const totalAmount = Math.max(0, subtotal - discount) + additionalCost;
    const dpTarget = body.dp_target_amount === "" || body.dp_target_amount == null
      ? Math.ceil(totalAmount * 0.5)
      : Number(body.dp_target_amount);
    if ([discount, additionalCost, dpTarget].some((value) => !Number.isFinite(value) || value < 0) || dpTarget > totalAmount) {
      throw Object.assign(new Error("Diskon, ongkos tambahan, atau target DP tidak valid."), { status: 400 });
    }

    const orderRes = await client.query(
      `INSERT INTO orders (
         order_number, production_status, customer_name, customer_whatsapp,
         customer_institution, shipping_address, raw_whatsapp_chat, order_date,
         deadline, final_payment_due_date, dp_target_amount, subtotal_amount,
         discount_amount, additional_cost, total_amount, notes, priority,
         stock_status, shipping_info, payment_status, ai_predicted_days
       ) VALUES ($1, 'DRAFT', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, 'Belum DP', $19)
       RETURNING id`,
      [orderNumber, customerName, whatsapp, body.customer_institution || null,
        body.shipping_address || null, body.raw_whatsapp_chat || null, orderDate, deadline,
        finalPaymentDueDate, dpTarget, subtotal, discount, additionalCost, totalAmount,
        body.notes || null, body.priority === "mendesak" ? "mendesak" : "normal",
        body.stock_status === "kosong" ? "kosong" : "ready",
        body.shipping_info || null,
        Number.isInteger(Number(body.ai_predicted_days)) && Number(body.ai_predicted_days) > 0
          ? Number(body.ai_predicted_days) : null]
    );
    createdOrderId = orderRes.rows[0].id;

    for (const { item, productId, materialId, printConfigId, sleeveTypeId, priceTier,
      manualPrice, overrideReason, preparedLines } of preparedItems) {
      for (const line of preparedLines) {
        await client.query(
          `INSERT INTO order_items (
             order_id, product_id, material_id, color_id, print_config_id,
             sleeve_type_id, size_id, quantity, price_tier, is_custom,
             unit_price, line_total, price_override_reason, print_position,
             design_size, design_link, custom_print_notes
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
          [createdOrderId, productId, materialId, item.color_id || null, printConfigId,
            sleeveTypeId, line.sizeId, line.quantity, priceTier, manualPrice,
            line.unitPrice, line.lineTotal, manualPrice ? overrideReason : null,
            item.print_position || null, item.design_size || null, item.design_link || null,
            item.custom_print_notes || null]
        );
      }
    }
    await client.query(
      `INSERT INTO order_status_logs (order_id, from_status, to_status, notes)
       VALUES ($1, NULL, 'DRAFT', 'Pesanan dibuat')`,
      [createdOrderId]
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Error createOrder:", err);
    throw err;
  } finally {
    client.release();
  }
  return createdOrderId;
};

async function getOrderById(id) {
  const isNumeric = /^\d+$/.test(String(id));
  const orderRes = await pool.query(
    `SELECT orders.*, order_number AS order_code, production_status AS status,
            customer_whatsapp AS customer_phone, deadline AS deadline_date,
            subtotal_amount AS subtotal, dp_target_amount AS dp_amount
     FROM orders WHERE ${isNumeric ? "id" : "order_number"} = $1`,
    [isNumeric ? Number(id) : id]
  );
  if (!orderRes.rows.length) return null;
  const order = orderRes.rows[0];
  const [itemsRes, paymentsRes, logsRes] = await Promise.all([
    pool.query(
      `SELECT oi.*, s.code AS size_code, oi.quantity AS total_qty,
              jsonb_build_object(s.code, jsonb_build_object('qty', oi.quantity, 'surcharge', 0)) AS size_breakdown,
              m.name AS material, st.name AS sleeve_type, p.code AS product_code,
              p.name AS product_name, c.name AS color_name, c.hex_code AS color_hex,
              cfg.customization_code AS print_code, cfg.custom_method, cfg.print_details
       FROM order_items oi
       JOIN sizes s ON s.id = oi.size_id
       JOIN materials m ON m.id = oi.material_id
       LEFT JOIN sleeve_types st ON st.id = oi.sleeve_type_id
       LEFT JOIN products p ON p.id = oi.product_id
       LEFT JOIN colors c ON c.id = oi.color_id
       LEFT JOIN print_configs cfg ON cfg.id = oi.print_config_id
       WHERE oi.order_id = $1 ORDER BY oi.id ASC`,
      [order.id]
    ),
    pool.query("SELECT * FROM payments WHERE order_id = $1 ORDER BY id ASC", [order.id]),
    pool.query("SELECT * FROM order_status_logs WHERE order_id = $1 ORDER BY created_at ASC, id ASC", [order.id]),
  ]);
  return { order, items: itemsRes.rows, payments: paymentsRes.rows, logs: logsRes.rows };
}

function predictionValueFromNotes(notes, label) {
  const value = String(notes || "").split("|").map((part) => part.trim())
    .find((part) => part.toLowerCase().startsWith(`${label.toLowerCase()}:`));
  return value ? value.slice(label.length + 1).trim() || null : null;
}

function getPredictionProductType(productCode) {
  return ({
    KAOS: "Kaos",
    POLO: "Kaos Polo",
    TOPI: "Topi",
    JERSEY: "Jersey",
    TOTEBAG_VELCRO: "Tote Bag",
    TOTEBAG_ZIPPER: "Tote Bag",
  })[productCode] || null;
}

function getPredictionSleeve(productCode, sleeveType) {
  if (!["KAOS", "POLO", "JERSEY"].includes(productCode)) return null;
  const normalized = String(sleeveType || "").trim().toLowerCase();
  if (!normalized) return null;
  if (normalized.includes("3/4")) return undefined;
  if (normalized.includes("short")) return "Short Sleeve";
  if (normalized.includes("long")) return "Long Sleeve";
  return undefined;
}

function getPredictionInput(detail) {
  const unsupportedProduct = detail.items.find((item) => !getPredictionProductType(item.product_code));
  if (unsupportedProduct) {
    return { reason: `Prediksi AI belum mendukung produk ${unsupportedProduct.product_name || unsupportedProduct.product_code}.` };
  }

  const groupedItems = new Map();
  for (const item of detail.items) {
    const productCode = String(item.product_code || "").toUpperCase();
    const sleeve = getPredictionSleeve(productCode, item.sleeve_type);
    if (sleeve === undefined) {
      return { reason: `Prediksi AI belum mendukung tipe lengan ${item.sleeve_type} pada katalog.` };
    }
    const method = item.custom_method || predictionValueFromNotes(item.custom_print_notes, "Metode");
    const code = productCode === "JERSEY" && (item.print_code === "FP" || item.print_code === "FULL_PRINT")
      ? "FP"
      : item.print_code && item.print_code !== "A.custom" ? item.print_code : null;
    const productType = getPredictionProductType(productCode);
    const groupKey = JSON.stringify([productType, item.material || null, sleeve, method || null, code]);
    if (!groupedItems.has(groupKey)) {
      groupedItems.set(groupKey, {
        product_type: productType,
        sleeve_type: sleeve,
        material: item.material || null,
        customization_type: method || null,
        customization_code: code,
        size_breakdown: new Map(),
      });
    }
    const group = groupedItems.get(groupKey);
    group.size_breakdown.set(item.size_code,
      (group.size_breakdown.get(item.size_code) || 0) + Number(item.quantity));
  }

  const items = Array.from(groupedItems.values(), (group) => ({
    ...group,
    size_breakdown: Array.from(group.size_breakdown, ([size, quantity]) => ({ size, quantity })),
  }));
  const totalQuantity = items.reduce((sum, item) => sum + item.size_breakdown
    .reduce((itemSum, size) => itemSum + size.quantity, 0), 0);
  const orderDate = detail.order.order_date instanceof Date
    ? detail.order.order_date.toISOString().slice(0, 10)
    : String(detail.order.order_date).slice(0, 10);
  const stockStatus = String(detail.order.stock_status || "ready").toLowerCase() === "kosong"
    ? "Kosong"
    : "Ready";
  const orderPriority = String(detail.order.priority || "normal").toLowerCase() === "mendesak"
    ? "Urgent"
    : "Normal";

  return {
    totalQuantity,
    payload: { order_date: orderDate, stock_status: stockStatus, order_priority: orderPriority, items },
  };
}

async function predictOrderDuration(id) {
  const aiService = require("./aiService");
  const detail = await getOrderById(id);
  if (!detail) throw Object.assign(new Error("Pesanan tidak ditemukan."), { status: 404 });
  const orderId = detail.order.id;
  const currentStatus = detail.order.ai_prediction_status;

  if (currentStatus === "COMPLETED") return { status: currentStatus, detail };

  const predictionInput = getPredictionInput(detail);
  if (predictionInput.reason) {
    await pool.query(
      `UPDATE orders SET ai_prediction_status = 'UNSUPPORTED', ai_prediction_message = $1,
       updated_at = NOW() WHERE id = $2`, [predictionInput.reason, orderId]
    );
    return { status: "UNSUPPORTED", message: predictionInput.reason, detail: await getOrderById(orderId) };
  }

  // Re-evaluate previous unsupported orders so newly supported AI inputs can run.
  if (currentStatus === "UNSUPPORTED") {
    await pool.query(
      `UPDATE orders SET ai_prediction_status = 'PENDING', ai_prediction_message = NULL,
       updated_at = NOW() WHERE id = $1`, [orderId]
    );
  }

  try {
    const prediction = await aiService.predictProductionDuration(predictionInput.payload);
    if (prediction.total_quantity !== predictionInput.totalQuantity) {
      throw Object.assign(new Error(
        `Prediksi AI menghitung ${prediction.total_quantity} pcs, sedangkan detail pesanan berjumlah ${predictionInput.totalQuantity} pcs.`
      ), { status: 502 });
    }
    await pool.query(
      `UPDATE orders SET ai_predicted_days = $1, ai_estimated_completion_date = $2,
       ai_prediction_total_quantity = $3, ai_model_version = $4, ai_prediction_status = 'COMPLETED',
       ai_prediction_message = NULL, updated_at = NOW() WHERE id = $5`,
      [prediction.estimated_days, prediction.estimated_completion_date, prediction.total_quantity,
        prediction.model_version, orderId]
    );
    return { status: "COMPLETED", detail: await getOrderById(orderId) };
  } catch (err) {
    await pool.query(
      `UPDATE orders SET ai_prediction_status = 'FAILED', ai_prediction_message = $1,
       updated_at = NOW() WHERE id = $2`, [String(err.message || "Prediksi AI gagal.").slice(0, 2000), orderId]
    );
    throw err;
  }
}

async function getOrderListRows() {
  const orderRes = await pool.query(`
    SELECT orders.*, order_number AS order_code, production_status AS status,
           customer_whatsapp AS customer_phone, deadline AS deadline_date,
           subtotal_amount AS subtotal, dp_target_amount AS dp_amount
    FROM orders ORDER BY created_at DESC, id DESC
  `);
  if (!orderRes.rows.length) return [];
  const orderIds = orderRes.rows.map((row) => row.id);
  const [itemsRes, paymentsRes] = await Promise.all([
    pool.query(
      `SELECT oi.*, s.code AS size_code, oi.quantity AS total_qty,
              jsonb_build_object(s.code, jsonb_build_object('qty', oi.quantity, 'surcharge', 0)) AS size_breakdown,
              m.name AS material, st.name AS sleeve_type, p.code AS product_code,
              p.name AS product_name, c.name AS color_name, c.hex_code AS color_hex,
              cfg.customization_code AS print_code, cfg.custom_method, cfg.print_details
       FROM order_items oi JOIN sizes s ON s.id = oi.size_id
       JOIN materials m ON m.id = oi.material_id
       LEFT JOIN sleeve_types st ON st.id = oi.sleeve_type_id
       LEFT JOIN products p ON p.id = oi.product_id
       LEFT JOIN colors c ON c.id = oi.color_id
       LEFT JOIN print_configs cfg ON cfg.id = oi.print_config_id
       WHERE oi.order_id = ANY($1::int[]) ORDER BY oi.id ASC`, [orderIds]
    ),
    pool.query("SELECT * FROM payments WHERE order_id = ANY($1::int[]) ORDER BY id ASC", [orderIds]),
  ]);
  const itemsByOrder = new Map();
  for (const row of itemsRes.rows) {
    if (!itemsByOrder.has(row.order_id)) itemsByOrder.set(row.order_id, []);
    itemsByOrder.get(row.order_id).push(row);
  }
  const paymentsByOrder = new Map();
  for (const row of paymentsRes.rows) {
    if (!paymentsByOrder.has(row.order_id)) paymentsByOrder.set(row.order_id, []);
    paymentsByOrder.get(row.order_id).push(row);
  }
  return orderRes.rows.map((order) => ({
    order,
    items: itemsByOrder.get(order.id) || [],
    payments: paymentsByOrder.get(order.id) || [],
  }));
}

function dateOnly(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const match = String(value).match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : null;
}

function dayDifference(from, to) {
  const fromDate = new Date(`${from}T00:00:00Z`);
  const toDate = new Date(`${to}T00:00:00Z`);
  return Math.round((toDate - fromDate) / 86400000);
}

function jakartaToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function getDeadlineNotifications(today = jakartaToday()) {
  const result = await pool.query(
    `SELECT id, order_number, customer_name, customer_institution, production_status,
            deadline, ai_estimated_completion_date
     FROM orders
     WHERE UPPER(production_status) NOT IN ('COMPLETED', 'DONE')
     ORDER BY deadline ASC NULLS LAST, ai_estimated_completion_date ASC NULLS LAST`
  );

  const notifications = [];
  for (const order of result.rows) {
    const orderCode = order.order_number || `Pesanan #${order.id}`;
    const customer = order.customer_institution || order.customer_name || "Pelanggan";
    const deadlines = [
      { kind: "order-deadline", date: dateOnly(order.deadline), title: "Deadline Pesanan" },
      ...(["READY_TO_SHIP", "READY", "COMPLETED", "DONE"].includes(String(order.production_status || "").toUpperCase())
        ? []
        : [{ kind: "production-deadline", date: dateOnly(order.ai_estimated_completion_date), title: "Deadline Produksi" }]),
    ];

    for (const deadline of deadlines) {
      if (!deadline.date) continue;
      const daysUntil = dayDifference(today, deadline.date);
      if (daysUntil >= 0 && daysUntil !== 3 && daysUntil !== 1 && daysUntil !== 0) continue;

      const overdueDays = Math.abs(daysUntil);
      const when = daysUntil < 0
        ? `terlambat ${overdueDays} hari`
        : daysUntil === 0 ? "jatuh tempo hari ini" : `jatuh tempo ${daysUntil} hari lagi`;
      const scheduleKey = daysUntil < 0 ? `overdue-${today}` : `due-${daysUntil}`;
      notifications.push({
        id: `${order.id}:${deadline.kind}:${deadline.date}:${scheduleKey}`,
        orderId: order.order_number || order.id,
        type: deadline.kind === "production-deadline" ? "deadline" : "order",
        title: deadline.title,
        desc: `${orderCode} (${customer}) ${when}.`,
        time: daysUntil < 0
          ? `Terlambat ${overdueDays} hari`
          : daysUntil === 0 ? "Hari ini" : daysUntil === 1 ? "Besok" : "3 hari lagi",
        dueDate: deadline.date,
        daysUntil,
      });
    }
  }
  return notifications;
}

// GET /api/orders

async function updateOrderStatus(id, nextStatus, notes) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const numeric = /^\d+$/.test(String(id));
    const result = await client.query(
      `SELECT id, production_status, total_amount FROM orders
       WHERE ${numeric ? "id" : "order_number"} = $1 FOR UPDATE`,
      [numeric ? Number(id) : id]
    );
    if (!result.rows.length) throw Object.assign(new Error("Pesanan tidak ditemukan."), { status: 404 });
    const order = result.rows[0];
    await client.query("UPDATE orders SET production_status = $1, updated_at = NOW() WHERE id = $2", [nextStatus, order.id]);
    await client.query(
      "INSERT INTO order_status_logs (order_id, from_status, to_status, notes) VALUES ($1,$2,$3,$4)",
      [order.id, order.production_status, nextStatus, notes || `Status diperbarui menjadi ${nextStatus}`]
    );
    if (nextStatus === "COMPLETED") {
      const paid = await client.query(
        "SELECT COALESCE(SUM(amount),0) AS amount FROM payments WHERE order_id = $1 AND status = 'VERIFIED'",
        [order.id]
      );
      const remaining = Math.max(0, Number(order.total_amount) - Number(paid.rows[0].amount));
      if (remaining > 0) await client.query(
        `INSERT INTO payments (order_id, payment_stage, amount, payment_method, status, paid_at)
         VALUES ($1, 'FINAL', $2, 'Pelunasan Admin', 'VERIFIED', NOW())`, [order.id, remaining]
      );
    }
    await client.query("COMMIT");
    return order.id;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function updateOrderDetails(id, payload) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const numeric = /^\d+$/.test(String(id));
    const result = await client.query(
      `SELECT * FROM orders WHERE ${numeric ? "id" : "order_number"} = $1 FOR UPDATE`,
      [numeric ? Number(id) : id]
    );
    if (!result.rows.length) {
      throw Object.assign(new Error("Pesanan tidak ditemukan."), { status: 404 });
    }
    const order = result.rows[0];

    const {
      customer,
      contact,
      phone,
      address,
      product_id,
      material_id,
      color_id,
      sleeve_type_id,
      print_config_id,
      quantities,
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
    } = payload;

    const existingItemsRes = await client.query(
      `SELECT oi.*, st.name AS sleeve_type, cfg.customization_code AS print_code
       FROM order_items oi
       LEFT JOIN sleeve_types st ON st.id = oi.sleeve_type_id
       LEFT JOIN print_configs cfg ON cfg.id = oi.print_config_id
       WHERE oi.order_id = $1 ORDER BY oi.id ASC`,
      [order.id]
    );
    const baseItem = existingItemsRes.rows[0] || {};

    // Tentukan product_id & material_id terbaru
    const targetProductId = product_id ? Number(product_id) : baseItem.product_id;
    const targetMaterialId = material_id ? Number(material_id) : baseItem.material_id;

    // Tentukan color_id terbaru
    let targetColorId = color_id !== undefined ? (color_id ? Number(color_id) : null) : baseItem.color_id;
    if (!color_id && color) {
      const foundColor = await client.query(
        "SELECT id FROM colors WHERE LOWER(name) = LOWER($1) LIMIT 1",
        [color.trim()]
      );
      if (foundColor.rows.length) targetColorId = foundColor.rows[0].id;
    }

    // Tentukan sleeve_type_id terbaru
    let targetSleeveId = baseItem.sleeve_type_id;
    if (sleeve_type_id !== undefined) {
      targetSleeveId = sleeve_type_id && sleeve_type_id !== "none" ? Number(sleeve_type_id) : null;
    } else if (sleeveType || sleeve) {
      const sleeveName = (sleeveType || sleeve).trim();
      if (sleeveName.toLowerCase() === "none") {
        targetSleeveId = null;
      } else {
        const foundSleeve = await client.query(
          "SELECT id FROM sleeve_types WHERE LOWER(name) = LOWER($1) LIMIT 1",
          [sleeveName]
        );
        if (foundSleeve.rows.length) targetSleeveId = foundSleeve.rows[0].id;
      }
    }

    // Tentukan print_config_id terbaru
    let targetConfigId =
      print_config_id !== undefined
        ? print_config_id
          ? Number(print_config_id)
          : null
        : baseItem.print_config_id;
    if (!print_config_id && printPosition && targetProductId) {
      const foundCfg = await client.query(
        `SELECT ppc.print_config_id AS id FROM product_print_configs ppc
         JOIN print_configs cfg ON cfg.id = ppc.print_config_id
         WHERE ppc.product_id = $1 AND LOWER(cfg.customization_code) = LOWER($2) LIMIT 1`,
        [targetProductId, printPosition.trim()]
      );
      if (foundCfg.rows.length) targetConfigId = foundCfg.rows[0].id;
    }

    // Parse rincian kuantitas per ukuran (baik dari object `quantities` maupun fallback string `sizes`)
    const sizeEntries = [];
    if (quantities && typeof quantities === "object") {
      for (const [szCode, rawQty] of Object.entries(quantities)) {
        const q = Number(rawQty) || 0;
        if (q > 0) sizeEntries.push([szCode.trim(), q]);
      }
    } else if (sizes) {
      for (const part of String(sizes).split(",")) {
        const match = part.trim().match(/^([A-Za-z0-9\s]+?)\s*\((\d+)\)$/);
        if (match && Number(match[2]) > 0) {
          sizeEntries.push([match[1].trim(), Number(match[2])]);
        }
      }
    }

    let calculatedSubtotal =
      subtotal !== undefined ? Number(subtotal) : Number(order.subtotal_amount);

    if (targetProductId && targetMaterialId && sizeEntries.length > 0) {
      const prodRes = await client.query(
        `SELECT min_grosir_qty FROM products WHERE id = $1`,
        [targetProductId]
      );
      const minGrosir = Number(prodRes.rows[0]?.min_grosir_qty || Infinity);
      const totalQty = sizeEntries.reduce((sum, [, q]) => sum + q, 0);
      const priceTier = totalQty >= minGrosir ? "GROSIR" : "SATUAN";

      const noteParts = [];
      if (method) noteParts.push(`Metode: ${method.trim()}`);
      if (printPosition === "A.custom" && customPosition) {
        noteParts.push(`Posisi Kustom: ${customPosition.trim()}`);
      }
      const savedNotes = noteParts.length ? noteParts.join(" | ") : baseItem.custom_print_notes || null;

      const preparedLines = [];
      let itemsSubtotal = 0;

      for (const [szCode, qty] of sizeEntries) {
        const szRes = await client.query(
          `SELECT id FROM sizes WHERE LOWER(code) = LOWER($1) LIMIT 1`,
          [szCode]
        );
        if (!szRes.rows.length) {
          throw Object.assign(new Error(`Ukuran ${szCode} tidak ditemukan di katalog.`), { status: 400 });
        }
        const sizeId = szRes.rows[0].id;

        const ruleRes = await client.query(
          `SELECT selling_price FROM product_price_rules
           WHERE product_id = $1 AND material_id = $2
             AND sleeve_type_id IS NOT DISTINCT FROM $3
             AND size_id = $4 AND print_config_id IS NOT DISTINCT FROM $5
             AND price_tier = $6
           LIMIT 1`,
          [targetProductId, targetMaterialId, targetSleeveId, sizeId, targetConfigId, priceTier]
        );

        const unitPrice = ruleRes.rows.length
          ? Number(ruleRes.rows[0].selling_price)
          : Number(baseItem.unit_price) || 0;
        const lineTotal = unitPrice * qty;
        itemsSubtotal += lineTotal;

        preparedLines.push({
          sizeId,
          qty,
          priceTier,
          unitPrice,
          lineTotal,
        });
      }

      // Ganti baris order_items lama dengan rincian ukuran terbaru
      await client.query(`DELETE FROM order_items WHERE order_id = $1`, [order.id]);

      for (const line of preparedLines) {
        await client.query(
          `INSERT INTO order_items (
             order_id, product_id, material_id, color_id, print_config_id,
             sleeve_type_id, size_id, quantity, price_tier, is_custom,
             unit_price, line_total, price_override_reason, print_position,
             design_size, design_link, custom_print_notes
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
          [
            order.id,
            targetProductId,
            targetMaterialId,
            targetColorId,
            targetConfigId,
            targetSleeveId,
            line.sizeId,
            line.qty,
            line.priceTier,
            Boolean(baseItem.is_custom),
            line.unitPrice,
            line.lineTotal,
            baseItem.price_override_reason || null,
            printPosition || baseItem.print_position || null,
            baseItem.design_size || null,
            baseItem.design_link || null,
            savedNotes,
          ]
        );
      }

      calculatedSubtotal = subtotal !== undefined ? Number(subtotal) : itemsSubtotal;
    }

    const nextDiscount =
      discount !== undefined ? Number(discount) : Number(order.discount_amount);
    const additionalCost = Number(order.additional_cost) || 0;
    const nextTotal =
      total !== undefined
        ? Number(total)
        : Math.max(0, calculatedSubtotal - nextDiscount) + additionalCost;

    await client.query(
      `UPDATE orders SET
         customer_institution = COALESCE($1, customer_institution),
         customer_name = COALESCE($2, customer_name),
         customer_whatsapp = COALESCE($3, customer_whatsapp),
         shipping_address = COALESCE($4, shipping_address),
         deadline = $5,
         notes = COALESCE($6, notes),
         subtotal_amount = $7,
         discount_amount = $8,
         total_amount = $9,
         ai_predicted_days = NULL,
         ai_estimated_completion_date = NULL,
         ai_prediction_total_quantity = NULL,
         ai_model_version = NULL,
         ai_prediction_status = 'PENDING',
         ai_prediction_message = NULL,
         updated_at = NOW()
       WHERE id = $10`,
      [
        customer ?? order.customer_institution,
        contact ?? order.customer_name,
        phone ?? order.customer_whatsapp,
        address ?? order.shipping_address,
        parseDateInputToIso(deadline) || order.deadline,
        notes ?? order.notes,
        calculatedSubtotal,
        nextDiscount,
        nextTotal,
        order.id,
      ]
    );

    await client.query("COMMIT");
    return order.id;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  getOrderCatalog, createOrder, getOrderById, getOrderListRows, predictOrderDuration,
  getDeadlineNotifications, updateOrderStatus, updateOrderDetails,
};
