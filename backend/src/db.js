const { Pool } = require('pg');

//10 connections by default 
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }, // hosted Postgres requires SSL
});

module.exports = pool;
