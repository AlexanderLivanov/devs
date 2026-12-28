import { NextResponse } from "next/server"
import { pool } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import crypto from "crypto"
import { uploadImageToS3, getS3Bucket } from "@/lib/s3"

export const runtime = "nodejs"

const MAX_LOGO_BYTES = 5 * 1024 * 1024

const transliteration: Record<string, string> = {
  а: "A", б: "B", в: "V", г: "G", д: "D",
  е: "E", ё: "E", ж: "ZH", з: "Z", и: "I",
  й: "Y", к: "K", л: "L", м: "M", н: "N",
  о: "O", п: "P", р: "R", с: "S", т: "T",
  у: "U", ф: "F", х: "KH", ц: "TS", ч: "CH",
  ш: "SH", щ: "SHCH", ъ: "", ы: "Y", ь: "",
  э: "E", ю: "YU", я: "YA",
}

function createTickerBase(name: string): string {
  const converted = Array.from(name.toLowerCase())
    .map((char) => transliteration[char] ?? char.toUpperCase())
    .join("")
    .replace(/[^A-Z0-9]/g, "")

  return (converted || "STD").slice(0, 6).padEnd(3, "X")
}

async function createUniqueTicker(
  connection: Awaited<ReturnType<typeof pool.getConnection>>,
  name: string
): Promise<string> {
  const base = createTickerBase(name)

  for (let attempt = 0; attempt < 30; attempt++) {
    const suffix = crypto.randomBytes(4)
      .readUInt32BE(0)
      .toString(36)
      .toUpperCase()
      .padStart(2, "0")
      .slice(0, 2)

    const candidate = attempt === 0
      ? base
      : `${base.slice(0, 4)}${suffix}`

    const [rows] = await connection.query(
      "SELECT id FROM studios WHERE tiker = ? LIMIT 1",
      [candidate]
    )

    if ((rows as any[]).length === 0) {
      return candidate
    }
  }

  throw new Error("Не удалось подобрать свободный тикер")
}

export async function POST(req: Request) {
  let connection: Awaited<ReturnType<typeof pool.getConnection>> | null = null

  try {
    const user = await getCurrentUser()

    if (!user || !user.telegramId || user.telegramId <= 0) {
      return NextResponse.json(
        { error: "Необходима авторизация через DUSTORE ID" },
        { status: 401 }
      )
    }

    const form = await req.formData()

    const displayName = String(form.get("display_name") ?? "").trim()
    const subdomain = String(form.get("subdomain") ?? "").trim().toLowerCase()
    const description = String(form.get("description") ?? "").trim()
    const logo = form.get("logo")

    if (displayName.length < 2 || displayName.length > 50) {
      return NextResponse.json(
        { error: "Имя должно быть от 2 до 50 символов" },
        { status: 400 }
      )
    }

    if (!/^[a-z0-9-]{3,30}$/.test(subdomain)) {
      return NextResponse.json(
        { error: "Subdomain: 3–30 символов, только a-z, 0-9, -" },
        { status: 400 }
      )
    }

    if (description.length < 10 || description.length > 300) {
      return NextResponse.json(
        { error: "Описание должно содержать от 10 до 300 символов" },
        { status: 400 }
      )
    }

    let avatarLink: string | null = null

    if (logo instanceof File && logo.size > 0) {
      if (logo.size > MAX_LOGO_BYTES) {
        return NextResponse.json(
          { error: "Логотип больше 5 MB" },
          { status: 400 }
        )
      }

      avatarLink = await uploadImageToS3(
        logo,
        getS3Bucket("usercontent"),
        `studios/${user.telegramId}/logos`
      )
    }

    const internalName =
      displayName.replace(/[^a-zA-Zа-яА-ЯёЁ0-9]+/g, "").slice(0, 50) ||
      `studio${Date.now()}`

    connection = await pool.getConnection()
    await connection.beginTransaction()

    const [existingSubdomains] = await connection.query(
      "SELECT id FROM studios WHERE subdomain = ? LIMIT 1",
      [subdomain]
    )

    if ((existingSubdomains as any[]).length > 0) {
      await connection.rollback()

      return NextResponse.json(
        { error: "Этот subdomain уже занят" },
        { status: 409 }
      )
    }

    const tiker = await createUniqueTicker(connection, displayName)

    const [result] = await connection.query(
      `INSERT INTO studios
        (status, ban_reason, name, display_name, tiker, owner_id, description,
         avatar_link, subdomain, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        "pending",
        "",
        internalName,
        displayName,
        tiker,
        user.uid,
        description,
        avatarLink,
        subdomain,
      ]
    )

    const studioId = Number((result as any).insertId)

    if (!Number.isSafeInteger(studioId) || studioId <= 0) {
      throw new Error("Не удалось получить ID созданной студии")
    }

    await connection.query(
      `INSERT INTO staff (telegram_id, uid, org_id, created, role)
       VALUES (?, ?, ?, NOW(), ?)`,
      [user.telegramId, user.uid, studioId, "Владелец"]
    )

    const [rows] = await connection.query(
      `SELECT id, name, display_name, tiker, subdomain,
              avatar_link, created_at, status
       FROM studios
       WHERE id = ?
       LIMIT 1`,
      [studioId]
    )

    await connection.commit()

    return NextResponse.json({
      studio: (rows as any[])[0],
    })
  } catch (error: any) {
    if (connection) {
      try {
        await connection.rollback()
      } catch {
      }
    }

    console.error("[POST /api/studio]", error)

    return NextResponse.json(
      {
        error: error?.sqlMessage ?? error?.message ?? "Ошибка сервера",
        code: error?.code,
      },
      { status: 500 }
    )
  } finally {
    connection?.release()
  }
}
