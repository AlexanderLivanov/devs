import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar from "@/components/shadcn-space/blocks/dashboard-shell-01/app-sidebar";
import { SiteHeader } from "@/components/shadcn-space/blocks/dashboard-shell-01/site-header";
import { getCurrentTelegramId } from "@/lib/auth";
import { getUserStudios } from "@/lib/studios";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const telegramId = await getCurrentTelegramId();

    if (!telegramId) {
        redirect("/api/auth/login");
    }

    const studios = await getUserStudios(telegramId);

    const c = await cookies();
    const currentStudioId =
        Number(c.get("dustore_studio")?.value ?? 0) || undefined;

    return (
        <SidebarProvider>
            <AppSidebar
                studios={studios}
                currentStudioId={currentStudioId}
            />
            <div className="flex flex-1 flex-col">
                <header className="sticky top-0 z-50 flex items-center border-b bg-background px-6 py-3">
                    <SiteHeader />
                </header>
                <main className="flex-1">{children}</main>
            </div>
        </SidebarProvider>
    );
}