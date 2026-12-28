import { NextResponse } from "next/server"
import { pool } from "@/lib/db"
import { getCurrentTelegramId } from "@/lib/auth"
import { userHasStudioAccess } from "@/lib/studios"
import { uploadImageToS3, getS3Bucket } from "@/lib/s3"

export const runtime = "nodejs"

const MAX_BYTES = 8 * 1024 * 1024

const TARGETS = {
  path_to_cover: "covers",
  banner_url: "banners",
  icon_url: "icons",
  screenshot: "screenshots",
} as const

export async function POST(req: Request) {
  try {
    const telegramId = await getCurrentTelegramId()

    if (!telegramId) {
      return NextResponse.json(
        { error: "Не авторизован" },
        { status: 401 }
      )
    }

    const form = await req.formData()
    const file = form.get("file")
    const gameId = Number(form.get("game_id") ?? 0)
    const target = String(form.get("target") ?? "")

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Нет файла" },
        { status: 400 }
      )
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Файл больше 8 MB" },
        { status: 400 }
      )
    }

    if (!Object.hasOwn(TARGETS, target)) {
      return NextResponse.json(
        { error: "Неизвестный тип изображения" },
        { status: 400 }
      )
    }

    if (!Number.isSafeInteger(gameId) || gameId <= 0) {
      return NextResponse.json(
        { error: "Не указана игра" },
        { status: 400 }
      )
    }

    const [rows] = await pool.query(
      "SELECT developer FROM games WHERE id = ? LIMIT 1",
      [gameId]
    )

    const game = (rows as any[])[0]

    if (!game) {
      return NextResponse.json(
        { error: "Игра не найдена" },
        { status: 404 }
      )
    }

    const studioId = Number(game.developer)
    const hasAccess = await userHasStudioAccess(telegramId, studioId)

    if (!hasAccess) {
      return NextResponse.json(
        { error: "Нет прав на эту игру" },
        { status: 403 }
      )
    }

    const url = await uploadImageToS3(
      file,
      getS3Bucket("games"),
      `games/${gameId}/${TARGETS[target as keyof typeof TARGETS]}`
    )

    return NextResponse.json({ url })
  } catch (error: any) {
    console.error("[POST /api/upload]", error)

    return NextResponse.json(
      { error: error?.message ?? "Ошибка загрузки" },
      { status: 500 }
    )
  }
}
