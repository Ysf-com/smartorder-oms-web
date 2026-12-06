const fs = require("fs");
const path = require("path");
const { formatDateSlash, parseSizeRows } = require("./pdfHelpers");

function renderSuratJalan(doc, docData) {
  const leftX = 32;
  const pageRightX = 562;
  const bannerX = 288; // Digeser ke kanan supaya TIDAK menabrak "PT QAOS KREASI INDONESIA"
  const bannerW = pageRightX - bannerX;
  const blackLineEndX = 468;

  // 1. KIRI ATAS: Logo Q QA'OS + PT QAOS KREASI INDONESIA + Alamat & Kontak
  const logoPath = path.join(__dirname, "../../assets/logo-qaos.png");
  if (fs.existsSync(logoPath)) {
    doc.image(logoPath, leftX + 4, 24, { width: 54 });
  } else {
    doc
      .fillColor("#111111")
      .font("Helvetica-Bold")
      .fontSize(24)
      .text("Q", leftX + 16, 24);
    doc.fontSize(9).text("QA'OS", leftX + 10, 48);
  }

  doc
    .fillColor("#000000")
    .font("Helvetica-Bold")
    .fontSize(12.5)
    .text("PT QAOS KREASI INDONESIA", leftX + 66, 42);

  doc
    .fillColor("#111111")
    .font("Helvetica")
    .fontSize(7.8)
    .text("DESA PAGELARAN-CIOMAS, BOGOR INDONESIA, 16610", leftX + 10, 72)
    .fontSize(8.2)
    .text("Phone", leftX + 10, 86)
    .text(": 085159271090", leftX + 48, 86)
    .text("Email", leftX + 10, 100)
    .text(": qaoskreasiindonesia@gmail.com", leftX + 48, 100)
    .text("Website :", leftX + 10, 114)
    .text("https://www.instagram.com/qa.officialstore/", leftX + 10, 127, {
      underline: true,
    });

  // 2. KANAN ATAS: Kotak SURAT JALAN + Transaction Num. # / Date # / Customer # / Alamat #
  doc
    .rect(bannerX, 26, bannerW, 22)
    .lineWidth(1.5)
    .fillAndStroke("#D9D9D9", "#000000");

  doc
    .fillColor("#000000")
    .font("Times-Bold")
    .fontSize(12.5)
    .text("SURAT JALAN", bannerX, 31, { width: bannerW, align: "center" });

  const labelRightX = 384;
  const valStartX = 390;
  const valWidth = pageRightX - valStartX;
  let metaY = 58;

  const headerFields = [
    ["Transaction Num. #", docData.document_number || docData.order_code || "-"],
    ["Date #", formatDateSlash(docData.issue_date)],
    ["Customer #", docData.customer_name || "-"],
  ];

  headerFields.forEach(([label, value]) => {
    doc
      .fillColor("#000000")
      .font("Times-Bold")
      .fontSize(8.8)
      .text(label, bannerX, metaY, {
        width: labelRightX - bannerX,
        align: "right",
      });

    doc
      .font("Times-Roman")
      .fontSize(8.8)
      .text(value, valStartX, metaY, { width: valWidth });

    metaY += 15;
  });

  // Baris Alamat #
  doc
    .fillColor("#000000")
    .font("Times-Bold")
    .fontSize(8.8)
    .text("Alamat #", bannerX, metaY, {
      width: labelRightX - bannerX,
      align: "right",
    });

  const addressText = docData.address || "-";
  doc
    .font("Times-Roman")
    .fontSize(8.6)
    .text(addressText, valStartX, metaY, {
      width: valWidth,
      lineGap: 2,
    });

  const addrHeight = doc.heightOfString(addressText, {
    width: valWidth,
    lineGap: 2,
  });

  // 3. TABEL 4 KOLOM: SIZE | Description | Qty | Satuan
  const tableTop = Math.max(metaY + addrHeight + 22, 182);

  doc
    .fillColor("#000000")
    .font("Times-Bold")
    .fontSize(9)
    .text("SIZE", leftX + 2, tableTop)
    .text("Description", leftX + 75, tableTop)
    .text("Qty", leftX + 350, tableTop, { width: 32, align: "right" })
    .text("Satuan", leftX + 390, tableTop, { width: 50, align: "left" });

  doc
    .moveTo(leftX, tableTop + 14)
    .lineTo(blackLineEndX, tableTop + 14)
    .lineWidth(0.9)
    .strokeColor("#000000")
    .stroke();

  doc.rect(leftX, tableTop + 18, pageRightX - leftX, 12).fill("#D9D9D9");

  const rows = parseSizeRows(docData);
  let rowY = tableTop + 34;
  let totalQty = 0;

  rows.forEach((item) => {
    const qtyNum = Number(item.qty) || 0;
    totalQty += qtyNum;

    doc
      .fillColor("#000000")
      .font("Times-Roman")
      .fontSize(8.8)
      .text(item.size, leftX + 2, rowY, { width: 68 })
      .text(item.description, leftX + 75, rowY, { width: 270 })
      .text(String(qtyNum), leftX + 350, rowY, { width: 32, align: "right" })
      .text("Pcs", leftX + 390, rowY, { width: 50, align: "left" });

    doc
      .moveTo(leftX, rowY + 13)
      .lineTo(pageRightX, rowY + 13)
      .lineWidth(0.25)
      .strokeColor("#E5E7EB")
      .stroke();

    rowY += 16;
  });

  // 4. GARIS PENUTUP TABEL & TOTAL QTY
  const bottomLineY = Math.max(rowY + 60, 355);
  doc
    .moveTo(leftX, bottomLineY)
    .lineTo(blackLineEndX, bottomLineY)
    .lineWidth(0.9)
    .strokeColor("#000000")
    .stroke();

  doc
    .fillColor("#000000")
    .font("Times-Roman")
    .fontSize(8.8)
    .text("Total", leftX + 310, bottomLineY + 3, { width: 34, align: "right" })
    .text(String(totalQty), leftX + 350, bottomLineY + 3, {
      width: 32,
      align: "right",
    });

  // 5. TANDA TANGAN: PENGIRIM DI KIRI, PENERIMA DI KANAN
  const signTopY = bottomLineY + 48;
  const senderX = leftX + 35;
  const senderW = 165;
  const nameY = signTopY + 55;

  doc
    .fillColor("#000000")
    .font("Times-Roman")
    .fontSize(9)
    .text("Pengirim", senderX, signTopY, { width: senderW, align: "center" });

  const ttdPath = path.join(__dirname, "../../assets/ttd-direktur.png");
  if (docData.include_signature !== false && fs.existsSync(ttdPath)) {
    doc.image(ttdPath, senderX + 22, signTopY + 4, {
      width: 120,
      height: 66,
      fit: [120, 66],
      align: "center",
    });
  }

  doc
    .fillColor("#000000")
    .font("Helvetica-Bold")
    .fontSize(8.8)
    .text("MUHAMAD FAHMI FIKRI", senderX, nameY, {
      width: senderW,
      align: "center",
      underline: true,
    })
    .font("Helvetica")
    .fontSize(8.2)
    .text("PT QAOS KREASI INDONESIA", senderX, nameY + 14, {
      width: senderW,
      align: "center",
    });

  const receiverX = 365;
  const receiverW = 175;
  doc
    .fillColor("#000000")
    .font("Times-Roman")
    .fontSize(9)
    .text("Penerima", receiverX, signTopY, { width: receiverW, align: "center" })
    .font("Helvetica")
    .fontSize(8.8)
    .text("(.......................................)", receiverX, nameY, {
      width: receiverW,
      align: "center",
    });
}

module.exports = { renderSuratJalan };