/**
 * Treat legacy Raglan as Raglan Short Sleeve and keep the old catalog label
 * inactive, preserving its row for any historical foreign-key references.
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    DELETE FROM product_available_sizes old_variant
    USING sleeve_types old_sleeve, sleeve_types short_sleeve, product_available_sizes canonical
    WHERE old_variant.sleeve_type_id = old_sleeve.id AND old_sleeve.name = 'Raglan'
      AND short_sleeve.name = 'Raglan Short Sleeve'
      AND canonical.product_id = old_variant.product_id
      AND canonical.material_id = old_variant.material_id
      AND canonical.sleeve_type_id = short_sleeve.id
      AND canonical.size_id = old_variant.size_id;

    UPDATE product_available_sizes pas SET sleeve_type_id = canonical.id
    FROM sleeve_types old_sleeve, sleeve_types canonical
    WHERE pas.sleeve_type_id = old_sleeve.id AND old_sleeve.name = 'Raglan'
      AND canonical.name = 'Raglan Short Sleeve';

    UPDATE product_price_rules rule
    SET sleeve_type = 'Raglan Short Sleeve', sleeve_type_id = canonical.id
    FROM sleeve_types old_sleeve, sleeve_types canonical
    WHERE rule.sleeve_type_id = old_sleeve.id AND old_sleeve.name = 'Raglan'
      AND canonical.name = 'Raglan Short Sleeve';

    UPDATE order_items item SET sleeve_type_id = canonical.id
    FROM sleeve_types old_sleeve, sleeve_types canonical
    WHERE item.sleeve_type_id = old_sleeve.id AND old_sleeve.name = 'Raglan'
      AND canonical.name = 'Raglan Short Sleeve';

    UPDATE sleeve_types SET is_active = false WHERE name = 'Raglan';
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    UPDATE sleeve_types SET is_active = true WHERE name = 'Raglan';
  `);
};
