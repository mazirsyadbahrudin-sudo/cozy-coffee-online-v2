'use strict';
const fs = require('fs');
const path = require('path');
const { pool } = require('./db');

async function migrate() {
  const sqlPath = path.join(__dirname, '..', 'sql', 'schema.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  await pool.query(sql);
  console.log('[MIGRATE] Skema PostgreSQL Cozy Coffee berhasil diterapkan.');
}

if (require.main === module) {
  migrate()
    .then(() => pool.end())
    .catch((err) => {
      console.error('[MIGRATE] Gagal:', err);
      process.exit(1);
    });
}

module.exports = { migrate };
