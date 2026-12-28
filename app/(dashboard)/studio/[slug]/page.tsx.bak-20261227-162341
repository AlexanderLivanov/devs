import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { getCurrentTelegramId } from "@/lib/auth";
import { userHasStudioAccess } from "@/lib/studios";
import StatisticsBlock, { type DiskSlice } from "@/components/shadcn-space/blocks/dashboard-shell-01/statistics";
import { Lock, ArrowLeft } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

type Studio = {
    id: number;
    name: string;
    display_name: string | null;
    tiker: string;
    subdomain: string | null;
    avatar_link: string | null;
    status: string;
};

function NoAccess({ title, text }: { title: string; text: string }) {
    return (
        <div className="flex min-h-[calc(100vh-64px)] items-center justify-center p-6">
            <div className="max-w-md w-full rounded-lg border bg-card p-8 text-center">
                <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-red-500/15 flex items-center justify-center">
                    <Lock className="h-6 w-6 text-red-600" />
                </div>
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="text-sm text-muted-foreground mt-1">{text}</p>
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 mt-6 text-sm text-primary hover:underline"
                >
                    <ArrowLeft className="h-4 w-4" /> К моей студии
                </Link>
            </div>
        </div>
    );
}

export default async function StudioPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;

    if (!slug || typeof slug !== "string") {
        notFound();
    }

    // 1. Кто пришёл
    const telegramId = await getCurrentTelegramId();
    if (!telegramId) {
        return (
            <NoAccess
                title="Не авторизован"
                text="Войдите в аккаунт, чтобы открыть студию."
            />
        );
    }

    // 2. Найти студию по тикеру
    let studio: Studio | undefined;
    try {
        const result = await pool.query(
            `SELECT id, name, display_name, tiker, subdomain, avatar_link, status
             FROM studios
             WHERE LOWER(tiker) = LOWER(?)
             LIMIT 1`,
            [slug]
        );
        if (!Array.isArray(result)) throw new Error("pool.query returned non-array");
        studio = (result[0] as any[])[0] as Studio | undefined;
    } catch (e) {
        console.error("[StudioPage] studios query failed:", e);
        return (
            <NoAccess
                title="Ошибка загрузки"
                text="Не удалось загрузить студию. Попробуйте обновить страницу."
            />
        );
    }

    if (!studio) {
        notFound();
    }

    // 3. Проверить доступ
    const hasAccess = await userHasStudioAccess(telegramId, studio.id);
    if (!hasAccess) {
        return (
            <NoAccess
                title="Нет доступа"
                text={`У вас нет прав на студию «${studio.display_name ?? studio.name}».`}
            />
        );
    }

    // 4. Данные для статистики
    let diskData: DiskSlice[] = [];
    try {
        const result = await pool.query(
            `SELECT gb.platform,
                    COALESCE(SUM(gb.build_size), 0) AS bytes,
                    COUNT(*)                        AS builds
             FROM game_builds gb
             JOIN games g ON g.id = gb.game_id
             WHERE g.developer = ? OR g.publisher = ?
             GROUP BY gb.platform
             ORDER BY bytes DESC`,
            [studio.id, studio.id]
        );
        if (Array.isArray(result)) {
            diskData = (result[0] as any[]).map((r) => ({
                name: String(r.platform ?? "Other"),
                bytes: Number(r.bytes ?? 0),
                builds: Number(r.builds ?? 0),
            }));
        }
    } catch (e) {
        console.error("[StudioPage] disk query failed:", e);
    }

    const title = studio.display_name ?? studio.name;
    const initial = title.slice(0, 1).toUpperCase();

    return (
        <div className="flex flex-col">
            <div className="px-6 pt-6 pb-2">
                <div className="flex items-center gap-3">
                    {studio.avatar_link ? (
                        <img
                            src={studio.avatar_link}
                            alt=""
                            className="h-10 w-10 rounded-md object-cover border"
                        />
                    ) : (
                        <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center text-sm font-medium">
                            {initial}
                        </div>
                    )}
                    <div className="min-w-0">
                        <h1 className="text-xl font-semibold truncate">{title}</h1>
                        <p className="text-xs text-muted-foreground">
                            dustore.app/studio/{studio.tiker.toLowerCase()} ·{" "}
                            <span className="uppercase">{studio.status}</span>
                        </p>
                    </div>
                </div>
            </div>

            <StatisticsBlock diskData={diskData} diskQuotaBytes={10 * 1024 ** 3} />
        </div>
    );
}