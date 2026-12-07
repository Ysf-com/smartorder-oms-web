/**
 * Align the live, tracked catalog and order tables with the revised OMS names.
 * Existing historical migrations remain untouched; legacy order item JSON is
 * retained for the separate normalized-item migration.
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.renameColumn('users', 'username', 'name');
  pgm.renameColumn('products', 'grosir_min_qty', 'min_grosir_qty');

  pgm.renameColumn('orders', 'order_code', 'order_number');
  pgm.renameColumn('orders', 'status', 'production_status');
  pgm.renameColumn('orders', 'customer_phone', 'customer_whatsapp');
  pgm.renameColumn('orders', 'deadline_date', 'deadline');
  pgm.renameColumn('orders', 'subtotal', 'subtotal_amount');
  pgm.renameColumn('orders', 'shipping_cost', 'additional_cost');
  pgm.renameColumn('orders', 'dp_amount', 'dp_target_amount');
  pgm.renameColumn('order_documents', 'generated_at', 'created_at');

  pgm.addColumns('payments', {
    verified_by: {
      type: 'integer',
      references: 'users(id)',
      onDelete: 'RESTRICT',
    },
  });

  pgm.addColumns('orders', {
    priority: { type: 'varchar(20)', notNull: true, default: 'normal' },
    stock_status: { type: 'varchar(20)', notNull: true, default: 'ready' },
    payment_status: { type: 'varchar(30)', notNull: true, default: 'Belum DP' },
    shipping_info: { type: 'varchar(150)' },
  });
  pgm.addConstraint('orders', 'ck_orders_priority', {
    check: `priority IN ('normal', 'mendesak')`,
  });
  pgm.addConstraint('orders', 'ck_orders_stock_status', {
    check: `stock_status IN ('ready', 'kosong')`,
  });
  pgm.addConstraint('orders', 'ck_orders_payment_status', {
    check: `payment_status IN ('Belum DP', 'Sudah DP', 'Lunas')`,
  });
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.dropColumns('payments', ['verified_by']);
  pgm.renameColumn('order_documents', 'created_at', 'generated_at');

  pgm.dropConstraint('orders', 'ck_orders_payment_status');
  pgm.dropConstraint('orders', 'ck_orders_stock_status');
  pgm.dropConstraint('orders', 'ck_orders_priority');
  pgm.dropColumns('orders', ['priority', 'stock_status', 'payment_status', 'shipping_info']);

  pgm.renameColumn('orders', 'dp_target_amount', 'dp_amount');
  pgm.renameColumn('orders', 'additional_cost', 'shipping_cost');
  pgm.renameColumn('orders', 'subtotal_amount', 'subtotal');
  pgm.renameColumn('orders', 'deadline', 'deadline_date');
  pgm.renameColumn('orders', 'customer_whatsapp', 'customer_phone');
  pgm.renameColumn('orders', 'production_status', 'status');
  pgm.renameColumn('orders', 'order_number', 'order_code');

  pgm.renameColumn('products', 'min_grosir_qty', 'grosir_min_qty');
  pgm.renameColumn('users', 'name', 'username');
};
