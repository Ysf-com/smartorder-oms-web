/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
    pgm.createTable("documents", {
    id: "id",
    document_number: { type: "varchar(50)", notNull: true, unique: true },
    order_code: { type: "varchar(50)", notNull: true },
    customer_name: { type: "varchar(150)", notNull: true },
    contact_person: { type: "varchar(100)" },
    phone: { type: "varchar(30)" },
    address: { type: "text" },
    product_name: { type: "varchar(150)", notNull: true },
    product_description: { type: "text" },
    quantity: { type: "integer", notNull: true, default: 1 },
    unit_price: { type: "bigint", notNull: true, default: 0 },
    subtotal: { type: "bigint", notNull: true, default: 0 },
    discount: { type: "bigint", notNull: true, default: 0 },
    total_order: { type: "bigint", notNull: true, default: 0 },
    amount_due: { type: "bigint", notNull: true, default: 0 },
    type: {
      type: "varchar(30)",
      notNull: true, // 'quotation' | 'invoice_dp' | 'invoice_pelunasan' | 'surat_jalan'
    },
    issue_date: { type: "date", notNull: true },
    due_date: { type: "date" },
    notes: { type: "text" },
    created_at: {
      type: "timestamp",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
  });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.dropTable("documents");
};
