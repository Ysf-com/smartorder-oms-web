/**
 * Persist production duration prediction results returned by the OMS AI engine.
 *
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const up = (pgm) => {
  pgm.addColumns('orders', {
    ai_estimated_completion_date: { type: 'date' },
    ai_model_version: { type: 'varchar(100)' },
    ai_prediction_total_quantity: { type: 'integer' },
    ai_prediction_status: { type: 'varchar(20)', notNull: true, default: 'PENDING' },
    ai_prediction_message: { type: 'text' },
  });
  pgm.addConstraint('orders', 'ck_orders_ai_prediction_status', {
    check: `ai_prediction_status IN ('PENDING', 'COMPLETED', 'UNSUPPORTED', 'FAILED')`,
  });
  pgm.sql(`UPDATE orders SET ai_prediction_status = 'COMPLETED' WHERE ai_predicted_days IS NOT NULL`);
};

/** @param pgm {import('node-pg-migrate').MigrationBuilder} */
export const down = (pgm) => {
  pgm.dropConstraint('orders', 'ck_orders_ai_prediction_status');
  pgm.dropColumns('orders', [
    'ai_estimated_completion_date',
    'ai_model_version',
    'ai_prediction_total_quantity',
    'ai_prediction_status',
    'ai_prediction_message',
  ]);
};
