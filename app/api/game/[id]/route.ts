import { NextResponse } from "next/server"
import { pool } from "@/lib/db"
import { getCurrentTelegramId } from "@/lib/auth"
import { userHasStudioAccess } from "@/lib/studios"

export const runtime = "nodejs"

const AGE_RATINGS = ["0+", "6+", "12+", "16+", "18+"]
const STATUSES = ["draft", "published", "closed"]

export async function PUT(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await ctx.params
    const gameId = Number(id)
    if (!gameId)
      return NextResponse.json({ error: "Некорректный id" }, { status: 400 })

    const telegramId = await getCurrentTelegramId()
    if (!telegramId)
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 })

    // проверяем игру и права
    const [gRows] = await pool.query(
      "SELECT id, developer FROM games WHERE id = ? LIMIT 1",
      [gameId]
    )
    const gameRow = (gRows as any[])[0]
    if (!gameRow)
      return NextResponse.json({ error: "Игра не найдена" }, { status: 404 })

    const hasAccess = await userHasStudioAccess(
      telegramId,
      Number(gameRow.developer)
    )
    if (!hasAccess)
      return NextResponse.json({ error: "Нет прав" }, { status: 403 })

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
    const screenshots = JSON.stringify(body.screenshots ?? [])
    const features = JSON.stringify(body.features ?? [])
    const requirements = JSON.stringify(body.requirements ?? [])
    const status = STATUSES.includes(body.status) ? body.status : "draft"
    const hidden = body.hidden ? 1 : 0
    const in_subscription = body.in_subscription ? 1 : 0
    const announce_enabled = body.announce_enabled ? 1 : 0
    const announce_date = body.announce_date ? String(body.announce_date) : null
    const announce_tbd = body.announce_tbd ? 1 : 0

    if (name.length < 2)
      return NextResponse.json(
        { error: "Название минимум 2 символа" },
        { status: 400 }
      )
    if (!genre)
      return NextResponse.json({ error: "Укажите жанры" }, { status: 400 })
    if (!platforms)
      return NextResponse.json({ error: "Укажите платформы" }, { status: 400 })
    if (!AGE_RATINGS.includes(age_rating))
      return NextResponse.json(
        { error: "Некорректный возрастной рейтинг" },
        { status: 400 }
      )
    if (Number.isNaN(price) || price < 0)
      return NextResponse.json({ error: "Некорректная цена" }, { status: 400 })

    await pool.query(
      `UPDATE games SET
                name = ?, genre = ?, platforms = ?, short_description = ?, description = ?,
                price = ?, age_rating = ?, release_date = ?, languages = ?, game_website = ?,
                path_to_cover = ?, banner_url = ?, icon_url = ?, trailer_url = ?,
                screenshots = ?, features = ?, requirements = ?,
                status = ?, hidden = ?, in_subscription = ?,
                announce_enabled = ?, announce_date = ?, announce_tbd = ?,
                updated_at = NOW()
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
        gameId,
      ]
    )

    const [rows] = await pool.query("SELECT * FROM games WHERE id = ?", [
      gameId,
    ])
    return NextResponse.json({ game: (rows as any[])[0] })
  } catch (e: any) {
    console.error("[PUT /api/game/[id]]", e)
    return NextResponse.json(
      { error: e?.sqlMessage ?? e?.message ?? "Ошибка" },
      { status: 500 }
    )
  }
}
