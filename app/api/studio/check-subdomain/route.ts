import { NextResponse } from "next/server"
import { pool } from "@/lib/db"

export const runtime = "nodejs"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const slug = (searchParams.get("slug") ?? "").trim().toLowerCase()

  if (!/^[a-z0-9-]{3,30}$/.test(slug)) {
    return NextResponse.json({ available: false, reason: "format" })
  }

  const [rows] = await pool.query(
    "SELECT id FROM studios WHERE subdomain = ? LIMIT 1",
    [slug]
  )

  return NextResponse.json({ available: (rows as any[]).length === 0 })
}
