import { cookies } from "next/headers"

/**
 * Возвращает telegram_id текущего юзера.
 * Пока — из cookie или хардкод. Позже заменим на сессию/next-auth.
 */
export async function getCurrentTelegramId(): Promise<number | null> {
  const c = await cookies()

  const fromCookie = c.get("dustore_telegram_id")?.value
  if (fromCookie) {
    const n = Number(fromCookie)
    if (Number.isFinite(n)) return n
  }

  // TODO: убрать, когда появится логин
  return 7107471254
}
