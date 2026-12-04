/**
 * Align PostgreSQL schema with Dokumentasi Skema Database & ERD and Master Data Katalog Produk.
 * - Creates product_allowed_colors pivot table
 * - Drops replaced print-area columns (front_area, back_area) on product_print_configs
 * - Adds new ERD columns across products, product_print_configs, product_price_rules,
 *   product_colors, users, orders, order_items, order_documents, order_status_logs
 * - Widens size_code / sleeve_type / custom_method and updates CHECK constraints to
 *   exact case-sensitive catalog labels (with 'None' as the non-sleeved fallback)
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

const CATALOG_CUSTOM_METHODS = [
  'Sablon DTF',
  'Sablon UV',
  'Sablon Polyflex Glow in The Dark',
  'Sablon Polyflex Bludru',
  'Sablon Polyflex Metallic',
  'Bordir Komputer',
  'lainnya',
];

const ALLOWED_SLEEVE_TYPES = [
  'Short Sleeve',
  'Short Sleeve Anak',
  'Short Sleeve Oversize',
  'Short Sleeve Slimfit',
  'Long Sleeve',
  'Long Sleeve Anak',
  'Rib Long Sleeve',
  'Raglan',
  'None',
  'NA',
  'lainnya',
];

const quoteList = (values) => values.map((v) => `'${v.replace(/'/g, "''")}'`).join(', ');

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
  // 1. products
  pgm.addColumns('products', {
    description: { type: 'varchar(250)' },
    starting_price: { type: 'numeric(12,2)' },
    estimated_lead_days: { type: 'integer' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });
  pgm.addConstraint('products', 'uq_products_name', { unique: ['name'] });

  // 2. product_print_configs
  pgm.dropConstraint('product_print_configs', 'ck_product_print_configs_method', {
    ifExists: true,
  });
  pgm.alterColumn('product_print_configs', 'custom_method', {
    type: 'varchar(40)',
    notNull: true,
  });
  pgm.alterColumn('product_print_configs', 'name', {
    notNull: false,
  });
  pgm.addColumns('product_print_configs', {
    print_details: { type: 'varchar(150)' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });
  pgm.sql(`
    UPDATE product_print_configs
    SET print_details = COALESCE(print_details, name),
        custom_method = CASE
          WHEN UPPER(custom_method) = 'SABLON' THEN 'Sablon DTF'
          WHEN UPPER(custom_method) = 'BORDIR' THEN 'Bordir Komputer'
          ELSE custom_method
        END;
  `);
  pgm.dropColumns('product_print_configs', ['front_area', 'back_area'], { ifExists: true });
  pgm.addConstraint('product_print_configs', 'ck_product_print_configs_method', {
    check: `custom_method IN (${quoteList(CATALOG_CUSTOM_METHODS)})`,
  });

  // 3. product_price_rules
  pgm.dropConstraint('product_price_rules', 'ck_product_price_rules_sleeve', {
    ifExists: true,
  });
  pgm.alterColumn('product_price_rules', 'sleeve_type', {
    type: 'varchar(30)',
    notNull: true,
    default: 'None',
  });
  pgm.alterColumn('product_price_rules', 'size_code', {
    type: 'varchar(25)',
    notNull: true,
  });
  pgm.addColumns('product_price_rules', {
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });
  pgm.sql(`
    UPDATE product_price_rules
    SET sleeve_type = CASE
      WHEN sleeve_type = 'SHORT' THEN 'Short Sleeve'
      WHEN sleeve_type = 'LONG' THEN 'Long Sleeve'
      WHEN sleeve_type = 'NA' THEN 'None'
      ELSE sleeve_type
    END;
  `);
  pgm.addConstraint('product_price_rules', 'ck_product_price_rules_sleeve', {
    check: `sleeve_type IN (${quoteList(ALLOWED_SLEEVE_TYPES)})`,
  });

  // 4. product_colors
  pgm.dropConstraint('product_colors', 'ck_product_colors_catalog_number', { ifExists: true });
  pgm.dropConstraint('product_colors', 'ck_product_colors_hex', { ifExists: true });
  pgm.alterColumn('product_colors', 'catalog_number', { notNull: false });
  pgm.alterColumn('product_colors', 'hex_code', { notNull: false });
  pgm.addColumns('product_colors', {
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });
  pgm.addConstraint('product_colors', 'ck_product_colors_catalog_number', {
    check: 'catalog_number IS NULL OR (catalog_number >= 1 AND catalog_number <= 36)',
  });
  pgm.addConstraint('product_colors', 'ck_product_colors_hex', {
    check: `hex_code IS NULL OR hex_code ~ '^#[0-9A-Fa-f]{6}$'`,
  });

  // 5. product_allowed_colors
  pgm.createTable('product_allowed_colors', {
    product_id: {
      type: 'integer',
      notNull: true,
      references: 'products(id)',
      onDelete: 'CASCADE',
    },
    color_id: {
      type: 'integer',
      notNull: true,
      references: 'product_colors(id)',
      onDelete: 'CASCADE',
    },
  });
  pgm.addConstraint('product_allowed_colors', 'pk_product_allowed_colors', {
    primaryKey: ['product_id', 'color_id'],
  });
  pgm.createIndex('product_allowed_colors', 'color_id');

  // 6. size_surcharges
  pgm.alterColumn('size_surcharges', 'size_code', {
    type: 'varchar(25)',
    notNull: true,
  });

  // 7. users
  pgm.addColumns('users', {
    role: { type: 'varchar(20)', notNull: true, default: 'ADMIN' },
  });
  pgm.addConstraint('users', 'ck_users_role', {
    check: `role IN ('ADMIN', 'OWNER')`,
  });

  // 8. orders
  pgm.addColumns('orders', {
    created_by: {
      type: 'integer',
      references: 'users(id)',
      onDelete: 'SET NULL',
    },
  });
  pgm.createIndex('orders', 'created_by');

  // 9. order_items
  pgm.dropConstraint('order_items', 'ck_order_items_sleeve', { ifExists: true });
  pgm.alterColumn('order_items', 'sleeve_type', {
    type: 'varchar(30)',
    notNull: true,
    default: 'None',
  });
  pgm.sql(`
    UPDATE order_items
    SET sleeve_type = CASE
      WHEN sleeve_type = 'SHORT' THEN 'Short Sleeve'
      WHEN sleeve_type = 'LONG' THEN 'Long Sleeve'
      WHEN sleeve_type = 'NA' THEN 'None'
      ELSE sleeve_type
    END;
  `);
  pgm.addConstraint('order_items', 'ck_order_items_sleeve', {
    check: `sleeve_type IN (${quoteList(ALLOWED_SLEEVE_TYPES)})`,
  });
  pgm.addColumns('order_items', {
    is_custom_price: { type: 'boolean', notNull: true, default: false },
    custom_price_reason: { type: 'text' },
  });

  // 10. order_documents
  pgm.addColumns('order_documents', {
    status: { type: 'varchar(20)', notNull: true, default: 'ISSUED' },
    issued_date: { type: 'date', notNull: true, default: pgm.func('CURRENT_DATE') },
    due_date: { type: 'date' },
    notes: { type: 'text' },
    pdf_url: { type: 'text' },
    created_by: {
      type: 'integer',
      references: 'users(id)',
      onDelete: 'SET NULL',
    },
  });
  pgm.addConstraint('order_documents', 'ck_order_documents_status', {
    check: `status IN ('ISSUED', 'VOID')`,
  });

  // 11. order_status_logs
  pgm.addColumns('order_status_logs', {
    changed_by: {
      type: 'integer',
      references: 'users(id)',
      onDelete: 'SET NULL',
    },
  });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
  // 11. order_status_logs
  pgm.dropColumns('order_status_logs', ['changed_by'], { ifExists: true });

  // 10. order_documents
  pgm.dropConstraint('order_documents', 'ck_order_documents_status', { ifExists: true });
  pgm.dropColumns(
    'order_documents',
    ['status', 'issued_date', 'due_date', 'notes', 'pdf_url', 'created_by'],
    { ifExists: true }
  );

  // 9. order_items
  pgm.dropColumns('order_items', ['is_custom_price', 'custom_price_reason'], { ifExists: true });
  pgm.dropConstraint('order_items', 'ck_order_items_sleeve', { ifExists: true });
  pgm.sql(`
    UPDATE order_items
    SET sleeve_type = CASE
      WHEN sleeve_type LIKE 'Short Sleeve%' THEN 'SHORT'
      WHEN sleeve_type LIKE '%Long Sleeve%' THEN 'LONG'
      ELSE 'NA'
    END;
  `);
  pgm.alterColumn('order_items', 'sleeve_type', {
    type: 'varchar(15)',
    notNull: true,
    default: 'NA',
  });
  pgm.addConstraint('order_items', 'ck_order_items_sleeve', {
    check: `sleeve_type IN ('SHORT', 'LONG', 'NA')`,
  });

  // 8. orders
  pgm.dropIndex('orders', 'created_by', { ifExists: true });
  pgm.dropColumns('orders', ['created_by'], { ifExists: true });

  // 7. users
  pgm.dropConstraint('users', 'ck_users_role', { ifExists: true });
  pgm.dropColumns('users', ['role'], { ifExists: true });

  // 6. size_surcharges
  pgm.alterColumn('size_surcharges', 'size_code', {
    type: 'varchar(15)',
    notNull: true,
  });

  // 5. product_allowed_colors
  pgm.dropTable('product_allowed_colors', { ifExists: true });

  // 4. product_colors
  pgm.dropConstraint('product_colors', 'ck_product_colors_hex', { ifExists: true });
  pgm.dropConstraint('product_colors', 'ck_product_colors_catalog_number', { ifExists: true });
  pgm.dropColumns('product_colors', ['created_at', 'updated_at'], { ifExists: true });
  pgm.sql(`
    DELETE FROM product_colors WHERE catalog_number IS NULL OR hex_code IS NULL;
  `);
  pgm.alterColumn('product_colors', 'hex_code', { notNull: true });
  pgm.alterColumn('product_colors', 'catalog_number', { notNull: true });
  pgm.addConstraint('product_colors', 'ck_product_colors_catalog_number', {
    check: 'catalog_number >= 1 AND catalog_number <= 36',
  });
  pgm.addConstraint('product_colors', 'ck_product_colors_hex', {
    check: `hex_code ~ '^#[0-9A-Fa-f]{6}$'`,
  });

  // 3. product_price_rules
  pgm.dropConstraint('product_price_rules', 'ck_product_price_rules_sleeve', { ifExists: true });
  pgm.sql(`
    UPDATE product_price_rules
    SET sleeve_type = CASE
      WHEN sleeve_type LIKE 'Short Sleeve%' THEN 'SHORT'
      WHEN sleeve_type LIKE '%Long Sleeve%' THEN 'LONG'
      ELSE 'NA'
    END;
  `);
  pgm.dropColumns('product_price_rules', ['created_at', 'updated_at'], { ifExists: true });
  pgm.alterColumn('product_price_rules', 'size_code', {
    type: 'varchar(20)',
    notNull: true,
  });
  pgm.alterColumn('product_price_rules', 'sleeve_type', {
    type: 'varchar(20)',
    notNull: true,
    default: 'NA',
  });
  pgm.addConstraint('product_price_rules', 'ck_product_price_rules_sleeve', {
    check: `sleeve_type IN ('SHORT', 'LONG', 'NA')`,
  });

  // 2. product_print_configs
  pgm.dropConstraint('product_print_configs', 'ck_product_print_configs_method', {
    ifExists: true,
  });
  pgm.sql(`
    UPDATE product_print_configs
    SET custom_method = CASE
      WHEN LOWER(custom_method) LIKE '%bordir%' THEN 'BORDIR'
      ELSE 'SABLON'
    END;
  `);
  pgm.addColumns('product_print_configs', {
    front_area: { type: 'varchar(30)' },
    back_area: { type: 'varchar(30)' },
  });
  pgm.dropColumns('product_print_configs', ['print_details', 'created_at', 'updated_at'], {
    ifExists: true,
  });
  pgm.alterColumn('product_print_configs', 'custom_method', {
    type: 'varchar(30)',
    notNull: true,
  });
  pgm.addConstraint('product_print_configs', 'ck_product_print_configs_method', {
    check: `LOWER(custom_method) IN ('sablon', 'bordir')`,
  });

  // 1. products
  pgm.dropConstraint('products', 'uq_products_name', { ifExists: true });
  pgm.dropColumns(
    'products',
    ['description', 'starting_price', 'estimated_lead_days', 'created_at', 'updated_at'],
    { ifExists: true }
  );
};
