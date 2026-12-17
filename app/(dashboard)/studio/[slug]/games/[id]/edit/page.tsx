import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { getCurrentTelegramId } from "@/lib/auth";
import { userHasStudioAccess } from "@/lib/studios";
import GameEditor from "@/components/studio/game-editor";
import { NoAccess } from "@/components/no-access";

export const dynamic = "force-dynamic";

export default async function GameEditPage({
    params,
}: {
    params: Promise<{ slug: string; id: string }>;
}) {
    const { slug, id } = await params;
    const gameId = Number(id);
    if (!slug || !gameId) notFound();

    const [studios] = await pool.query(
        "SELECT id, name, display_name, tiker FROM studios WHERE LOWER(tiker) = LOWER(?) LIMIT 1",
        [slug]
    );
    const studio = (studios as any[])[0];
    if (!studio) notFound();

    const telegramId = await getCurrentTelegramId();
    if (!telegramId) return <NoAccess title="Не авторизован" text="Войдите в аккаунт." />;

    const hasAccess = await userHasStudioAccess(telegramId, studio.id);
    if (!hasAccess) return <NoAccess title="Нет доступа" text="У вас нет прав на эту студию." />;

    const [games] = await pool.query("SELECT * FROM games WHERE id = ? LIMIT 1", [gameId]);
    const game = (games as any[])[0];
    if (!game || Number(game.developer) !== Number(studio.id)) notFound();

    // нормализуем JSON-поля
    const parseJson = (v: any) => {
        if (!v) return [];
        if (Array.isArray(v)) return v;
        try { return JSON.parse(String(v)); } catch { return []; }
    };

    // Нормализация даты из mysql2 Date → "YYYY-MM-DD"
const normalizeDate = (v: any): string | null => {
    if (!v) return null;
    if (v instanceof Date) {
        if (isNaN(v.getTime())) return null;
        const y = v.getFullYear();
        const m = String(v.getMonth() + 1).padStart(2, "0");
        const d = String(v.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }
    const match = String(v).match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : null;
};

const normalized = {
    ...game,
    screenshots: parseJson(game.screenshots),
    features: parseJson(game.features),
    requirements: parseJson(game.requirements),
    release_date: normalizeDate(game.release_date),
    announce_date: normalizeDate(game.announce_date),
};

    return (
        <GameEditor
            game={normalized}
            studio={{ id: studio.id, name: studio.display_name ?? studio.name, tiker: studio.tiker }}
        />
    );
}