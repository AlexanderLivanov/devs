// lib/db.ts
import mysql from "mysql2/promise"

const globalForPool = globalThis as unknown as {
  pool: mysql.Pool | undefined
}

export const pool =
  globalForPool.pool ??
  mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  })

if (process.env.NODE_ENV !== "production") {
  globalForPool.pool = pool
}
