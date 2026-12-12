/**
 * Rename the Jersey full-print customization code from FULL_PRINT to FP across
 * master print_configs, product_print_configs, and recorded order_items.
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.sql(`
    -- 1. Rename master print_configs row when FP does not already exist
    UPDATE print_configs pc
    SET customization_code = 'FP'
    WHERE pc.customization_code = 'FULL_PRINT'
      AND pc.custom_method = 'Jersey'
      AND NOT EXISTS (
        SELECT 1 FROM print_configs existing
        WHERE existing.customization_code = 'FP'
          AND existing.custom_method = pc.custom_method
          AND existing.print_details = pc.print_details
      );

    -- 2. Merge any leftover FULL_PRINT master rows if an FP row already existed
    UPDATE order_items oi
    SET print_config_id = fp.id
    FROM print_configs old_pc, print_configs fp
    WHERE oi.print_config_id = old_pc.id
      AND old_pc.customization_code = 'FULL_PRINT'
      AND old_pc.custom_method = 'Jersey'
      AND fp.customization_code = 'FP'
      AND fp.custom_method = old_pc.custom_method
      AND fp.print_details = old_pc.print_details;

    UPDATE product_price_rules ppr
    SET print_config_id = fp.id, updated_at = now()
    FROM print_configs old_pc, print_configs fp
    WHERE ppr.print_config_id = old_pc.id
      AND old_pc.customization_code = 'FULL_PRINT'
      AND old_pc.custom_method = 'Jersey'
      AND fp.customization_code = 'FP'
      AND fp.custom_method = old_pc.custom_method
      AND fp.print_details = old_pc.print_details;

    UPDATE product_print_configs ppc
    SET print_config_id = fp.id, updated_at = now()
    FROM print_configs old_pc, print_configs fp
    WHERE ppc.print_config_id = old_pc.id
      AND old_pc.customization_code = 'FULL_PRINT'
      AND old_pc.custom_method = 'Jersey'
      AND fp.customization_code = 'FP'
      AND fp.custom_method = old_pc.custom_method
      AND fp.print_details = old_pc.print_details
      AND NOT EXISTS (
        SELECT 1 FROM product_print_configs existing
        WHERE existing.product_id = ppc.product_id
          AND existing.print_config_id = fp.id
      );

    -- 3. Rename product_print_configs code & display name from FULL_PRINT to FP
    UPDATE product_print_configs ppc
    SET code = 'FP',
        name = 'FP — ' || COALESCE(ppc.print_details, 'Full print'),
        updated_at = now()
    WHERE ppc.code = 'FULL_PRINT'
      AND ppc.custom_method = 'Jersey'
      AND NOT EXISTS (
        SELECT 1 FROM product_print_configs existing
        WHERE existing.product_id = ppc.product_id
          AND existing.custom_method = ppc.custom_method
          AND existing.code = 'FP'
      );

    -- 4. Re-point legacy_print_config_id and delete duplicate FULL_PRINT rows if any remain
    UPDATE product_price_rules ppr
    SET legacy_print_config_id = fp_ppc.id, updated_at = now()
    FROM product_print_configs old_ppc, product_print_configs fp_ppc
    WHERE ppr.legacy_print_config_id = old_ppc.id
      AND old_ppc.code = 'FULL_PRINT'
      AND old_ppc.custom_method = 'Jersey'
      AND fp_ppc.product_id = old_ppc.product_id
      AND fp_ppc.custom_method = old_ppc.custom_method
      AND fp_ppc.code = 'FP';

    DELETE FROM product_print_configs old_ppc
    USING product_print_configs fp_ppc
    WHERE old_ppc.code = 'FULL_PRINT'
      AND old_ppc.custom_method = 'Jersey'
      AND fp_ppc.product_id = old_ppc.product_id
      AND fp_ppc.custom_method = old_ppc.custom_method
      AND fp_ppc.code = 'FP';

    DELETE FROM print_configs old_pc
    WHERE old_pc.customization_code = 'FULL_PRINT'
      AND old_pc.custom_method = 'Jersey'
      AND NOT EXISTS (
        SELECT 1 FROM product_print_configs ppc WHERE ppc.print_config_id = old_pc.id
      )
      AND NOT EXISTS (
        SELECT 1 FROM product_price_rules ppr WHERE ppr.print_config_id = old_pc.id
      )
      AND NOT EXISTS (
        SELECT 1 FROM order_items oi WHERE oi.print_config_id = old_pc.id
      );

    -- 5. Align print_position snapshot on existing Jersey order items
    UPDATE order_items oi
    SET print_position = 'FP'
    FROM products p
    WHERE oi.product_id = p.id
      AND p.code = 'JERSEY'
      AND oi.print_position = 'FULL_PRINT';
  `);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.sql(`
    UPDATE print_configs pc
    SET customization_code = 'FULL_PRINT'
    WHERE pc.customization_code = 'FP'
      AND pc.custom_method = 'Jersey'
      AND NOT EXISTS (
        SELECT 1 FROM print_configs existing
        WHERE existing.customization_code = 'FULL_PRINT'
          AND existing.custom_method = pc.custom_method
          AND existing.print_details = pc.print_details
      );

    UPDATE product_print_configs ppc
    SET code = 'FULL_PRINT',
        name = 'FULL_PRINT — ' || COALESCE(ppc.print_details, 'Full print'),
        updated_at = now()
    WHERE ppc.code = 'FP'
      AND ppc.custom_method = 'Jersey'
      AND NOT EXISTS (
        SELECT 1 FROM product_print_configs existing
        WHERE existing.product_id = ppc.product_id
          AND existing.custom_method = ppc.custom_method
          AND existing.code = 'FULL_PRINT'
      );

    UPDATE order_items oi
    SET print_position = 'FULL_PRINT'
    FROM products p
    WHERE oi.product_id = p.id
      AND p.code = 'JERSEY'
      AND oi.print_position = 'FP';
  `);
};
