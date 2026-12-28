
import { pool } from "@/lib/db"

export type UserStudio = {
  id: number
  tiker: string
  name: string
  display_name: string | null
  avatar_link: string | null
  role: string
}

export async function getUserStudios(
  telegramId: number
): Promise<UserStudio[]> {
  const [rows] = await pool.query(
    `SELECT DISTINCT
        s.id,
        s.tiker,
        s.name,
        s.display_name,
        s.avatar_link,
        COALESCE(st.role, 'Владелец') AS role
     FROM studios s
     LEFT JOIN staff st
       ON st.org_id = s.id
       AND st.telegram_id = ?
     WHERE s.owner_id = (
       SELECT u.id
       FROM users u
       WHERE u.telegram_id = ?
       LIMIT 1
     )
     OR st.id IS NOT NULL
     ORDER BY s.name`,
    [telegramId, telegramId]
  )

  return rows as UserStudio[]
}

export async function userHasStudioAccess(
  telegramId: number,
  studioId: number
): Promise<boolean> {
  const [rows] = await pool.query(
    `SELECT 1
     FROM studios s
     WHERE s.id = ?
       AND (
         s.owner_id = (
           SELECT u.id
           FROM users u
           WHERE u.telegram_id = ?
           LIMIT 1
         )
         OR EXISTS (
           SELECT 1
           FROM staff st
           WHERE st.org_id = s.id
             AND st.telegram_id = ?
         )
       )
     LIMIT 1`,
    [studioId, telegramId, telegramId]
  )

  return (rows as any[]).length > 0
}
