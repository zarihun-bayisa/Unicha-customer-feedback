// lib/db.js - one shared PostgreSQL connection pool (like a WildFly datasource)
// Local:  DATABASE_URL=postgresql://root:...@localhost:5432/unicash_feedback
// Vercel: DATABASE_URL is set by the Neon integration (it already contains sslmode=require)
import { Pool } from 'pg';

const globalForPg = globalThis;

export const pool =
  globalForPg.__unicashFeedbackPool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: process.env.VERCEL ? 3 : 10,   // serverless: keep few connections per instance
    idleTimeoutMillis: 10000,
  });

globalForPg.__unicashFeedbackPool = pool;
