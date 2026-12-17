import { NextResponse } from "next/server"
import { pool } from "@/lib/db"
import { writeFile, mkdir } from "fs/promises"
import path from "path"
import crypto from "crypto"

export const runtime = "nodejs"

const ALLOWED_EXT = new Set(["jpg", "jpeg", "png", "webp", "gif"])
const MAX_LOGO_BYTES = 5 * 1024 * 1024 // 5 MB

export async function POST(req: Request) {
  try {
    const form = await req.formData()

    const displayName = String(form.get("display_name") ?? "").trim()
    const subdomain = String(form.get("subdomain") ?? "")
      .trim()
      .toLowerCase()
    const description = String(form.get("description") ?? "").trim()
    const logo = form.get("logo")

    // --- Валидация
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
    if (description.length < 10) {
      return NextResponse.json(
        { error: "Описание должно быть минимум 10 символов" },
        { status: 400 }
      )
    }

    // --- Уникальность subdomain
    const [existing] = await pool.query(
      "SELECT id FROM studios WHERE subdomain = ? LIMIT 1",
      [subdomain]
    )
    if ((existing as any[]).length > 0) {
      return NextResponse.json(
        { error: "Этот subdomain уже занят" },
        { status: 409 }
      )
    }

    // --- Логотип
    let avatarLink: string | null = null
    if (logo instanceof File && logo.size > 0) {
      if (logo.size > MAX_LOGO_BYTES) {
        return NextResponse.json(
          { error: "Логотип больше 5 MB" },
          { status: 400 }
        )
      }
      const ext = logo.name.split(".").pop()?.toLowerCase() ?? ""
      if (!ALLOWED_EXT.has(ext)) {
        return NextResponse.json(
          { error: "Поддерживаются только jpg, png, webp, gif" },
          { status: 400 }
        )
      }
      const buf = Buffer.from(await logo.arrayBuffer())
      const fname = `${crypto.randomUUID()}.${ext}`
      const dir = path.join(process.cwd(), "public", "uploads", "studios")
      await mkdir(dir, { recursive: true })
      await writeFile(path.join(dir, fname), buf)
      avatarLink = `/uploads/studios/${fname}`
    }

    // --- Служебные поля
    // name (внутреннее) — из displayName, латиница+цифры (как "CrazyProjectsLab" в сэмпле)
    const internalName =
      displayName.replace(/[^a-zA-Zа-яА-Я0-9]+/g, "").slice(0, 50) ||
      `studio${Date.now()}`

    // tiker — первые заглавные буквы (CPL из CrazyProjectsLab), макс 4
    const tiker =
      (displayName.match(/[A-ZА-Я]/g) ?? []).slice(0, 4).join("") ||
      displayName.slice(0, 3).toUpperCase()

    // --- INSERT
    // Если в таблице нет AUTO_INCREMENT на id — раскомментируй блок ниже
    // и убери id из VALUES.
    //
    // const [maxRow] = await pool.query("SELECT COALESCE(MAX(id),0)+1 AS next_id FROM studios");
    // const nextId = (maxRow as any[])[0].next_id;

    const [result] = await pool.query(
      `INSERT INTO studios
                (status, name, display_name, tiker, owner_id, description,
                 avatar_link, subdomain, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        "active", // status
        internalName, // name
        displayName, // display_name
        tiker, // tiker
        1, // owner_id (заглушка)
        description, // description
        avatarLink, // avatar_link
        subdomain, // subdomain
      ]
    )

    const insertId = (result as any).insertId as number

    const [rows] = await pool.query(
      "SELECT id, name, display_name, tiker, subdomain, avatar_link, created_at FROM studios WHERE id = ?",
      [insertId]
    )

    return NextResponse.json({ studio: (rows as any[])[0] })
  } catch (e: any) {
    console.error("[POST /api/studio]", e)
    return NextResponse.json(
      { error: e?.sqlMessage ?? e?.message ?? "Ошибка сервера", code: e?.code },
      { status: 500 }
    )
  }
}
