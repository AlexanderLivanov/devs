import { NextResponse } from "next/server"
import { pool } from "@/lib/db"
import { getCurrentTelegramId, getCurrentUser } from "@/lib/auth"
import { userHasStudioAccess } from "@/lib/studios"
import { calculateGameQuality } from "@/lib/game-quality"

export const runtime = "nodejs"

const AGE_RATINGS = ["0+", "6+", "12+", "16+", "18+"]
const STATUSES = ["draft", "published", "closed"]

function normalizeLogValue(value: any, json = false): string | null {
  if (value === null || value === undefined) return null
  if (json) {
    try {
      const parsed = typeof value === "string" ? JSON.parse(value) : value
      return JSON.stringify(parsed)
    } catch {}
  }
  return String(value)
}

export async function PUT(
  req: Request,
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

    const [gRows] = await pool.query(
      "SELECT id, developer FROM games WHERE id = ? LIMIT 1",
      [gameId]
    )

    const gameRow = (gRows as any[])[0]

    if (!gameRow) {
      return NextResponse.json({ error: "Игра не найдена" }, { status: 404 })
    }

    const studioId = Number(gameRow.developer)
    const hasAccess = await userHasStudioAccess(telegramId, studioId)

    if (!hasAccess) {
      return NextResponse.json({ error: "Нет прав" }, { status: 403 })
    }

    const body = await req.json()

    const name = String(body.name ?? "").trim()
    const genre = String(body.genre ?? "").trim()
    const platforms = String(body.platforms ?? "").trim()
    const short_description = String(body.short_description ?? "").trim()
    const description = String(body.description ?? "").trim()
    const price = Number(body.price ?? 0)
    const age_rating = String(body.age_rating ?? "0+").trim()
    const release_date = body.release_date ? String(body.release_date) : null
    const languages = String(body.languages ?? "").trim()
    const game_website = String(body.game_website ?? "").trim() || null
    const path_to_cover = String(body.path_to_cover ?? "").trim() || null
    const banner_url = String(body.banner_url ?? "").trim() || null
    const icon_url = String(body.icon_url ?? "").trim() || null
    const trailer_url = String(body.trailer_url ?? "").trim() || null
    const screenshotList = Array.isArray(body.screenshots) ? body.screenshots : []

    if (screenshotList.length < 3 || screenshotList.length > 10) {
      return NextResponse.json(
        { error: "Для игры необходимо от 3 до 10 скриншотов" },
        { status: 400 }
      )
    }

    const featuresList = Array.isArray(body.features) ? body.features : []
    const requirementsList = Array.isArray(body.requirements) ? body.requirements : []
    const screenshots = JSON.stringify(screenshotList)
    const features = JSON.stringify(featuresList)
    const requirements = JSON.stringify(requirementsList)
    const status = STATUSES.includes(body.status) ? body.status : "draft"
    const hidden = body.hidden ? 1 : 0
    const in_subscription = body.in_subscription ? 1 : 0
    const announce_enabled = body.announce_enabled ? 1 : 0
    const announce_date = body.announce_date ? String(body.announce_date) : null
    const announce_tbd = body.announce_tbd ? 1 : 0

    if (name.length < 2) {
      return NextResponse.json({ error: "Название минимум 2 символа" }, { status: 400 })
    }
    if (!genre) {
      return NextResponse.json({ error: "Укажите жанры" }, { status: 400 })
    }
    if (!platforms) {
      return NextResponse.json({ error: "Укажите платформы" }, { status: 400 })
    }
    if (!AGE_RATINGS.includes(age_rating)) {
      return NextResponse.json({ error: "Некорректный возрастной рейтинг" }, { status: 400 })
    }
    if (Number.isNaN(price) || price < 0) {
      return NextResponse.json({ error: "Некорректная цена" }, { status: 400 })
    }

    const quality = calculateGameQuality({
      name,
      genre,
      platforms,
      short_description,
      description,
      age_rating,
      languages,
      screenshots: screenshotList,
      trailer_url,
      features: featuresList,
      requirements: requirementsList,
      path_to_cover,
      banner_url,
      icon_url,
    })

    const newValues: Record<string, any> = {
      name,
      genre,
      platforms,
      short_description,
      description,
      price,
      age_rating,
      release_date,
      languages,
      game_website,
      path_to_cover,
      banner_url,
      icon_url,
      trailer_url,
      screenshots,
      features,
      requirements,
      status,
      hidden,
      in_subscription,
      announce_enabled,
      announce_date,
      announce_tbd,
      GQI: quality.score,
    }

    const jsonFields = new Set(["screenshots", "features", "requirements"])

    connection = await pool.getConnection()
    await connection.beginTransaction()

    const [oldRows] = await connection.query(
      "SELECT * FROM games WHERE id = ? FOR UPDATE",
      [gameId]
    )

    const oldGame = (oldRows as any[])[0]

    if (!oldGame) {
      await connection.rollback()
      return NextResponse.json({ error: "Игра не найдена" }, { status: 404 })
    }

    const changedFields = Object.entries(newValues).filter(([field, newValue]) => {
      if (field === "GQI") return false
      const isJson = jsonFields.has(field)
      return normalizeLogValue(oldGame[field], isJson) !== normalizeLogValue(newValue, isJson)
    })

    if (changedFields.length > 0) {
      newValues.moderation_status = "draft"
      newValues.moderation_submitted_at = null
    }

    const moderationStatus = changedFields.length > 0
      ? "draft"
      : oldGame.moderation_status ?? "draft"

    const moderationSubmittedAt = changedFields.length > 0
      ? null
      : oldGame.moderation_submitted_at ?? null

    await connection.query(
      `UPDATE games SET
        name = ?, genre = ?, platforms = ?, short_description = ?, description = ?,
        price = ?, age_rating = ?, release_date = ?, languages = ?, game_website = ?,
        path_to_cover = ?, banner_url = ?, icon_url = ?, trailer_url = ?,
        screenshots = ?, features = ?, requirements = ?,
        status = ?, hidden = ?, in_subscription = ?,
        announce_enabled = ?, announce_date = ?, announce_tbd = ?,
        GQI = ?, moderation_status = ?, moderation_submitted_at = ?, updated_at = NOW()
       WHERE id = ?`,
      [
        name,
        genre,
        platforms,
        short_description,
        description,
        price,
        age_rating,
        release_date,
        languages,
        game_website,
        path_to_cover,
        banner_url,
        icon_url,
        trailer_url,
        screenshots,
        features,
        requirements,
        status,
        hidden,
        in_subscription,
        announce_enabled,
        announce_date,
        announce_tbd,
        quality.score,
        moderationStatus,
        moderationSubmittedAt,
        gameId,
      ]
    )

    for (const [field, newValue] of Object.entries(newValues)) {
      const isJson = jsonFields.has(field)
      const oldValue = normalizeLogValue(oldGame[field], isJson)
      const normalizedNewValue = normalizeLogValue(newValue, isJson)

      if (oldValue === normalizedNewValue) continue

      await connection.query(
        `INSERT INTO game_change_log
          (game_id, studio_id, user_id, field, action, old_value, new_value)
         VALUES (?, ?, ?, ?, 'updated', ?, ?)`,
        [
          gameId,
          studioId,
          user.uid,
          field,
          oldValue,
          normalizedNewValue,
        ]
      )
    }

    await connection.commit()

    const [rows] = await pool.query("SELECT * FROM games WHERE id = ?", [gameId])

    return NextResponse.json({
      game: (rows as any[])[0],
      GQI: quality.score,
      quality,
    })
  } catch (e: any) {
    if (connection) {
      try {
        await connection.rollback()
      } catch {}
    }

    console.error("[PUT /api/game/[id]]", e)

    return NextResponse.json(
      { error: e?.sqlMessage ?? e?.message ?? "Ошибка" },
      { status: 500 }
    )
  } finally {
    connection?.release()
  }
}

export async function DELETE(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params
    const gameId = Number(id)

    if (!Number.isInteger(gameId) || gameId <= 0) {
      return NextResponse.json(
        { error: "Некорректный id" },
        { status: 400 }
      )
    }

    const telegramId = await getCurrentTelegramId()

    if (!telegramId) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      )
    }

    const [rows] = await pool.query(
      "SELECT id, developer FROM games WHERE id = ? LIMIT 1",
      [gameId]
    )

    const game = (rows as any[])[0]

    if (!game) {
      return NextResponse.json(
        { error: "Игра не найдена" },
        { status: 404 }
      )
    }

    const hasAccess = await userHasStudioAccess(
      telegramId,
      Number(game.developer)
    )

    if (!hasAccess) {
      return NextResponse.json(
        { error: "Нет прав" },
        { status: 403 }
      )
    }

    const relatedTables = [
      "deplex_builds",
      "deplex_projects",
      "fx_game_mods",
      "fx_hunts",
      "fx_posts",
      "game_builds",
      "game_change_log",
      "game_files",
      "game_orders",
      "game_promotions",
      "game_reviews",
      "game_versions",
      "infra_payments",
      "ios_app_versions",
      "jam_plays",
      "jam_reports",
      "jam_votes",
      "library",
      "media_posts",
      "moderation_reviews",
      "mon_payments",
      "ratings",
      "reviews"
    ]

    const dependencies: string[] = []

    for (const table of relatedTables) {
      const [countRows] = await pool.query(
        `SELECT COUNT(*) AS total FROM \`${table}\` WHERE game_id = ?`,
        [gameId]
      )

      if (Number((countRows as any[])[0].total) > 0) {
        dependencies.push(table)
      }
    }

    if (dependencies.length > 0) {
      return NextResponse.json(
        {
          error: "Нельзя удалить игру: у неё есть связанные данные.",
          dependencies
        },
        { status: 409 }
      )
    }

    const [result] = await pool.query(
      "DELETE FROM games WHERE id = ? AND developer = ?",
      [gameId, game.developer]
    )

    if ((result as any).affectedRows !== 1) {
      return NextResponse.json(
        { error: "Не удалось удалить игру" },
        { status: 409 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (e: any) {
    console.error("[DELETE /api/game/[id]]", e)

    return NextResponse.json(
      { error: e?.sqlMessage ?? e?.message ?? "Ошибка удаления" },
      { status: 500 }
    )
  }
}
