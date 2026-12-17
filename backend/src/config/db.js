const { Pool } = require('pg');

//10 connections by default 
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // hosted Postgres requires SSL
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 15000,
});

pool.on('error', (err) => {
  console.error('[pg-pool] Idle client error (connection will be recycled):', err.code || err.message);
});

module.exports = pool;
