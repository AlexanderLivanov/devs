import { NextResponse } from "next/server"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import crypto from "crypto"
import { getCurrentTelegramId } from "@/lib/auth"

export const runtime = "nodejs"

const ALLOWED_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif"])
const MAX_BYTES = 8 * 1024 * 1024

export async function POST(req: Request) {
  const telegramId = await getCurrentTelegramId()
  if (!telegramId)
    return NextResponse.json({ error: "Не авторизован" }, { status: 401 })

  const form = await req.formData()
  const file = form.get("file")
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Нет файла" }, { status: 400 })
  }
  if (file.size > MAX_BYTES)
    return NextResponse.json({ error: "Файл больше 8 MB" }, { status: 400 })

  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  if (!ALLOWED_EXT.has(ext))
    return NextResponse.json(
      { error: "Только jpg/png/webp/gif" },
      { status: 400 }
    )

  const buf = Buffer.from(await file.arrayBuffer())
  const fname = `${crypto.randomUUID()}.${ext}`
  const dir = path.join(process.cwd(), "public", "uploads", "games")
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, fname), buf)

  return NextResponse.json({ url: `/uploads/games/${fname}` })
}
