const fs = require("fs");
const path = require("path");

const formatRupiahExact = (num) => {
  return "Rp" + new Intl.NumberFormat("en-US").format(Math.round(Number(num) || 0));
};

const formatRupiahDecimal = (num) => {
  return (
    "Rp" +
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(num) || 0)
  );
};

const formatDateSlash = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
};

// Memecah string ukuran misal "M (30), L (40), XL (25)" menjadi array baris item
function parseSizeRows(docData) {
  const descText = docData.product_name || "-";
  const unitPrice = Number(docData.unit_price) || 0;
  const totalQty = Number(docData.quantity) || 1;
  const rawDesc = docData.product_description || "";

  // Cari bagian ukuran yang berpola "M (30), L (40)"
  const segments = rawDesc.split("•").map((s) => s.trim());
  const sizeSegment =
    segments.find((s) => /\([0-9]+\)/.test(s)) || segments[segments.length - 1] || "";

  const matches = [...sizeSegment.matchAll(/([A-Za-z0-9\s]+?)\s*\((\d+)\)/g)];

  if (matches.length > 0) {
    return matches.map((m) => {
      const sizeLabel = m[1].trim();
      const qty = parseInt(m[2], 10) || 0;
      return {
        size: sizeLabel,
        description: descText,
        qty,
        rate: unitPrice,
        total: qty * unitPrice,
      };
    });
  }

  return [
    {
      size: "All Size",
      description: descText,
      qty: totalQty,
      rate: unitPrice,
      total: Number(docData.subtotal) || totalQty * unitPrice,
    },
  ];
}

// Header Kiri (Logo + PT QAOS) & Header Kanan (Kotak Judul + Metadata)
function drawExactHeader(doc, docData, config = {}) {
  const {
    docTitle = "INVOICE",
    numberLabel = "invoice#",
    termsText = "DP 50%",
  } = config;

  const leftX = 36;
  const rightBoxX = 365;
  const rightBoxW = 194;

  const logoPath = path.join(__dirname, "../../assets/logo-qaos.png");
  if (fs.existsSync(logoPath)) {
    doc.image(logoPath, leftX, 32, { width: 52 });
  } else {
    doc
      .fillColor("#111111")
      .font("Helvetica-Bold")
      .fontSize(22)
      .text("Q", leftX + 12, 32);
    doc.fontSize(8).text("QA'OS", leftX + 8, 54);
  }

  // Nama PT (Bold + Underline)
  const titleX = leftX + 60;
  const companyName = "PT QAOS KREASI INDONESIA";
  doc
    .fillColor("#000000")
    .font("Helvetica-Bold")
    .fontSize(13.5)
    .text(companyName, titleX, 44);
  const titleW = doc.widthOfString(companyName);
  doc
    .moveTo(titleX, 59)
    .lineTo(titleX + titleW, 59)
    .lineWidth(1.2)
    .strokeColor("#000000")
    .stroke();

  // Detail Kontak Perusahaan
  doc
    .fillColor("#111111")
    .font("Helvetica")
    .fontSize(7.8)
    .text("DESA PAGELARAN CIOMAS, BOGOR INDONESIA, 16610", leftX + 4, 70);

  doc
    .text("Phone", leftX + 4, 83)
    .text(": 085159271090", leftX + 42, 83)
    .text("Email", leftX + 4, 96)
    .text(": qaoskreasiindonesia@gmail.com", leftX + 42, 96)
    .text("Website :", leftX + 4, 109)
    .fillColor("#111111")
    .text("https://www.instagram.com/qa.officialstore/", leftX + 4, 121, {
      underline: true,
    });

  // Kotak Judul Dokumen Kanan Atas (Abu-abu Border Hitam Tebal)
  doc
    .rect(rightBoxX, 34, rightBoxW, 22)
    .lineWidth(1.5)
    .fillAndStroke("#D9D9D9", "#000000");
  doc
    .fillColor("#000000")
    .font("Helvetica-Bold")
    .fontSize(12)
    .text(docTitle, rightBoxX, 40, { width: rightBoxW, align: "center" });

  // Baris Metadata Kanan (invoice#, Account #, Date, Terms)
  const metaItems = [
    [numberLabel, docData.document_number || "-"],
    ["Account #", docData.order_code || "-"],
    ["Date", formatDateSlash(docData.issue_date)],
    ["Terms", termsText],
  ];

  let metaY = 61;
  metaItems.forEach(([lbl, val]) => {
    doc
      .fillColor("#000000")
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text(lbl, rightBoxX, metaY, { width: 88, align: "right" });
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .text(val, rightBoxX + 96, metaY, { width: rightBoxW - 96 });
    metaY += 14;
  });

  // Garis pemisah tipis ke blok "To"
  doc
    .moveTo(leftX, 134)
    .lineTo(559, 134)
    .lineWidth(0.5)
    .strokeColor("#D1D5DB")
    .stroke();

  // Blok "To"
  doc
    .fillColor("#000000")
    .font("Helvetica-Bold")
    .fontSize(9)
    .text("To", leftX + 2, 139);

  doc
    .moveTo(leftX, 152)
    .lineTo(559, 152)
    .lineWidth(0.5)
    .strokeColor("#D1D5DB")
    .stroke();

  doc
    .fillColor("#000000")
    .font("Helvetica-Bold")
    .fontSize(8.5)
    .text(docData.contact_person || docData.customer_name || "-", leftX + 6, 156);
  doc
    .font("Helvetica")
    .fontSize(8.5)
    .text(docData.phone || "-", leftX + 6, 169);
  doc
    .font("Helvetica-Bold")
    .fontSize(8.5)
    .text(docData.customer_name || "-", leftX + 6, 182);
}

// Blok Rekening BCA & Tanda Tangan Muhamad Fahmi Fikri (Persis Referensi)
function drawPaymentAndSignature(doc, startY) {
  const leftX = 36;
  const rightSignX = 415;
  const rightSignW = 144;

  // Kiri: Informasi Rekening BCA
  doc
    .fillColor("#000000")
    .font("Helvetica")
    .fontSize(9)
    .text("Pembayaran ke rekening berikut :", leftX + 4, startY + 26);

  doc
    .font("Helvetica-Bold")
    .fontSize(8.8)
    .text(
      "REK NO. : 0954626713 (Muhamad Fahmi Fikri) BCA BANK",
      leftX + 4,
      startY + 41
    );

  // Kanan Bawah: Hormat Kami & Tanda Tangan
  const signY = startY + 95;
  doc
    .fillColor("#000000")
    .font("Helvetica")
    .fontSize(8.5)
    .text("Hormat Kami.", rightSignX, signY, {
      width: rightSignW,
      align: "center",
    });

  doc
    .font("Helvetica-Bold")
    .fontSize(8.5)
    .text("PT QAOS KREASI INDONESIA", rightSignX, signY + 12, {
      width: rightSignW,
      align: "center",
    });

  const ttdPath = path.join(__dirname, "../../assets/ttd-direktur.png");
  if (fs.existsSync(ttdPath)) {
    doc.image(ttdPath, rightSignX + 17, signY + 22, {
      width: 110,
      height: 55,
      fit: [110, 55],
      align: "center",
    });
  }

  const signerName = "MUHAMAD FAHMI FIKRI";
  const nameY = signY + 80;
  doc
    .fillColor("#000000")
    .font("Helvetica-Bold")
    .fontSize(8.8)
    .text(signerName, rightSignX, nameY, {
      width: rightSignW,
      align: "center",
      underline: true,
    });

  doc
    .font("Helvetica")
    .fontSize(8)
    .text("Founder & Director", rightSignX, nameY + 13, {
      width: rightSignW,
      align: "center",
    });
}

module.exports = {
  formatRupiahExact,
  formatRupiahDecimal,
  formatDateSlash,
  parseSizeRows,
  drawExactHeader,
  drawPaymentAndSignature,
};