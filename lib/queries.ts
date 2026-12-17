// lib/queries.ts
import { pool } from "./db"

export type PaymentMonthRow = {
  month: string // "Jan", "Feb", ...
  succeeded: number
  pending: number
  canceled: number
}

export type PaymentsSummary = {
  data: PaymentMonthRow[]
  totalRevenue: number // сумма succeeded за всё время
  growthPercent: number // % изменения к прошлому году
}

export async function getPaymentsSummary(): Promise<PaymentsSummary> {
  // 1. Данные по месяцам за последние 12 месяцев
  const [rows] = await pool.query<any[]>(`
    SELECT
      DATE_FORMAT(created_at, '%b') AS month,
      MONTH(created_at)             AS month_num,
      SUM(CASE WHEN status = 'succeeded' THEN amount ELSE 0 END) AS succeeded,
      SUM(CASE WHEN status = 'pending'   THEN amount ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'canceled'  THEN amount ELSE 0 END) AS canceled
    FROM game_orders
    WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
    GROUP BY month, month_num
    ORDER BY month_num
  `)

  // 2. Общая выручка (только succeeded)
  const [totals] = await pool.query<any[]>(`
    SELECT COALESCE(SUM(amount), 0) AS total
    FROM game_orders
    WHERE status = 'succeeded'
  `)

  // 3. Рост к прошлому году
  const [growth] = await pool.query<any[]>(`
    SELECT
      COALESCE(SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
                        THEN amount END), 0) AS current_year,
      COALESCE(SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 24 MONTH)
                         AND created_at <  DATE_SUB(NOW(), INTERVAL 12 MONTH)
                        THEN amount END), 0) AS prev_year
    FROM game_orders
    WHERE status = 'succeeded'
  `)

  const currentYear = Number(growth[0]?.current_year ?? 0)
  const prevYear = Number(growth[0]?.prev_year ?? 0)
  const growthPercent =
    prevYear > 0 ? Math.round(((currentYear - prevYear) / prevYear) * 100) : 0

  return {
    data: rows.map((r) => ({
      month: r.month,
      succeeded: Number(r.succeeded),
      pending: Number(r.pending),
      canceled: Number(r.canceled),
    })),
    totalRevenue: Number(totals[0]?.total ?? 0),
    growthPercent,
  }
}
