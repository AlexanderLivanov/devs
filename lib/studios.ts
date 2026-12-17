import { pool } from "@/lib/db"

export type UserStudio = {
  id: number
  tiker: string
  name: string
  display_name: string | null
  avatar_link: string | null
  role: string
}

/**
 * Все студии, где текущий telegram_id состоит в staff.
 * `role` — из staff (Администратор, Разработчик и т.д.).
 */
export async function getUserStudios(
  telegramId: number
): Promise<UserStudio[]> {
  const [rows] = await pool.query(
    `SELECT s.id,
                s.tiker,
                s.name,
                s.display_name,
                s.avatar_link,
                st.role
         FROM studios s
         JOIN staff st ON st.org_id = s.id
         WHERE st.telegram_id = ?
         ORDER BY s.name`,
    [telegramId]
  )
  return rows as UserStudio[]
}


export async function userHasStudioAccess(
  telegramId: number,
  studioId: number
): Promise<boolean> {
  const [rows] = await pool.query(
    "SELECT 1 FROM staff WHERE telegram_id = ? AND org_id = ? LIMIT 1",
    [telegramId, studioId]
  )
  return Array.isArray(rows) && (rows as any[]).length > 0
}