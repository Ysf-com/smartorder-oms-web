/** @type {import('node-pg-migrate').ColumnDefinitions | undefined} */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    INSERT INTO sizes (code, sort_order)
    SELECT child_size::varchar, 13 + child_size
    FROM generate_series(2, 13) AS child_size
    ON CONFLICT (code) DO NOTHING;

    INSERT INTO product_available_sizes (product_id, material_id, sleeve_type_id, size_id)
    SELECT product.id, material.id, sleeve.id, size.id
    FROM products product
    JOIN materials material ON material.name IN ('Cotton Combed 24s', 'Cotton Combed 30s')
    JOIN sleeve_types sleeve ON sleeve.name = 'Short Sleeve Anak'
    JOIN sizes size ON size.code ~ '^(2|3|4|5|6|7|8|9|10|11|12|13)$'
    WHERE product.code = 'KAOS'
    ON CONFLICT DO NOTHING;

    INSERT INTO product_available_sizes (product_id, material_id, sleeve_type_id, size_id)
    SELECT product.id, material.id, sleeve.id, size.id
    FROM products product
    JOIN materials material ON material.name = 'Cotton Combed 30s'
    JOIN sleeve_types sleeve ON sleeve.name = 'Long Sleeve Anak'
    JOIN sizes size ON size.code ~ '^(2|3|4|5|6|7|8|9|10|11|12|13)$'
    WHERE product.code = 'KAOS'
    ON CONFLICT DO NOTHING;
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    DELETE FROM product_available_sizes pas
    USING products product, materials material, sleeve_types sleeve, sizes size
    WHERE pas.product_id = product.id AND pas.material_id = material.id
      AND pas.sleeve_type_id = sleeve.id AND pas.size_id = size.id
      AND product.code = 'KAOS'
      AND material.name IN ('Cotton Combed 24s', 'Cotton Combed 30s')
      AND sleeve.name IN ('Short Sleeve Anak', 'Long Sleeve Anak')
      AND size.code ~ '^(2|3|4|5|6|7|8|9|10|11|12|13)$'
      AND NOT EXISTS (
        SELECT 1 FROM order_items oi
        WHERE oi.product_id = pas.product_id AND oi.material_id = pas.material_id
          AND oi.sleeve_type_id = pas.sleeve_type_id AND oi.size_id = pas.size_id
      )
      AND NOT EXISTS (
        SELECT 1 FROM product_price_rules pr
        WHERE pr.product_id = pas.product_id AND pr.material_id = pas.material_id
          AND pr.sleeve_type_id = pas.sleeve_type_id AND pr.size_id = pas.size_id
      );
  `);
};
