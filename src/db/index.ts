import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';

if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured');
}

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

pool.on('error', (error) => {
    console.error('Database pool error:', error.message);
});

export const db = drizzle(pool, { schema });

export type Database = typeof db;

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export type DatabaseExecutor = Database | Transaction;