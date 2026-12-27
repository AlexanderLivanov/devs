import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { getCurrentTelegramId } from "@/lib/auth";
import { userHasStudioAccess } from "@/lib/studios";
import StatisticsBlock, { type DiskSlice } from "@/components/shadcn-space/blocks/dashboard-shell-01/statistics";
import { getS3ObjectSize, parseS3ObjectUrl } from "@/lib/s3";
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
    banner_link: string | null;
    status: string;
};

type DiskObject = {
    bucket: string;
    key: string;
    name: string;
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

async function mapLimit<T, R>(
    items: T[],
    limit: number,
    callback: (item: T) => Promise<R>
): Promise<R[]> {
    const results: R[] = new Array(items.length);
    let nextIndex = 0;

    await Promise.all(
        Array.from({ length: Math.min(limit, items.length) }, async () => {
            while (true) {
                const index = nextIndex++;
                if (index >= items.length) return;
                results[index] = await callback(items[index]);
            }
        })
    );

    return results;
}

function parseScreenshots(value: unknown): string[] {
    if (!value) return [];

    try {
        const parsed = typeof value === "string" ? JSON.parse(value) : value;
        if (!Array.isArray(parsed)) return [];

        return parsed
            .map((item: any) => typeof item === "string" ? item : item?.path)
            .filter((item: unknown): item is string => typeof item === "string" && item.length > 0);
    } catch {
        return [];
    }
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

    const telegramId = await getCurrentTelegramId();

    if (!telegramId) {
        return (
            <NoAccess
                title="Не авторизован"
                text="Войдите в аккаунт, чтобы открыть студию."
            />
        );
    }

    let studio: Studio | undefined;

    try {
        const result = await pool.query(
            `SELECT id, name, display_name, tiker, subdomain, avatar_link, banner_link, status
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

    const hasAccess = await userHasStudioAccess(telegramId, studio.id);

    if (!hasAccess) {
        return (
            <NoAccess
                title="Нет доступа"
                text={`У вас нет прав на студию «${studio.display_name ?? studio.name}».`}
            />
        );
    }

    const diskObjects = new Map<string, DiskObject>();

    const addS3Object = (value: unknown, name: string) => {
        if (typeof value !== "string" || !value.trim()) return;

        const location = parseS3ObjectUrl(value);
        if (!location) return;

        const identity = `${location.bucket}/${location.key}`;

        if (!diskObjects.has(identity)) {
            diskObjects.set(identity, {
                ...location,
                name,
            });
        }
    };

    let gameRows: any[] = [];
    let buildRows: any[] = [];

    try {
        const result = await pool.query(
            `SELECT path_to_cover, banner_url, icon_url, trailer_url,
                    screenshots, game_zip_url
             FROM games
             WHERE developer = ? OR publisher = ?`,
            [studio.id, studio.id]
        );

        gameRows = Array.isArray(result) ? (result[0] as any[]) : [];
    } catch (e) {
        console.error("[StudioPage] game assets query failed:", e);
    }

    try {
        const result = await pool.query(
            `SELECT gb.platform, gb.build_url
             FROM game_builds gb
             JOIN games g ON g.id = gb.game_id
             WHERE g.developer = ? OR g.publisher = ?`,
            [studio.id, studio.id]
        );

        buildRows = Array.isArray(result) ? (result[0] as any[]) : [];
    } catch (e) {
        console.error("[StudioPage] game builds query failed:", e);
    }

    const studioAssets = [
        { url: studio.avatar_link, name: "Изображения" },
        { url: studio.banner_link, name: "Изображения" },
    ];

    for (const asset of studioAssets) {
        addS3Object(asset.url, asset.name);
    }

    for (const game of gameRows) {
        addS3Object(game.path_to_cover, "Изображения");
        addS3Object(game.banner_url, "Изображения");
        addS3Object(game.icon_url, "Изображения");

        for (const screenshot of parseScreenshots(game.screenshots)) {
            addS3Object(screenshot, "Изображения");
        }

        addS3Object(game.trailer_url, "Видео");
        addS3Object(game.game_zip_url, "Прочие файлы");
    }

    for (const build of buildRows) {
        addS3Object(build.build_url, String(build.platform || "Другие билды"));
    }

    const diskTotals = new Map<string, { bytes: number; count: number }>();

    const objectResults = await mapLimit(
        Array.from(diskObjects.values()),
        8,
        async (object) => ({
            name: object.name,
            bytes: await getS3ObjectSize(object.bucket, object.key),
        })
    );

    for (const object of objectResults) {
        if (object.bytes === null || object.bytes <= 0) continue;

        const current = diskTotals.get(object.name) ?? { bytes: 0, count: 0 };

        diskTotals.set(object.name, {
            bytes: current.bytes + object.bytes,
            count: current.count + 1,
        });
    }

    let deplexBytes = 0;

    try {
        const usageResult = await pool.query(
            `SELECT bytes_used
             FROM deplex_usage
             WHERE studio_id = ?
             LIMIT 1`,
            [studio.id]
        );

        const usageRows = Array.isArray(usageResult) ? (usageResult[0] as any[]) : [];

        if (usageRows.length > 0) {
            deplexBytes = Number(usageRows[0].bytes_used ?? 0);
        } else {
            const chunksResult = await pool.query(
                `SELECT COALESCE(SUM(c.size_enc), 0) AS bytes
                 FROM deplex_chunks c
                 JOIN deplex_projects p ON p.id = c.project_id
                 WHERE p.studio_id = ? AND c.refcount > 0`,
                [studio.id]
            );

            const chunkRows = Array.isArray(chunksResult) ? (chunksResult[0] as any[]) : [];
            deplexBytes = Number(chunkRows[0]?.bytes ?? 0);
        }
    } catch (e) {
        console.error("[StudioPage] Deplex usage query failed:", e);
    }

    const diskData: DiskSlice[] = Array.from(diskTotals.entries())
        .map(([name, value]) => ({
            name,
            bytes: value.bytes,
            count: value.count,
            unit: "файл",
        }))
        .sort((a, b) => b.bytes - a.bytes);

    if (deplexBytes > 0) {
        diskData.push({
            name: "Deplex",
            bytes: deplexBytes,
        });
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
