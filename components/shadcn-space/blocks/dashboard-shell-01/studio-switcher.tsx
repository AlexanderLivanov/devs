"use client";

import { useRouter, usePathname } from "next/navigation";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import { ChevronsUpDown, Plus, Check } from "lucide-react";
import type { UserStudio } from "@/lib/studios";

export function StudioSwitcher({
    studios,
    currentStudioId,
}: {
    studios: UserStudio[];
    currentStudioId?: number;
}) {
    const router = useRouter();
    const pathname = usePathname();

    const match = pathname.match(/^\/studio\/([^/]+)/);
    const currentSlug =
        match?.[1] && match[1] !== "new" ? match[1].toLowerCase() : null;

    const current =
        studios.find((s) => s.tiker.toLowerCase() === currentSlug) ??
        studios.find((s) => s.id === currentStudioId) ??
        studios[0];

    function select(s: UserStudio) {
        document.cookie = `dustore_studio=${s.id}; path=/; max-age=31536000; samesite=lax`;
        router.push(`/studio/${s.tiker.toLowerCase()}`);
        router.refresh();
    }

    if (!current) {
        return (
            <button
                onClick={() => router.push("/studio/new")}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
                <Plus className="h-4 w-4" />
                Создать студию
            </button>
        );
    }

    const title = current.display_name ?? current.name;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={
                    <button className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted transition-colors">
                        {current.avatar_link ? (
                            <img
                                src={current.avatar_link}
                                alt=""
                                className="h-8 w-8 rounded-md object-cover border shrink-0"
                            />
                        ) : (
                            <div className="h-8 w-8 rounded-md bg-muted flex items-center justify-center text-xs font-medium shrink-0">
                                {title.slice(0, 1).toUpperCase()}
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-medium">{title}</div>
                            <div className="truncate text-xs text-muted-foreground">
                                {current.role}
                            </div>
                        </div>
                        <ChevronsUpDown className="h-4 w-4 text-muted-foreground shrink-0" />
                    </button>
                }
            />
            <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuGroup>
                    <DropdownMenuLabel>Мои студии</DropdownMenuLabel>
                    {studios.map((s) => {
                        const active = s.id === current.id;
                        const t = s.display_name ?? s.name;

                        return (
                            <DropdownMenuItem
                                key={s.id}
                                onClick={() => select(s)}
                                className="gap-2"
                            >
                                {s.avatar_link ? (
                                    <img
                                        src={s.avatar_link}
                                        alt=""
                                        className="h-6 w-6 rounded object-cover border shrink-0"
                                    />
                                ) : (
                                    <div className="h-6 w-6 rounded bg-muted flex items-center justify-center text-[10px] font-medium shrink-0">
                                        {t.slice(0, 1).toUpperCase()}
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-sm">{t}</div>
                                    <div className="truncate text-xs text-muted-foreground">
                                        {s.role}
                                    </div>
                                </div>
                                {active && (
                                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                                )}
                            </DropdownMenuItem>
                        );
                    })}
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                    onClick={() => router.push("/studio/new")}
                    className="gap-2"
                >
                    <Plus className="h-4 w-4" />
                    Создать студию
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}