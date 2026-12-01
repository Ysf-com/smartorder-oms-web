/**
 * Fix product_print_configs method check constraint to allow case-insensitive
 * 'sablon' and 'bordir', and ensure sleeve_type constraints match normalized values.
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
    pgm.dropConstraint('product_print_configs', 'ck_product_print_configs_method', {
        ifExists: true,
    });
    pgm.addConstraint('product_print_configs', 'ck_product_print_configs_method', {
        check: `LOWER(custom_method) IN ('sablon', 'bordir')`,
    });

    pgm.dropConstraint('product_price_rules', 'ck_product_price_rules_sleeve', {
        ifExists: true,
    });
    pgm.addConstraint('product_price_rules', 'ck_product_price_rules_sleeve', {
        check: `sleeve_type IN ('SHORT', 'LONG', 'NA')`,
    });

    pgm.dropConstraint('order_items', 'ck_order_items_sleeve', {
        ifExists: true,
    });
    pgm.addConstraint('order_items', 'ck_order_items_sleeve', {
        check: `sleeve_type IN ('SHORT', 'LONG', 'NA')`,
    });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.dropConstraint('order_items', 'ck_order_items_sleeve', {
        ifExists: true,
    });
    pgm.addConstraint('order_items', 'ck_order_items_sleeve', {
        check: `sleeve_type IN ('SHORT', 'LONG', 'NA')`,
    });

    pgm.dropConstraint('product_price_rules', 'ck_product_price_rules_sleeve', {
        ifExists: true,
    });
    pgm.addConstraint('product_price_rules', 'ck_product_price_rules_sleeve', {
        check: `sleeve_type IN ('SHORT', 'LONG', 'NA')`,
    });

    pgm.dropConstraint('product_print_configs', 'ck_product_print_configs_method', {
        ifExists: true,
    });
    pgm.addConstraint('product_print_configs', 'ck_product_print_configs_method', {
        check: `custom_method IN ('SABLON', 'BORDIR')`,
    });
};