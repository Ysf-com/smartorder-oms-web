/**
 * Replace the local dummy order with the historical UMKM invoices supplied in
 * context/Data UMKM PT QA_OS/Data Pesanan. The source rows live here so this
 * one-off import is tracked and remains reproducible without changing seeds.
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

const invoices = [
  { number: 'INV-QA-202610-001', date: '2026-10-02', deadline: '2026-10-15', customer: 'TIKA (CABOR BADMINTON)', phone: '0813-1032-2332', address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Jersey V neck grade A', subtotal: 3200000, paid: 3200000, paidAt: '2026-10-20', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'JERSEY', material: 'Dryfit Grade A', color: 'Full Print', sleeve: 'Short Sleeve', method: 'Jersey', position: 'Full print', design: 'Full print', price: 80000, sizes: { S: 2, M: 10, L: 9, XL: 11, '2XL': 5, '3XL': 3 } },
  ] },
  { number: 'INV-QA-202610-002', date: '2026-10-05', deadline: '2026-10-15', customer: 'BARRY (CABOR PIMPONG)', phone: '0813-1418-7655', address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Jersey V neck grade A', subtotal: 3200000, paid: 3200000, paidAt: '2026-10-25', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'JERSEY', material: 'Dryfit Grade A', color: 'Full Print', sleeve: 'Short Sleeve', method: 'Jersey', position: 'Full print', design: 'Full print', price: 80000, sizes: { M: 10, L: 10, XL: 10, '2XL': 5, '3XL': 5 } },
  ] },
  { number: 'INV-QA-202610-003', date: '2026-10-10', deadline: '2026-10-25', customer: 'FEBRY (CABOR BOLA)', phone: '0895-2681-0880', address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Jersey V neck grade A + celana', subtotal: 6080000, paid: 6080000, paidAt: '2026-10-25', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'JERSEY', material: 'Dryfit Grade A', color: 'Full Print', sleeve: 'Short Sleeve', method: 'Jersey', position: 'Full print', design: 'Full print', price: 95000, sizes: { M: 20, L: 15, XL: 19, '2XL': 10 } },
  ] },
  { number: 'INV-QA-202610-004', date: '2026-10-10', deadline: '2026-10-25', customer: 'INDRA (CABOR VOLLY)', phone: '0857-9576-4442', address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Jersey V neck grade A', subtotal: 3200000, paid: 3200000, paidAt: '2026-10-25', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'JERSEY', material: 'Dryfit Grade A', color: 'Full Print', sleeve: 'Short Sleeve', method: 'Jersey', position: 'Full print', design: 'Full print', price: 80000, sizes: { L: 12, XL: 24, '2XL': 4 } },
  ] },
  { number: 'INV-QA-202610-005', date: '2026-10-11', deadline: '2026-10-30', customer: 'Andre Saputra Mangindaan', phone: '0821-1139-8031', address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Jersey Embos Topo + kerah Polo comb.', subtotal: 1800000, paid: 1800000, paidAt: '2026-10-30', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'JERSEY', material: 'Embos Topo', color: 'Full Print', sleeve: 'Short Sleeve', method: 'Jersey', position: 'Full print', design: 'Jersey Embos Topo + kerah Polo comb.', price: 150000, sizes: { M: 1, L: 4, XL: 2, '2XL': 5 } },
  ] },
  { number: 'INV-QA-202610-006', date: '2026-10-13', deadline: '2026-10-25', customer: 'Agung Sanjaya', phone: '0822-1317-8158', address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Jersey V neck grade A', subtotal: 5700000, paid: 5700000, paidAt: '2026-10-27', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'JERSEY', material: 'Dryfit Grade A', color: 'Full Print', sleeve: 'Short Sleeve', method: 'Jersey', position: 'Full print', design: 'Full print', price: 95000, sizes: { S: 3, M: 7, L: 10, XL: 20, '2XL': 20 } },
  ] },
  { number: 'INV-QA-202610-007', date: '2026-10-20', deadline: '2026-10-30', customer: 'Zella', phone: '0823-1182-0812', address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Cotton Combed 30s', subtotal: 5400000, paid: 5400000, paidAt: '2026-10-21', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Steel Blue', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada depan A4', design: 'Logo 25X15 cm', price: 60000, sizes: { S: 5, M: 25, L: 10, XL: 20, '2XL': 9, '3XL': 15, '4XL': 6 } },
  ] },
  { number: 'INV-QA-202610-008', date: '2026-10-22', deadline: '2026-10-27', customer: 'Haidar', phone: '0819-4754-4923', address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Cotton Combed 30s', subtotal: 3500000, paid: 3500000, paidAt: '2026-10-28', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'TOPI', material: 'Baseball', color: 'Forest Green', method: 'Bordir Komputer', position: 'Depan', design: 'Logo 5x5 cm', price: 35000, sizes: { 'All Size': 100 }, customNotes: 'Sumber menandai seluruh 100 pcs sebagai custom.' },
  ] },
  { number: 'INV-QA-202610-009', date: '2026-10-25', deadline: '2026-10-30', customer: 'HENDRI YULIANSYAH', phone: '0821-1348-6715', address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Cotton Combed 30s', subtotal: 1155000, paid: 1155000, paidAt: '2026-10-29', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Maroon', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada Kiri dan belakang', design: 'Logo 6x6 cm', price: 55000, sizes: { S: 1, M: 4, L: 7, XL: 5, '2XL': 4 } },
  ] },
  { number: 'INV-QA-202610-010', date: '2026-10-28', deadline: '2026-11-05', customer: 'Achmad Naufal Tirmidzi', phone: '0813-5769-1048', address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Cotton Combed 24s', subtotal: 5400000, paid: 5400000, paidAt: '2026-11-05', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', sourceDeadline: '05/11/2026 (normalized from 05/112026)', items: [
    { product: 'KAOS', material: 'Cotton Combed 24s', color: 'Black', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada depan A3', design: 'Logo 29x30 cm', price: 60000, sizes: { S: 5, M: 10, L: 30, XL: 30, '2XL': 15 } },
  ] },
  { number: 'INV-QA-202611-001', date: '2026-11-02', deadline: '2026-11-05', customer: 'PT ASTRA AGRO LESTARI', phone: null, address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Cotton combed 24s', subtotal: 75000, paid: 75000, paidAt: '2026-11-03', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'KAOS', material: 'Cotton Combed 24s', color: 'Benhur', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada Kiri & Punggung', design: 'Logo 8x8 cm, Punggung 25x10 cm', price: 75000, sizes: { M: 1 } },
  ] },
  { number: 'INV-QA-202611-002', date: '2026-11-02', deadline: '2026-11-15', customer: 'PT AROW MULTI USAHA', phone: '0852-1054-0520', address: 'Bekasi', summary: 'Kaos Combed 30s sage (Pendek & Panjang) - Sablon DTF', subtotal: 2509000, paid: 2509000, paidAt: '2026-11-03', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Sage', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada Kiri, Punggung, lengan', design: 'Logo 8x8 cm, Punggung 25x10 cm, Logo 8x8 cm', price: 65000, sizes: { M: 5, L: 5, XL: 4 } },
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Sage', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada Kiri, Punggung, lengan', design: 'Logo 8x8 cm, Punggung 25x10 cm, Logo 8x8 cm', price: 70000, sizes: { '2XL': 4 } },
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Sage', sleeve: 'Long Sleeve', method: 'Sablon DTF', position: 'Dada Kiri, Punggung, lengan', design: 'Logo 8x8 cm, Punggung 25x10 cm, Logo 8x8 cm', price: 73000, sizes: { M: 3, L: 11, XL: 3 } },
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Sage', sleeve: 'Long Sleeve', method: 'Sablon DTF', position: 'Dada Kiri, Punggung, lengan', design: 'Logo 8x8 cm, Punggung 25x10 cm, Logo 8x8 cm', price: 78000, sizes: { '2XL': 1 } },
  ] },
  { number: 'INV-QA-202611-003', date: '2026-11-10', deadline: '2026-11-20', customer: 'PT CSUL finance', phone: '0896-8818-7304', address: 'Jl. TB Simatupang No 02 JAKSEL', summary: 'Kaos Combed 30s sage (Pendek & Panjang) - Sablon DTF', subtotal: 1295000, paid: 1295000, paidAt: '2026-11-12', paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Sameday ANTERAJA', items: [
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Sage', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada Kiri', design: 'Logo 6x6 cm', price: 45000, sizes: { S: 1, M: 2, L: 5, XL: 3 } },
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Sage', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada Kiri', design: 'Logo 6x6 cm', price: 50000, sizes: { '2XL': 1 } },
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Sage', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada Kiri', design: 'Logo 6x6 cm', price: 53000, sizes: { '3XL': 1 } },
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Sage', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada Kiri', design: 'Logo 6x6 cm', price: 57000, sizes: { '4XL': 2 } },
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Sage', sleeve: 'Long Sleeve', method: 'Sablon DTF', position: 'Dada Kiri', design: 'Logo 6x6 cm', price: 53000, sizes: { S: 1, M: 3, L: 4, XL: 3 } },
  ] },
  { number: 'INV-QA-202611-004', date: '2026-11-15', deadline: '2026-11-22', customer: 'PT ASTRA AGRO LESTARI', phone: null, address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'Cotton combed 30s maron pendek', subtotal: 1650000, paid: 0, paidAt: null, paymentStatus: 'Belum DP', production: 'COMPLETED', shipping: 'Loco', items: [
    { product: 'KAOS', material: 'Cotton Combed 30s', color: 'Maroon', sleeve: 'Short Sleeve', method: 'Sablon DTF', position: 'Dada tegah', design: 'Logo 15x8 cm', price: 50000, sizes: { S: 2, M: 6, L: 10, XL: 7, '2XL': 4, '3XL': 3, '4XL': 1 } },
  ] },
  { number: 'INV-QA-202611-005', date: '2026-11-24', deadline: '2026-11-30', customer: 'PT SAHABAT TARKTOR', phone: '0813-4112-0006', address: 'Jl. Yos Sudarso No.29, Talise, Kec. Mantikulore, Kota Palu, Sulawesi Tengah 94118', summary: 'POLO katun polyflex hitam dan navy', subtotal: 2700000, paid: 2700000, paidAt: null, paymentStatus: 'Lunas', production: 'COMPLETED', shipping: 'Ekspedisi Reguler Lion Parcel', items: [
    { product: 'POLO', material: 'Katun', color: 'Hitam', sleeve: 'Long Sleeve', method: 'Sablon Polyflex Metallic', sourceMethod: 'Sablon Polyflex', position: 'dada kiri, kanan, punggung, list', design: 'Polyflex reflektor', price: 150000, sizes: { M: 2, L: 1, XL: 8 } },
    { product: 'POLO', material: 'Katun', color: 'Navy', sleeve: 'Long Sleeve', method: 'Sablon Polyflex Metallic', sourceMethod: 'Sablon Polyflex', position: 'dada kiri, kanan, punggung, list', design: 'Polyflex reflektor', price: 150000, sizes: { M: 1, L: 1, XL: 5 } },
  ] },
  { number: 'INV-QA-202611-006', date: '2026-11-25', deadline: '2026-11-30', customer: 'PT ASTRA AGRO LESTARI', phone: null, address: 'Jl. Pulo ayang raya blok OR-1 PULOGADUNG JAKTIM', summary: 'POLO katun Putih dan Hitam Bordir', subtotal: 1500000, paid: 0, paidAt: null, paymentStatus: 'Belum DP', production: 'IN_PRODUCTION', shipping: 'Loco', items: [
    { product: 'POLO', material: 'Katun', color: 'Putih', sleeve: 'Short Sleeve', method: 'Bordir Komputer', position: 'Dada kiri', design: 'panjang 7cm lebar menyesuaikan', price: 125000, sizes: { S: 1, M: 1, L: 1, XL: 2 } },
    { product: 'POLO', material: 'Katun', color: 'Hitam', sleeve: 'Short Sleeve', method: 'Bordir Komputer', position: 'Dada kiri', design: 'panjang 7cm lebar menyesuaikan', price: 125000, sizes: { S: 1, M: 2, L: 1, XL: 3 } },
  ] },
];

async function requireOne(db, sql, params, description) {
  const result = await db.query(sql, params);
  if (result.rows.length !== 1) throw new Error(`Expected one ${description}; found ${result.rows.length}.`);
  return result.rows[0];
}

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = async (pgm) => {
  const db = pgm.db;
  const dummyResult = await db.query(`SELECT id FROM orders WHERE order_number = $1`, ['QAOS-202611-001']);
  if (dummyResult.rows.length > 1) throw new Error('Found multiple QAOS-202611-001 orders; refusing to delete ambiguously.');
  const duplicate = await db.query(
    `SELECT order_number FROM orders WHERE order_number = ANY($1::text[])`,
    [invoices.map(({ number }) => number)]
  );
  if (duplicate.rows.length) throw new Error(`Invoice orders already exist: ${duplicate.rows.map((r) => r.order_number).join(', ')}`);

  await db.query(`CREATE TABLE _backup_179770_dummy_orders AS SELECT * FROM orders WHERE order_number = $1`, ['QAOS-202611-001']);
  await db.query(`CREATE TABLE _backup_179770_dummy_items AS SELECT oi.* FROM order_items oi JOIN _backup_179770_dummy_orders o ON o.id = oi.order_id`);
  await db.query(`CREATE TABLE _backup_179770_dummy_payments AS SELECT p.* FROM payments p JOIN _backup_179770_dummy_orders o ON o.id = p.order_id`);
  await db.query(`CREATE TABLE _backup_179770_dummy_logs AS SELECT l.* FROM order_status_logs l JOIN _backup_179770_dummy_orders o ON o.id = l.order_id`);
  await db.query(`ALTER TABLE orders ALTER COLUMN customer_whatsapp DROP NOT NULL`);
  await db.query(`DELETE FROM orders WHERE order_number = $1`, ['QAOS-202611-001']);

  const polo = await requireOne(db, `SELECT id FROM products WHERE code = 'POLO'`, [], 'POLO product');
  let katun = (await db.query(`SELECT id FROM materials WHERE code = 'KATUN_INVOICE_HISTORY'`)).rows[0];
  if (!katun) {
    katun = (await db.query(
      `INSERT INTO materials (code, name, is_active) VALUES ('KATUN_INVOICE_HISTORY', 'Katun (sumber invoice)', false) RETURNING id`
    )).rows[0];
  }
  await db.query(`INSERT INTO product_materials (product_id, material_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [polo.id, katun.id]);

  const products = new Map((await db.query(`SELECT id, code, min_grosir_qty FROM products`)).rows.map((r) => [r.code, r]));
  const materials = new Map((await db.query(`SELECT id, name FROM materials`)).rows.map((r) => [r.name, r.id]));
  const sizes = new Map((await db.query(`SELECT id, code FROM sizes`)).rows.map((r) => [r.code, r.id]));
  const sleeves = new Map((await db.query(`SELECT id, name FROM sleeve_types`)).rows.map((r) => [r.name, r.id]));
  const orderColors = await db.query(`
    SELECT pc.product_id, pc.color_id, lower(c.name) AS color_name FROM product_colors pc
    JOIN colors c ON c.id = pc.color_id
  `);
  const colorMap = new Map(orderColors.rows.map((r) => [`${r.product_id}:${r.color_name}`, r.color_id]));
  const printConfigs = (await db.query(`
    SELECT p.id AS product_id, cfg.id, cfg.custom_method, cfg.customization_code
    FROM product_print_configs ppc JOIN products p ON p.id = ppc.product_id
    JOIN print_configs cfg ON cfg.id = ppc.print_config_id
    WHERE ppc.is_active = true AND cfg.is_active = true
  `)).rows;

  for (const invoice of invoices) {
    if (!invoice.date || !invoice.subtotal || !invoice.items.length) throw new Error(`Invalid source invoice ${invoice.number}`);
    const expectedSubtotal = invoice.items.reduce((sum, item) =>
      sum + Object.values(item.sizes).reduce((qty, value) => qty + value, 0) * item.price, 0);
    if (expectedSubtotal !== invoice.subtotal) throw new Error(`Item totals (${expectedSubtotal}) do not match ${invoice.number} subtotal (${invoice.subtotal}).`);

    const total = invoice.subtotal;
    const order = (await db.query(`
      INSERT INTO orders (
        order_number, production_status, customer_name, customer_whatsapp, customer_institution,
        shipping_address, order_date, deadline, dp_target_amount, subtotal_amount,
        discount_amount, additional_cost, total_amount, notes, priority, stock_status,
        shipping_info, payment_status
      ) VALUES ($1,$2,$3,$4,$3,$5,$6,$7,$8,$9,0,0,$10,$11,'normal','ready',$12,$13)
      RETURNING id
    `, [invoice.number, invoice.production, invoice.customer, invoice.phone, invoice.address,
      invoice.date, invoice.deadline, invoice.paid, invoice.subtotal, total,
      `Imported from UMKM invoice workbook. ${invoice.summary}${invoice.sourceDeadline ? ` | Deadline source: ${invoice.sourceDeadline}` : ''}${invoice.paid > 0 && !invoice.paidAt ? ` | Payment source: ${invoice.paymentStatus}, ${invoice.paid} IDR; paid date not recorded` : ''}`,
      invoice.shipping, invoice.paymentStatus])).rows[0];

    for (const item of invoice.items) {
      const product = products.get(item.product);
      if (!product) throw new Error(`Unknown product ${item.product} for ${invoice.number}`);
      let materialId = materials.get(item.material);
      if (!materialId && item.material === 'Katun') materialId = katun.id;
      if (!materialId) throw new Error(`Unknown material ${item.material} for ${invoice.number}`);
      const colorId = colorMap.get(`${product.id}:${String(item.color || '').toLowerCase()}`) || null;
      const sleeveId = item.sleeve ? (sleeves.get(item.sleeve) || null) : null;
      const config = printConfigs.find((c) => c.product_id === product.id && c.custom_method === item.method &&
        ((item.method === 'Jersey' && c.customization_code === 'FULL_PRINT') ||
         (item.product === 'POLO' && item.method === 'Bordir Komputer' && c.customization_code === 'BORDIR_1T') ||
         (item.product === 'TOPI' && item.method === 'Bordir Komputer' && c.customization_code === '1T')));
      const method = item.method === 'Sablon Polyflex' ? 'Sablon Polyflex Metallic' : item.method;
      const noteParts = [`Metode: ${method}`];
      if (item.sourceMethod && item.sourceMethod !== method) noteParts.push(`Metode sumber: ${item.sourceMethod}`);
      if (item.position) noteParts.push(`Posisi Kustom: ${item.position}`);
      if (item.material === 'Katun') noteParts.push('Bahan sumber: Katun');
      if (item.color) noteParts.push(`Warna sumber: ${item.color}`);
      if (item.customNotes) noteParts.push(item.customNotes);
      const qty = Object.values(item.sizes).reduce((sum, n) => sum + n, 0);
      const tier = qty >= Number(product.min_grosir_qty) ? 'GROSIR' : 'SATUAN';
      for (const [sizeCode, quantity] of Object.entries(item.sizes)) {
        const sizeId = sizes.get(sizeCode);
        if (!sizeId) throw new Error(`Unknown size ${sizeCode} for ${invoice.number}`);
        await db.query(`
          INSERT INTO order_items (
            order_id, product_id, material_id, color_id, print_config_id, sleeve_type_id,
            size_id, quantity, price_tier, is_custom, unit_price, line_total,
            price_override_reason, print_position, design_size, custom_print_notes
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,true,$10,$11,$12,$13,$14,$15)
        `, [order.id, product.id, materialId, colorId, config?.id || null, sleeveId,
          sizeId, quantity, tier, item.price, item.price * quantity,
          `Historical invoice price (${invoice.number})`, item.position || null,
          item.design || null, noteParts.join(' | ')]);
      }
    }

    if (invoice.paid > 0 && invoice.paidAt) {
      await db.query(`
        INSERT INTO payments (order_id, payment_stage, amount, payment_method, status, paid_at)
        VALUES ($1, $2, $3, 'Tidak dicatat di sumber', 'VERIFIED', $4)
      `, [order.id, invoice.paymentStatus === 'Lunas' ? 'FULL' : 'DP', invoice.paid, invoice.paidAt]);
    }
    await db.query(`INSERT INTO order_status_logs (order_id, from_status, to_status, notes)
      VALUES ($1, NULL, $2, $3)`, [order.id, invoice.production, `Imported from ${invoice.number}`]);
  }
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = async (pgm) => {
  const db = pgm.db;
  await db.query(`DELETE FROM orders WHERE order_number = ANY($1::text[])`, [invoices.map(({ number }) => number)]);
  await db.query(`INSERT INTO orders SELECT * FROM _backup_179770_dummy_orders`);
  await db.query(`INSERT INTO order_items SELECT * FROM _backup_179770_dummy_items`);
  await db.query(`INSERT INTO payments SELECT * FROM _backup_179770_dummy_payments`);
  await db.query(`INSERT INTO order_status_logs SELECT * FROM _backup_179770_dummy_logs`);
  await db.query(`DROP TABLE _backup_179770_dummy_logs, _backup_179770_dummy_payments,
    _backup_179770_dummy_items, _backup_179770_dummy_orders`);
  await db.query(`DELETE FROM product_materials pm USING products p, materials m
    WHERE pm.product_id = p.id AND p.code = 'POLO' AND pm.material_id = m.id AND m.code = 'KATUN_INVOICE_HISTORY'
      AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.material_id = m.id)`);
  await db.query(`DELETE FROM materials WHERE code = 'KATUN_INVOICE_HISTORY'
    AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.material_id = materials.id)`);
  await db.query(`ALTER TABLE orders ALTER COLUMN customer_whatsapp SET NOT NULL`);
};
