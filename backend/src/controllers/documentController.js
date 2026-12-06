const pool = require("../config/db");
const { buildDocumentPdf } = require("../utils/generatePDF");

const PREFIX_MAP = {
  quotation: "QTN",
  invoice_dp: "INV-DP",
  invoice_pelunasan: "INV-PL",
  surat_jalan: "SJ",
};

// Helper menghasilkan nomor dokumen unik otomatis (misal: QTN-2026-001, QTN-2026-002)
async function generateUniqueDocNumber(type, requestedNumber) {
  const year = new Date().getFullYear();
  const prefix = `${PREFIX_MAP[type] || "DOC"}-${year}-`;

  if (requestedNumber) {
    const check = await pool.query(
      "SELECT 1 FROM documents WHERE document_number = $1",
      [requestedNumber]
    );
    if (check.rows.length === 0) {
      return requestedNumber;
    }
  }

  const res = await pool.query(
    "SELECT document_number FROM documents WHERE document_number LIKE $1 ORDER BY id DESC LIMIT 1",
    [`${prefix}%`]
  );

  let nextSeq = 1;
  if (res.rows.length > 0) {
    const lastNum = res.rows[0].document_number;
    const parts = lastNum.split("-");
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(lastSeq)) {
      nextSeq = lastSeq + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(3, "0")}`;
}

// GET /api/documents - Ambil daftar semua dokumen
const getAllDocuments = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM documents ORDER BY created_at DESC"
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Error getAllDocuments:", err);
    res.status(500).json({ message: "Gagal mengambil data dokumen" });
  }
};

// POST /api/documents - Simpan dokumen baru ke PostgreSQL
const createDocument = async (req, res) => {
  try {
    const {
      document_number,
      order_code,
      customer_name,
      contact_person,
      phone,
      address,
      product_name,
      product_description,
      quantity,
      unit_price,
      subtotal,
      discount,
      total_order,
      type,
      issue_date,
      due_date,
      notes,
    } = req.body;

    const finalDocNumber = await generateUniqueDocNumber(type, document_number);

    const totalVal = Number(total_order) || 0;
    const dpPaidVal = Number(req.body.dp_paid) || 0;

    let amountDue = totalVal;
    if (type === "invoice_dp") {
      amountDue = Math.round(totalVal * 0.5);
    } else if (type === "invoice_pelunasan") {
      amountDue = Math.max(0, totalVal - dpPaidVal);
    } else if (type === "surat_jalan") {
      amountDue = 0;
    }

    const query = `
      INSERT INTO documents (
        document_number, order_code, customer_name, contact_person, phone, address,
        product_name, product_description, quantity, unit_price, subtotal,
        discount, total_order, amount_due, type, issue_date, due_date, notes
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
      RETURNING *;
    `;

    const values = [
      finalDocNumber,
      order_code,
      customer_name,
      contact_person || "-",
      phone || "-",
      address || "-",
      product_name,
      product_description || "",
      Number(quantity) || 1,
      Number(unit_price) || 0,
      Number(subtotal) || totalVal,
      Number(discount) || 0,
      totalVal,
      amountDue,
      type,
      issue_date,
      due_date || null,
      notes || "",
    ];

    const result = await pool.query(query, values);
    const createdDoc = result.rows[0];

    res.status(201).json({
      message: "Dokumen berhasil diterbitkan",
      document: createdDoc,
      downloadUrl: `/api/documents/${createdDoc.id}/download`,
    });
  } catch (err) {
    console.error("Error createDocument:", err);
    if (err.code === "23505") {
      return res.status(400).json({ message: "Nomor dokumen sudah terdaftar" });
    }
    res.status(500).json({ message: "Gagal membuat dokumen" });
  }
};

// GET /api/documents/:id/download - Generate & download file PDF
const downloadDocumentPdf = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query("SELECT * FROM documents WHERE id = $1", [
      id,
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Dokumen tidak ditemukan" });
    }

    buildDocumentPdf(result.rows[0], res);
  } catch (err) {
    console.error("Error downloadDocumentPdf:", err);
    res.status(500).json({ message: "Gagal mengunduh PDF dokumen" });
  }
};

module.exports = {
  getAllDocuments,
  createDocument,
  downloadDocumentPdf,
};