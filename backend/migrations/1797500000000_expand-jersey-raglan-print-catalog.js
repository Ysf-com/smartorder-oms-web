/**
 * Add the Jersey order-sheet catalog as provisional selling-price data, split
 * Raglan into its actual sleeve variants, and allow identical print codes for
 * different methods (for example Topi Sablon 1T and Bordir 1T).
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    ALTER TABLE product_print_configs
      DROP CONSTRAINT IF EXISTS uq_product_print_configs_product_code;
    CREATE UNIQUE INDEX IF NOT EXISTS uq_product_print_configs_product_method_code
      ON product_print_configs (product_id, custom_method, code);

    ALTER TABLE product_print_configs
      DROP CONSTRAINT IF EXISTS ck_product_print_configs_method;
    ALTER TABLE product_print_configs
      ADD CONSTRAINT ck_product_print_configs_method
      CHECK (custom_method IN (
        'Sablon DTF', 'Sablon UV', 'Sablon Polyflex Glow in The Dark',
        'Sablon Polyflex Bludru', 'Sablon Polyflex Metallic',
        'Bordir Komputer', 'Jersey', 'lainnya'
      ));

    ALTER TABLE product_price_rules
      DROP CONSTRAINT IF EXISTS ck_product_price_rules_sleeve;
    ALTER TABLE product_price_rules
      ADD CONSTRAINT ck_product_price_rules_sleeve CHECK (sleeve_type IN (
        'Short Sleeve', 'Short Sleeve Anak', 'Short Sleeve Oversize',
        'Short Sleeve Slimfit', 'Long Sleeve', 'Long Sleeve Anak',
        'Rib Long Sleeve', 'Raglan Long Sleeve', 'Raglan Short Sleeve',
        'Raglan 3/4', 'Raglan', 'None', 'NA', 'lainnya'
      ));

    INSERT INTO sleeve_types (name)
    VALUES ('Raglan Long Sleeve'), ('Raglan Short Sleeve'), ('Raglan 3/4')
    ON CONFLICT (name) DO NOTHING;
    UPDATE sleeve_types old
    SET name = 'Raglan Short Sleeve'
    WHERE old.name = 'Raglan'
      AND NOT EXISTS (SELECT 1 FROM sleeve_types canonical WHERE canonical.name = 'Raglan Short Sleeve');
    UPDATE product_price_rules SET sleeve_type = 'Raglan Short Sleeve' WHERE sleeve_type = 'Raglan';

    INSERT INTO materials (code, name)
    VALUES ('DRYFIT_GRADE_A', 'Dryfit Grade A'), ('EMBOS_TOPO', 'Embos Topo')
    ON CONFLICT (name) DO NOTHING;
    INSERT INTO sizes (code, sort_order)
    VALUES ('S', 2), ('M', 3), ('L', 4), ('XL', 5), ('2XL', 6), ('3XL', 7)
    ON CONFLICT (code) DO NOTHING;

    INSERT INTO colors (catalog_number, name, hex_code, is_active, updated_at)
    VALUES (NULL, 'Full Print', NULL, true, now())
    ON CONFLICT (name) DO UPDATE SET is_active = true, updated_at = now();

    INSERT INTO product_materials (product_id, material_id)
    SELECT product.id, material.id
    FROM products product CROSS JOIN materials material
    WHERE product.code = 'JERSEY' AND material.name IN ('Dryfit Grade A', 'Embos Topo')
    ON CONFLICT DO NOTHING;
    INSERT INTO product_colors (product_id, color_id)
    SELECT product.id, color.id FROM products product CROSS JOIN colors color
    WHERE product.code = 'JERSEY' AND color.name = 'Full Print'
    ON CONFLICT (product_id, color_id) DO NOTHING;
    INSERT INTO product_allowed_colors (product_id, color_id)
    SELECT product.id, color.id FROM products product CROSS JOIN colors color
    WHERE product.code = 'JERSEY' AND color.name = 'Full Print'
    ON CONFLICT (product_id, color_id) DO NOTHING;

    INSERT INTO print_configs (customization_code, custom_method, print_details, is_custom_price, is_active)
    VALUES
      ('FULL_PRINT', 'Jersey', 'Full print', false, true),
      ('1T', 'Bordir Komputer', 'Bordir 1 Titik (Topi)', true, true),
      ('2T', 'Bordir Komputer', 'Bordir 2 Titik (Topi)', true, true),
      ('3T', 'Bordir Komputer', 'Bordir 3 Titik (Topi)', true, true)
    ON CONFLICT (customization_code, custom_method, print_details)
    DO UPDATE SET is_custom_price = EXCLUDED.is_custom_price, is_active = true;

    INSERT INTO product_print_configs (
      product_id, code, custom_method, name, print_details, is_custom_price, is_active,
      print_config_id, updated_at
    )
    SELECT product.id, config.customization_code, config.custom_method,
           config.customization_code || ' — ' || config.print_details,
           config.print_details, config.is_custom_price, true, config.id, now()
    FROM products product
    JOIN print_configs config ON
      (product.code = 'JERSEY' AND config.custom_method = 'Jersey' AND config.customization_code = 'FULL_PRINT')
      OR (product.code = 'TOPI' AND config.custom_method = 'Bordir Komputer'
        AND config.customization_code IN ('1T', '2T', '3T')
        AND (config.customization_code <> '1T' OR NOT EXISTS (
          SELECT 1 FROM product_print_configs old
          WHERE old.product_id = product.id AND old.code = 'BORDIR_1T'
            AND old.custom_method = 'Bordir Komputer'))
        AND config.print_details = CASE config.customization_code
          WHEN '1T' THEN 'Bordir 1 Titik (Topi)'
          WHEN '2T' THEN 'Bordir 2 Titik (Topi)'
          ELSE 'Bordir 3 Titik (Topi)' END)
    ON CONFLICT (product_id, custom_method, code) DO UPDATE
      SET name = EXCLUDED.name, print_details = EXCLUDED.print_details,
          is_custom_price = EXCLUDED.is_custom_price, is_active = true,
          print_config_id = EXCLUDED.print_config_id, updated_at = now();

    UPDATE product_print_configs ppc SET is_active = false, updated_at = now()
    FROM products product
    WHERE ppc.product_id = product.id AND product.code = 'JERSEY'
      AND NOT (ppc.code = 'FULL_PRINT' AND ppc.custom_method = 'Jersey');

    UPDATE product_print_configs ppc
    SET code = '1T',
        name = '1T — Bordir 1 Titik (Topi)',
        print_details = 'Bordir 1 Titik (Topi)',
        is_custom_price = true,
        print_config_id = config.id,
        updated_at = now()
    FROM products product, print_configs config
    WHERE ppc.product_id = product.id AND product.code = 'TOPI'
      AND ppc.code = 'BORDIR_1T' AND ppc.custom_method = 'Bordir Komputer'
      AND config.customization_code = '1T' AND config.custom_method = 'Bordir Komputer'
      AND config.print_details = 'Bordir 1 Titik (Topi)';

    UPDATE product_price_rules rule
    SET print_config_id = ppc.print_config_id
    FROM product_print_configs ppc
    JOIN products product ON product.id = ppc.product_id
    WHERE rule.legacy_print_config_id = ppc.id
      AND product.code = 'TOPI' AND ppc.code = '1T'
      AND ppc.custom_method = 'Bordir Komputer';

    UPDATE order_items item
    SET print_config_id = config.id
    FROM products product, print_configs old_config, print_configs config
    WHERE item.product_id = product.id AND product.code = 'TOPI'
      AND item.print_config_id = old_config.id
      AND old_config.customization_code = 'BORDIR_1T'
      AND old_config.custom_method = 'Bordir Komputer'
      AND old_config.print_details = 'Bordir 1 Titik (Topi)'
      AND config.customization_code = '1T'
      AND config.custom_method = 'Bordir Komputer'
      AND config.print_details = 'Bordir 1 Titik (Topi)';

    INSERT INTO product_available_sizes (product_id, material_id, sleeve_type_id, size_id)
    SELECT product.id, material.id, sleeve.id, size.id
    FROM products product
    JOIN materials material ON material.name IN ('Dryfit Grade A', 'Embos Topo')
    JOIN sleeve_types sleeve ON sleeve.name = 'Short Sleeve'
    JOIN sizes size ON size.code IN ('S', 'M', 'L', 'XL', '2XL', '3XL')
    WHERE product.code = 'JERSEY'
    ON CONFLICT DO NOTHING;

    INSERT INTO product_price_rules (
      product_id, legacy_print_config_id, material_code, sleeve_type, size_code, price_tier,
      selling_price, material_id, sleeve_type_id, size_id, print_config_id, updated_at
    )
    SELECT product.id, ppc.id, material.name, 'Short Sleeve', size.code, 'GROSIR',
           CASE material.name WHEN 'Dryfit Grade A' THEN 80000 ELSE 150000 END,
           material.id, sleeve.id, size.id, config.id, now()
    FROM products product
    JOIN product_print_configs ppc ON ppc.product_id = product.id AND ppc.code = 'FULL_PRINT'
      AND ppc.custom_method = 'Jersey'
    JOIN print_configs config ON config.id = ppc.print_config_id
    JOIN materials material ON material.name IN ('Dryfit Grade A', 'Embos Topo')
    JOIN sleeve_types sleeve ON sleeve.name = 'Short Sleeve'
    JOIN sizes size ON size.code IN ('S', 'M', 'L', 'XL', '2XL', '3XL')
    WHERE product.code = 'JERSEY'
      AND NOT EXISTS (
        SELECT 1 FROM product_price_rules existing
        WHERE existing.product_id = product.id AND existing.legacy_print_config_id = ppc.id
          AND existing.material_code = material.name AND existing.sleeve_type = 'Short Sleeve'
          AND existing.size_code = size.code AND existing.price_tier = 'GROSIR'
      )
    ON CONFLICT DO NOTHING;

    UPDATE product_price_rules rule
    SET selling_price = CASE material.name WHEN 'Dryfit Grade A' THEN 80000 ELSE 150000 END,
        material_id = material.id, sleeve_type_id = sleeve.id, size_id = size.id,
        print_config_id = config.id, updated_at = now()
    FROM products product
    JOIN product_print_configs ppc ON ppc.product_id = product.id
      AND ppc.code = 'FULL_PRINT' AND ppc.custom_method = 'Jersey'
    JOIN print_configs config ON config.id = ppc.print_config_id
    JOIN materials material ON material.name IN ('Dryfit Grade A', 'Embos Topo')
    JOIN sleeve_types sleeve ON sleeve.name = 'Short Sleeve'
    JOIN sizes size ON size.code IN ('S', 'M', 'L', 'XL', '2XL', '3XL')
    WHERE product.code = 'JERSEY' AND rule.product_id = product.id
      AND rule.legacy_print_config_id = ppc.id AND rule.material_code = material.name
      AND rule.sleeve_type = 'Short Sleeve' AND rule.size_code = size.code
      AND rule.price_tier = 'GROSIR';
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    DELETE FROM product_price_rules rule
    USING products product, materials material, sizes size, sleeve_types sleeve
    WHERE rule.product_id = product.id AND product.code = 'JERSEY'
      AND rule.material_id = material.id AND material.name IN ('Dryfit Grade A', 'Embos Topo')
      AND rule.size_id = size.id AND size.code IN ('S', 'M', 'L', 'XL', '2XL', '3XL')
      AND rule.sleeve_type_id = sleeve.id AND sleeve.name = 'Short Sleeve'
      AND rule.legacy_print_config_id = (SELECT ppc.id FROM product_print_configs ppc
        WHERE ppc.product_id = product.id AND ppc.code = 'FULL_PRINT' AND ppc.custom_method = 'Jersey')
      AND NOT EXISTS (SELECT 1 FROM order_items item WHERE item.product_id = rule.product_id
        AND item.material_id = rule.material_id AND item.size_id = rule.size_id
        AND item.sleeve_type_id = rule.sleeve_type_id AND item.print_config_id = rule.print_config_id);

    DELETE FROM product_available_sizes pas
    USING products product, materials material, sizes size, sleeve_types sleeve
    WHERE pas.product_id = product.id AND product.code = 'JERSEY'
      AND pas.material_id = material.id AND material.name IN ('Dryfit Grade A', 'Embos Topo')
      AND pas.size_id = size.id AND size.code IN ('S', 'M', 'L', 'XL', '2XL', '3XL')
      AND pas.sleeve_type_id = sleeve.id AND sleeve.name = 'Short Sleeve'
      AND NOT EXISTS (SELECT 1 FROM order_items item WHERE item.product_id = pas.product_id
        AND item.material_id = pas.material_id AND item.size_id = pas.size_id
        AND item.sleeve_type_id = pas.sleeve_type_id);

    DELETE FROM product_materials pm USING products product, materials material
    WHERE pm.product_id = product.id AND product.code = 'JERSEY'
      AND pm.material_id = material.id AND material.name IN ('Dryfit Grade A', 'Embos Topo')
      AND NOT EXISTS (SELECT 1 FROM order_items item WHERE item.product_id = pm.product_id
        AND item.material_id = pm.material_id);
    DELETE FROM product_colors pc USING products product, colors color
    WHERE pc.product_id = product.id AND product.code = 'JERSEY'
      AND pc.color_id = color.id AND color.name = 'Full Print'
      AND NOT EXISTS (SELECT 1 FROM order_items item WHERE item.product_id = pc.product_id
        AND item.color_id = pc.color_id);
    DELETE FROM product_allowed_colors pac USING products product, colors color
    WHERE pac.product_id = product.id AND product.code = 'JERSEY'
      AND pac.color_id = color.id AND color.name = 'Full Print';
    DELETE FROM colors color WHERE color.name = 'Full Print'
      AND NOT EXISTS (SELECT 1 FROM product_colors pc WHERE pc.color_id = color.id)
      AND NOT EXISTS (SELECT 1 FROM order_items item WHERE item.color_id = color.id);

    UPDATE product_price_rules rule
    SET sleeve_type = 'Raglan'
    FROM sleeve_types sleeve
    WHERE rule.sleeve_type_id = sleeve.id AND sleeve.name = 'Raglan Short Sleeve'
      AND NOT EXISTS (SELECT 1 FROM product_price_rules existing
        WHERE existing.product_id = rule.product_id AND existing.legacy_print_config_id IS NOT DISTINCT FROM rule.legacy_print_config_id
          AND existing.material_code = rule.material_code AND existing.sleeve_type = 'Raglan'
          AND existing.size_code = rule.size_code AND existing.price_tier = rule.price_tier);

    DELETE FROM product_print_configs ppc USING products product
    WHERE ppc.product_id = product.id AND product.code = 'TOPI'
      AND ppc.custom_method = 'Bordir Komputer' AND ppc.code IN ('2T', '3T')
      AND NOT EXISTS (SELECT 1 FROM product_price_rules rule WHERE rule.legacy_print_config_id = ppc.id)
      AND NOT EXISTS (SELECT 1 FROM order_items item WHERE item.product_id = ppc.product_id
        AND item.print_config_id = ppc.print_config_id);
    DELETE FROM print_configs config
    WHERE config.custom_method = 'Bordir Komputer' AND config.customization_code IN ('2T', '3T')
      AND config.print_details IN ('Bordir 2 Titik (Topi)', 'Bordir 3 Titik (Topi)')
      AND NOT EXISTS (SELECT 1 FROM product_print_configs ppc WHERE ppc.print_config_id = config.id)
      AND NOT EXISTS (SELECT 1 FROM order_items item WHERE item.print_config_id = config.id);

    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM product_print_configs WHERE code IN ('2T', '3T') AND custom_method = 'Bordir Komputer') THEN
        UPDATE product_print_configs ppc SET code = 'BORDIR_1T', name = 'BORDIR_1T — Bordir 1 Titik (Topi)',
          print_config_id = old_config.id, updated_at = now()
        FROM products product, print_configs old_config
        WHERE ppc.product_id = product.id AND product.code = 'TOPI' AND ppc.custom_method = 'Bordir Komputer'
          AND ppc.code = '1T' AND old_config.customization_code = 'BORDIR_1T'
          AND old_config.custom_method = 'Bordir Komputer' AND old_config.print_details = 'Bordir 1 Titik (Topi)';
        UPDATE product_price_rules rule SET print_config_id = ppc.print_config_id
        FROM product_print_configs ppc JOIN products product ON product.id = ppc.product_id
        WHERE rule.legacy_print_config_id = ppc.id AND product.code = 'TOPI'
          AND ppc.code = 'BORDIR_1T' AND ppc.custom_method = 'Bordir Komputer';
        UPDATE order_items item SET print_config_id = old_config.id
        FROM products product, print_configs current_config, print_configs old_config
        WHERE item.product_id = product.id AND product.code = 'TOPI' AND item.print_config_id = current_config.id
          AND current_config.customization_code = '1T' AND current_config.custom_method = 'Bordir Komputer'
          AND current_config.print_details = 'Bordir 1 Titik (Topi)'
          AND old_config.customization_code = 'BORDIR_1T' AND old_config.custom_method = 'Bordir Komputer'
          AND old_config.print_details = 'Bordir 1 Titik (Topi)';
        DROP INDEX IF EXISTS uq_product_print_configs_product_method_code;
        ALTER TABLE product_print_configs ADD CONSTRAINT uq_product_print_configs_product_code UNIQUE (product_id, code);
      END IF;
    END $$;

    DELETE FROM product_print_configs ppc USING products product
    WHERE ppc.product_id = product.id AND product.code = 'JERSEY'
      AND ppc.code = 'FULL_PRINT' AND ppc.custom_method = 'Jersey'
      AND NOT EXISTS (SELECT 1 FROM product_price_rules rule WHERE rule.legacy_print_config_id = ppc.id)
      AND NOT EXISTS (SELECT 1 FROM order_items item WHERE item.product_id = ppc.product_id
        AND item.print_config_id = ppc.print_config_id);
    DELETE FROM print_configs config WHERE config.customization_code = 'FULL_PRINT'
      AND config.custom_method = 'Jersey' AND config.print_details = 'Full print'
      AND NOT EXISTS (SELECT 1 FROM product_print_configs ppc WHERE ppc.print_config_id = config.id)
      AND NOT EXISTS (SELECT 1 FROM product_price_rules rule WHERE rule.print_config_id = config.id)
      AND NOT EXISTS (SELECT 1 FROM order_items item WHERE item.print_config_id = config.id);
    DELETE FROM materials material WHERE material.name IN ('Dryfit Grade A', 'Embos Topo')
      AND NOT EXISTS (SELECT 1 FROM product_materials pm WHERE pm.material_id = material.id)
      AND NOT EXISTS (SELECT 1 FROM product_price_rules rule WHERE rule.material_id = material.id)
      AND NOT EXISTS (SELECT 1 FROM order_items item WHERE item.material_id = material.id);
    UPDATE sleeve_types SET name = 'Raglan'
    WHERE name = 'Raglan Short Sleeve'
      AND NOT EXISTS (SELECT 1 FROM sleeve_types WHERE name = 'Raglan');

    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM product_print_configs WHERE custom_method = 'Jersey') THEN
        ALTER TABLE product_print_configs DROP CONSTRAINT IF EXISTS ck_product_print_configs_method;
        ALTER TABLE product_print_configs ADD CONSTRAINT ck_product_print_configs_method CHECK (custom_method IN (
          'Sablon DTF', 'Sablon UV', 'Sablon Polyflex Glow in The Dark',
          'Sablon Polyflex Bludru', 'Sablon Polyflex Metallic', 'Bordir Komputer', 'lainnya'
        ));
      END IF;
    END $$;
  `);
};
