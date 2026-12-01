const { Client } = require('pg');
require('dotenv').config();

async function ensureDatabaseExists() {
  const targetDb = process.env.DB_NAME || 'smartorder_oms';
  const adminConnectionString =
    process.env.MAINTENANCE_DATABASE_URL ||
    'postgresql://postgres:your_password@localhost:5432/postgres';

  const client = new Client({ connectionString: adminConnectionString });

  try {
    await client.connect();
    const existsResult = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [targetDb]
    );

    if (existsResult.rowCount === 0) {
      const safeDbName = `"${targetDb.replace(/"/g, '""')}"`;
      await client.query(`CREATE DATABASE ${safeDbName}`);
      console.log(`Created database "${targetDb}".`);
    } else {
      console.log(`Database "${targetDb}" already exists.`);
    }
  } finally {
    await client.end();
  }
}

ensureDatabaseExists().catch((err) => {
  console.error('Failed to ensure database exists:', err);
  process.exitCode = 1;
});