export type GameQualityInput = {
  name?: string | null
  genre?: string | null
  platforms?: string | string[] | null
  age_rating?: string | null
  languages?: string | null
  short_description?: string | null
  description?: string | null
  screenshots?: unknown[] | null
  trailer_url?: string | null
  features?: any[] | null
  requirements?: any[] | null
  path_to_cover?: string | null
  banner_url?: string | null
  icon_url?: string | null
}

export function calculateGameQuality(game: GameQualityInput) {
  const platforms = Array.isArray(game.platforms)
    ? game.platforms
    : String(game.platforms ?? "").split(",").map(x => x.trim()).filter(Boolean)

  const screenshots = Array.isArray(game.screenshots) ? game.screenshots : []
  const features = Array.isArray(game.features) ? game.features : []
  const requirements = Array.isArray(game.requirements) ? game.requirements : []

  const validFeatures = features.filter(f =>
    String(f?.title ?? "").trim() && String(f?.description ?? "").trim()
  )

  const validRequirements = requirements.filter(r =>
    String(r?.label ?? "").trim() && String(r?.value ?? "").trim()
  )

  const desktopPlatforms = platforms.some(p =>
    ["windows", "macos", "linux"].includes(String(p).toLowerCase())
  )

  const checks = {
    basic: Boolean(
      String(game.name ?? "").trim() &&
      String(game.genre ?? "").trim() &&
      platforms.length &&
      String(game.age_rating ?? "").trim() &&
      String(game.languages ?? "").trim()
    ),
    short: String(game.short_description ?? "").trim().length >= 10,
    description: String(game.description ?? "").trim().length >= 20,
    cover: Boolean(String(game.path_to_cover ?? "").trim() || String(game.banner_url ?? "").trim()),
    screenshots: screenshots.length >= 5,
    features: validFeatures.length > 0,
    requirements: !desktopPlatforms || validRequirements.length > 0,
  }

  const screenshotPoints =
    screenshots.length >= 5 ? 20 :
    screenshots.length === 4 ? 14 :
    screenshots.length === 3 ? 8 : 0

  const breakdown = [
    { label: "Основные данные", points: checks.basic ? 10 : 0, max: 10 },
    { label: "Краткое описание", points: checks.short ? 10 : 0, max: 10 },
    { label: "Полное описание", points: checks.description ? 20 : 0, max: 20 },
    { label: "Скриншоты", points: screenshotPoints, max: 20 },
    { label: "Трейлер", points: String(game.trailer_url ?? "").trim() ? 10 : 0, max: 10 },
    { label: "Особенности игры", points: validFeatures.length > 0 ? 10 : 0, max: 10 },
    { label: "Системные требования", points: checks.requirements ? 10 : 0, max: 10 },
    { label: "Обложка", points: checks.cover ? 5 : 0, max: 5 },
    { label: "Иконка", points: String(game.icon_url ?? "").trim() ? 5 : 0, max: 5 },
  ]

  const score = breakdown.reduce((sum, item) => sum + item.points, 0)

  const missing: string[] = []

  if (!checks.basic) missing.push("Заполните основные данные: название, жанры, платформы, возрастной рейтинг и языки")
  if (!checks.short) missing.push("Добавьте краткое описание")
  if (!checks.description) missing.push("Добавьте полное описание")
  if (!checks.cover) missing.push("Загрузите обложку")
  if (!checks.screenshots) missing.push("Добавьте минимум 5 скриншотов")
  if (!checks.features) missing.push("Добавьте хотя бы одну особенность игры с названием и описанием")
  if (!checks.requirements) missing.push("Добавьте системные требования для настольной платформы")

  return {
    score: Math.min(100, score),
    canSubmit: score >= 75 && missing.length === 0,
    missing,
    breakdown,
  }
}
