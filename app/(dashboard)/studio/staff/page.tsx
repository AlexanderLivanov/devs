import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getCurrentTelegramId } from "@/lib/auth";
import { getUserStudios } from "@/lib/studios";

export const dynamic = "force-dynamic";

export default async function StudioStaffIndexPage() {
    const telegramId = await getCurrentTelegramId();

    if (!telegramId) {
        return <div className="p-6">Не авторизован</div>;
    }

    const studios = await getUserStudios(telegramId);

    if (studios.length === 0) {
        redirect("/studio/new");
    }

    if (studios.length === 1) {
        redirect(`/studio/${studios[0].tiker.toLowerCase()}/staff`);
    }

    const cookieStore = await cookies();
    const currentId = Number(
        cookieStore.get("dustore_studio")?.value ?? 0
    );

    const current = studios.find((studio) => studio.id === currentId);

    if (current) {
        redirect(`/studio/${current.tiker.toLowerCase()}/staff`);
    }

    redirect("/studio");
}