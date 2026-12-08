/** @type {import('node-pg-migrate').ColumnDefinitions | undefined} */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    INSERT INTO sleeve_types (name)
    VALUES
      ('Short Sleeve Anak'),
      ('Short Sleeve Oversize'),
      ('Short Sleeve Slimfit'),
      ('Long Sleeve Anak'),
      ('Rib Long Sleeve'),
      ('Raglan'),
      ('lainnya')
    ON CONFLICT (name) DO NOTHING;
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    DELETE FROM sleeve_types st
    WHERE st.name IN (
      'Short Sleeve Anak', 'Short Sleeve Oversize', 'Short Sleeve Slimfit',
      'Long Sleeve Anak', 'Rib Long Sleeve', 'Raglan', 'lainnya'
    )
      AND NOT EXISTS (SELECT 1 FROM product_price_rules pr WHERE pr.sleeve_type_id = st.id)
      AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.sleeve_type_id = st.id)
      AND NOT EXISTS (SELECT 1 FROM product_available_sizes pas WHERE pas.sleeve_type_id = st.id);
  `);
};
