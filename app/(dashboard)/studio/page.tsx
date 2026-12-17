import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getCurrentTelegramId } from "@/lib/auth";
import { getUserStudios } from "@/lib/studios";

export const dynamic = "force-dynamic";

export default async function StudioIndexPage() {
    const telegramId = await getCurrentTelegramId();
    if (!telegramId) {
        // TODO: redirect("/login")
        return <div className="p-6">Не авторизован</div>;
    }

    const studios = await getUserStudios(telegramId);

    if (studios.length === 0) {
        redirect("/studio/new");
    }

    // Учитываем cookie выбранной студии
    const c = await cookies();
    const currentId = Number(c.get("dustore_studio")?.value ?? 0);
    const current = studios.find((s) => s.id === currentId) ?? studios[0];

    redirect(`/studio/${current.tiker.toLowerCase()}`);
}