import { NextResponse } from "next/server"
import { pool } from "@/lib/db"
import { getCurrentTelegramId } from "@/lib/auth"
import { userHasStudioAccess } from "@/lib/studios"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import crypto from "crypto"

export const runtime = "nodejs"

const ALLOWED_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif"])
const MAX_COVER_BYTES = 5 * 1024 * 1024
const AGE_RATINGS = ["0+", "6+", "12+", "16+", "18+"]

export async function POST(req: Request) {
  try {
    const form = await req.formData()

    const studioId = Number(form.get("studio_id") ?? 0)
    const name = String(form.get("name") ?? "").trim()
    const genre = String(form.get("genre") ?? "").trim()
    const platforms = String(form.get("platforms") ?? "").trim()
    const short_description = String(form.get("short_description") ?? "").trim()
    const description = String(form.get("description") ?? "").trim()
    const price = Number(form.get("price") ?? 0)
    const age_rating = String(form.get("age_rating") ?? "0+").trim()
    const cover = form.get("cover")

    if (!studioId)
      return NextResponse.json({ error: "Не указана студия" }, { status: 400 })
    if (name.length < 2 || name.length > 100)
      return NextResponse.json(
        { error: "Название должно быть от 2 до 100 символов" },
        { status: 400 }
      )
    if (!genre)
      return NextResponse.json(
        { error: "Укажите хотя бы один жанр" },
        { status: 400 }
      )
    if (!platforms)
      return NextResponse.json(
        { error: "Выберите хотя бы одну платформу" },
        { status: 400 }
      )
    if (short_description.length < 10)
      return NextResponse.json(
        { error: "Краткое описание минимум 10 символов" },
        { status: 400 }
      )
    if (description.length < 20)
      return NextResponse.json(
        { error: "Описание минимум 20 символов" },
        { status: 400 }
      )
    if (Number.isNaN(price) || price < 0)
      return NextResponse.json({ error: "Некорректная цена" }, { status: 400 })
    if (!AGE_RATINGS.includes(age_rating))
      return NextResponse.json(
        { error: "Некорректный возрастной рейтинг" },
        { status: 400 }
      )

    const telegramId = await getCurrentTelegramId()
    if (!telegramId)
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 })
    const hasAccess = await userHasStudioAccess(telegramId, studioId)
    if (!hasAccess)
      return NextResponse.json(
        { error: "Нет прав на эту студию" },
        { status: 403 }
      )

    let coverUrl: string | null = null
    if (cover instanceof File && cover.size > 0) {
      if (cover.size > MAX_COVER_BYTES)
        return NextResponse.json(
          { error: "Обложка больше 5 MB" },
          { status: 400 }
        )
      const ext = cover.name.split(".").pop()?.toLowerCase() ?? ""
      if (!ALLOWED_EXT.has(ext))
        return NextResponse.json(
          { error: "Поддерживаются только jpg, png, webp, gif" },
          { status: 400 }
        )
      const buf = Buffer.from(await cover.arrayBuffer())
      const fname = `${crypto.randomUUID()}.${ext}`
      const dir = path.join(process.cwd(), "public", "uploads", "games")
      await mkdir(dir, { recursive: true })
      await writeFile(path.join(dir, fname), buf)
      coverUrl = `/uploads/games/${fname}`
    }

    const [result] = await pool.query(
      `INSERT INTO games
                (name, genre, platforms, short_description, description, price, age_rating,
                 developer, publisher, path_to_cover, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', NOW(), NOW())`,
      [
        name,
        genre,
        platforms,
        short_description,
        description,
        price,
        age_rating,
        studioId,
        studioId,
        coverUrl,
      ]
    )

    const insertId = (result as any).insertId as number
    const [rows] = await pool.query(
      "SELECT id, name, status, created_at FROM games WHERE id = ?",
      [insertId]
    )
    return NextResponse.json({ game: (rows as any[])[0] })
  } catch (e: any) {
    console.error("[POST /api/game]", e)
    return NextResponse.json(
      { error: e?.sqlMessage ?? e?.message ?? "Ошибка сервера", code: e?.code },
      { status: 500 }
    )
  }
}
