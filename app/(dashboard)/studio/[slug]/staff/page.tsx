import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { getCurrentTelegramId } from "@/lib/auth";
import { userHasStudioAccess } from "@/lib/studios";
import { NoAccess } from "@/components/no-access";
import { StaffEmptyState } from "@/components/studio/staff-empty-state";

export const dynamic = "force-dynamic";

type Studio = {
    id: number;
    name: string;
    display_name: string | null;
    tiker: string;
};

export default async function StaffPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    if (!slug || typeof slug !== "string") notFound();

    let studio: Studio | undefined;
    try {
        const [studios] = await pool.query(
            "SELECT id, name, display_name, tiker FROM studios WHERE LOWER(tiker) = LOWER(?) LIMIT 1",
            [slug]
        );
        studio = ((studios as any[])[0] as Studio) ?? undefined;
    } catch (e) {
        console.error("[StaffPage] studios query failed:", e);
        return <NoAccess title="Ошибка загрузки" text="Не удалось загрузить студию." />;
    }

    if (!studio) notFound();

    const telegramId = await getCurrentTelegramId();
    if (!telegramId) {
        return <NoAccess title="Не авторизован" text="Войдите в аккаунт." />;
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

    const studioName = studio.display_name ?? studio.name;
    const inviteLink = `https://dustore.ru/invite/${studio.tiker}`;
    const bringinUrl = `https://bringin.io/search?q=${encodeURIComponent(studioName)}`;

    return (
        <div className="p-6 max-w-5xl mx-auto">
            <div className="mb-6">
                <h1 className="text-2xl font-semibold">Сотрудники и роли</h1>
                <p className="text-sm text-muted-foreground mt-1">
                    Студия «{studioName}»
                </p>
            </div>

            <StaffEmptyState inviteLink={inviteLink} bringinUrl={bringinUrl} />
        </div>
    );
}