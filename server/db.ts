import dotenv from "dotenv";
// Load environment variables before anything else
dotenv.config();

import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Check if running on Replit (uses Neon serverless) or locally (uses standard pg)
const isReplit = !!process.env.REPL_ID;

let db: any;
let pool: any;

async function initializeDatabase() {
  if (isReplit) {
    // Use Neon serverless for Replit environment
    const { Pool, neonConfig } = await import('@neondatabase/serverless');
    const { drizzle } = await import('drizzle-orm/neon-serverless');
    const ws = (await import('ws')).default;
    
    neonConfig.webSocketConstructor = ws;
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
    db = drizzle({ client: pool, schema });
  } else {
    // Use standard pg for local development
    const pg = await import('pg');
    const { drizzle } = await import('drizzle-orm/node-postgres');
    
    pool = new pg.default.Pool({ connectionString: process.env.DATABASE_URL });
    db = drizzle({ client: pool, schema });
  }
}

// Initialize the database connection
const dbReady = initializeDatabase();

export { pool, db, dbReady };