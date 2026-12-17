import { notFound } from "next/navigation";
import { pool } from "@/lib/db";
import { getCurrentTelegramId } from "@/lib/auth";
import { userHasStudioAccess } from "@/lib/studios";
import NewProjectWizard from "@/components/studio/new-project-wizard";
import { NoAccess } from "@/components/no-access";

export const dynamic = "force-dynamic";

type Studio = {
    id: number;
    name: string;
    display_name: string | null;
    tiker: string;
};

export default async function NewProjectPage({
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
        console.error("[NewProjectPage] studios query failed:", e);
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

    return (
        <NewProjectWizard
            studioId={studio.id}
            studioTiker={studio.tiker}
            studioName={studio.display_name ?? studio.name}
        />
    );
}