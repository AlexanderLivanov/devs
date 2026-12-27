"use client";

import React from "react";
import {
    Sidebar,
    SidebarContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuItem,
} from "@/components/ui/sidebar";
import Logo from "@/assets/logo/logo";
import { NavMain } from "@/components/shadcn-space/blocks/dashboard-shell-01/nav-main";
import { StudioSwitcher } from "@/components/shadcn-space/blocks/dashboard-shell-01/studio-switcher";
import {
    BarChart3, ClipboardList, LucideIcon, Table, PaintRollerIcon,
    PlusSquareIcon, HammerIcon, KeySquareIcon, CircleStarIcon,
    TrendingUpIcon, NumbersIcon, ReceiptTextIcon, HandshakeIcon,
    PaperclipIcon, TrendingUpDownIcon, StarIcon, UserRoundStarIcon,
    FileBoxIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import type { UserStudio } from "@/lib/studios";

export type NavItem = {
    label?: string;
    isSection?: boolean;
    title?: string;
    icon?: LucideIcon;
    href?: string;
    children?: NavItem[];
    isActive?: boolean;
    disabled?: boolean;
    badge?: string;
    /** Если true — пункт активен только при точном совпадении pathname. */
    exact?: boolean;
};

export const navData: NavItem[] = [
    { label: "Управление студией", isSection: true },
    { title: "Общие настройки",   icon: BarChart3,        href: "/" },
    { title: "Сотрудники и роли", icon: ClipboardList,    href: "/staff" },
    { title: "Страница студии",   icon: PaintRollerIcon,  href: "#", disabled: true },
    { title: "Мои ассеты",        icon: FileBoxIcon,      href: "#", disabled: true },

    { label: "Проекты", isSection: true },
    { title: "Все проекты",       icon: Table,            href: "/projects", badge: "Новое" },
    { title: "Новый проект",      icon: PlusSquareIcon,   href: "/new-project", badge: "Новое" },
    { title: "Отзывы и оценки",   icon: StarIcon,         href: "#", disabled: true },
    { title: "Рецензии экспертов",icon: UserRoundStarIcon,href: "#", disabled: true },

    { label: "Deplex SDK", isSection: true },
    { title: "API и ключи доступа", icon: KeySquareIcon,  href: "#", disabled: true },
    { title: "Загрузка билдов",     icon: HammerIcon,     href: "#", disabled: true },
    { title: "Достижения",          icon: CircleStarIcon, href: "#", disabled: true },
    { title: "Статистика SDK",      icon: TrendingUpIcon, href: "#", disabled: true },
    { title: "DustHunt",            icon: NumbersIcon,    href: "#", disabled: true },

    { label: "Монетизация", isSection: true },
    { title: "Реквизиты",           icon: ReceiptTextIcon,   href: "#", disabled: true },
    { title: "Договоры",            icon: HandshakeIcon,     href: "#", disabled: true },
    { title: "Оферта",              icon: PaperclipIcon,     href: "#", disabled: true },
    { title: "Статистика выплат",   icon: TrendingUpDownIcon,href: "#", disabled: true },
];

const AppSidebar = ({
    studios,
    currentStudioId,
}: {
    studios: UserStudio[];
    currentStudioId?: number;
}) => {
    const pathname = usePathname();

    const pathSlugMatch = pathname.match(/^\/studio\/([^/]+)/);
    const pathSlug =
        pathSlugMatch?.[1] && pathSlugMatch[1] !== "new"
            ? pathSlugMatch[1]
            : null;

    const currentFromCookie = currentStudioId
        ? studios.find((s) => s.id === currentStudioId)
        : undefined;
    const fallbackStudio = currentFromCookie ?? studios[0];
    const studioSlug = pathSlug ?? fallbackStudio?.tiker?.toLowerCase() ?? null;

    const withStudioLinks = navData.map((item) => {
        if (!studioSlug) return item;

        if (item.href === "/") {
            // Корень студии — активен только на точном совпадении,
            // иначе он «съедает» все вложенные страницы /studio/<slug>/...
            return { ...item, href: `/studio/${studioSlug}`, exact: true };
        }
        if (item.href === "/new-project") {
            return { ...item, href: `/studio/${studioSlug}/new-project` };
        }
        if (item.href === "/staff") {
            return { ...item, href: `/studio/${studioSlug}/staff` };
        }
        if (item.href === "/projects") {
            return { ...item, href: `/projects` };
        }
        return item;
    });

    const items = withStudioLinks.map((item) => {
        if (item.isSection || !item.href || item.href === "#") return item;
        const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(item.href + "/");
        return { ...item, isActive: active };
    });

    return (
        <Sidebar className="py-4 px-0 bg-background">
            <div className="flex flex-1 min-h-0 flex-col gap-6 bg-background">
                <SidebarHeader className="py-0 px-4 gap-2">
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <a href="/" className="w-full h-full block">
                                <Logo />
                            </a>
                        </SidebarMenuItem>
                    </SidebarMenu>
                    <StudioSwitcher
                        studios={studios}
                        currentStudioId={currentStudioId}
                    />
                </SidebarHeader>

                <SidebarContent className="gap-0 px-0 overflow-y-auto">
                    <div className="px-4">
                        <NavMain items={items} />
                    </div>
                </SidebarContent>
            </div>
        </Sidebar>
    );
};

export default AppSidebar;