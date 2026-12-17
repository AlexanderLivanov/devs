import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db";
import { getCurrentTelegramId } from "@/lib/auth";
import { getUserStudios } from "@/lib/studios";
import TableComp, { type Game } from "@/components/shadcn-space/blocks/table-01/table";

export const dynamic = "force-dynamic";

export default async function DashboardTablePage() {
    const telegramId = await getCurrentTelegramId();
    if (!telegramId) {
        return <div className="p-6 text-sm text-muted-foreground">Не авторизован</div>;
    }

    const studios = await getUserStudios(telegramId);
    if (studios.length === 0) redirect("/studio/new");

    const c = await cookies();
    const currentId = Number(c.get("dustore_studio")?.value ?? 0);
    const current = studios.find((s) => s.id === currentId) ?? studios[0];

    const [rows] = await pool.query(
        `SELECT
            g.id,
            g.path_to_cover,
            g.name,
            g.created_at,
            g.badge,
            g.status,
            g.platforms,
            dev.display_name AS dev_display_name,
            dev.name         AS dev_name,
            dev.tiker        AS dev_tiker,
            dev.avatar_link  AS dev_avatar,
            pub.display_name AS pub_display_name,
            pub.name         AS pub_name,
            pub.tiker        AS pub_tiker,
            pub.avatar_link  AS pub_avatar
         FROM games g
         LEFT JOIN studios dev ON dev.id = g.developer
         LEFT JOIN studios pub ON pub.id = g.publisher
         WHERE g.developer = ? OR g.publisher = ?
         ORDER BY g.id ASC`,
        [current.id, current.id]
    );

    const games = (rows as any[]).map((r) => ({
        id: Number(r.id),
        cover: String(r.path_to_cover ?? ""),
        project: String(r.name ?? ""),
        date: r.created_at instanceof Date
            ? r.created_at.toISOString().slice(0, 10)
            : String(r.created_at ?? ""),
        budget: String(r.badge ?? "0"),
        progress: Number(r.badge ?? 0),
        status: String(r.status ?? ""),
        platforms: String(r.platforms ?? ""),
        developerName: String(r.dev_display_name ?? r.dev_name ?? "—"),
        developerHandle: String(r.dev_tiker ?? ""),
        developerAvatar: String(r.dev_avatar ?? ""),
        publisherName: String(r.pub_display_name ?? r.pub_name ?? "—"),
        publisherHandle: String(r.pub_tiker ?? ""),
        publisherAvatar: String(r.pub_avatar ?? ""),
    })) as Game[];

    return <TableComp games={games} studioTiker={current.tiker} />;
}