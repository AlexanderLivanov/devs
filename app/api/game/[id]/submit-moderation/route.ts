import { NextResponse } from "next/server"
import { pool } from "@/lib/db"
import { getCurrentTelegramId, getCurrentUser } from "@/lib/auth"
import { userHasStudioAccess } from "@/lib/studios"
import { calculateGameQuality } from "@/lib/game-quality"

export const runtime = "nodejs"

function parseArray(value: any): any[] {
  if (Array.isArray(value)) return value
  if (!value) return []
  try {
    const parsed = JSON.parse(String(value))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  let connection: any

  try {
    const { id } = await ctx.params
    const gameId = Number(id)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json({ error: "Некорректный id" }, { status: 400 })
    }

    const user = await getCurrentUser()
    const telegramId = await getCurrentTelegramId()

    if (!user || !telegramId) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 })
    }

    const [accessRows] = await pool.query(
      "SELECT id, developer FROM games WHERE id = ? LIMIT 1",
      [gameId]
    )

    const accessGame = (accessRows as any[])[0]

    if (!accessGame) {
      return NextResponse.json({ error: "Игра не найдена" }, { status: 404 })
    }

    const studioId = Number(accessGame.developer)
    const hasAccess = await userHasStudioAccess(telegramId, studioId)

    if (!hasAccess) {
      return NextResponse.json({ error: "Нет прав" }, { status: 403 })
    }

    connection = await pool.getConnection()
    await connection.beginTransaction()

    const [rows] = await connection.query(
      "SELECT * FROM games WHERE id = ? FOR UPDATE",
      [gameId]
    )

    const game = (rows as any[])[0]

    if (!game) {
      await connection.rollback()
      return NextResponse.json({ error: "Игра не найдена" }, { status: 404 })
    }

    if (game.moderation_status === "pending") {
      await connection.rollback()
      return NextResponse.json(
        { error: "Игра уже находится на модерации" },
        { status: 409 }
      )
    }

    const quality = calculateGameQuality({
      name: game.name,
      genre: game.genre,
      platforms: game.platforms,
      short_description: game.short_description,
      description: game.description,
      age_rating: game.age_rating,
      languages: game.languages,
      screenshots: parseArray(game.screenshots),
      trailer_url: game.trailer_url,
      features: parseArray(game.features),
      requirements: parseArray(game.requirements),
      path_to_cover: game.path_to_cover,
      banner_url: game.banner_url,
      icon_url: game.icon_url,
    })

    if (!quality.canSubmit) {
      await connection.rollback()
      return NextResponse.json(
        {
          error: "Игра пока не готова к отправке на модерацию",
          GQI: quality.score,
          missing: quality.missing,
        },
        { status: 400 }
      )
    }

    await connection.query(
      `UPDATE games
       SET GQI = ?, moderation_status = 'pending',
           moderation_submitted_at = NOW(), updated_at = NOW()
       WHERE id = ?`,
      [quality.score, gameId]
    )

    if (String(game.GQI ?? "") !== String(quality.score)) {
      await connection.query(
        `INSERT INTO game_change_log
          (game_id, studio_id, user_id, field, action, old_value, new_value)
         VALUES (?, ?, ?, 'GQI', 'updated', ?, ?)`,
        [gameId, studioId, user.uid, game.GQI == null ? null : String(game.GQI), String(quality.score)]
      )
    }

    await connection.query(
      `INSERT INTO game_change_log
        (game_id, studio_id, user_id, field, action, old_value, new_value)
       VALUES (?, ?, ?, 'moderation_status', 'submitted', ?, 'pending')`,
      [gameId, studioId, user.uid, game.moderation_status ?? "draft"]
    )

    await connection.commit()

    try {
      const notifyUrl = process.env.DUSTORE_GAME_MODERATION_NOTIFY_URL
      const notifySecret = process.env.DUSTORE_GAME_NOTIFY_SECRET

      if (!notifyUrl || !notifySecret) {
        console.error("[game moderation notify] URL or secret is not configured")
      } else {
        const notifyResponse = await fetch(notifyUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${notifySecret}`,
          },
          body: JSON.stringify({ game_id: gameId }),
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        })

        if (!notifyResponse.ok) {
          console.error(
            "[game moderation notify] HTTP error:",
            notifyResponse.status
          )
        }
      }
    } catch (notifyError) {
      console.error("[game moderation notify]", notifyError)
    }

    return NextResponse.json({
      success: true,
      moderation_status: "pending",
      GQI: quality.score,
    })
  } catch (e: any) {
    if (connection) {
      try {
        await connection.rollback()
      } catch {}
    }

    console.error("[POST /api/game/[id]/submit-moderation]", e)

    return NextResponse.json(
      { error: e?.sqlMessage ?? e?.message ?? "Ошибка отправки на модерацию" },
      { status: 500 }
    )
  } finally {
    connection?.release()
  }
}
