"use client";

import { useRouter } from "next/navigation";
import { LucideIcon, Brush, FolderMinus, EllipsisVertical } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface TableAction {
    icon: LucideIcon;
    listtitle: string;
}

export interface Game {
    id: number;
    cover: string;
    project: string;
    date: string;
    budget: string;
    progress: number;
    status: string;
    platforms: string;
    developerName: string;
    developerHandle: string;
    developerAvatar: string;
    publisherName: string;
    publisherHandle: string;
    publisherAvatar: string;
}

const statusMap: Record<string, { label: string; className: string }> = {
    published: { label: "Опубликовано", className: "bg-green-500/15 text-green-600" },
    draft:     { label: "Черновик",    className: "bg-yellow-500/15 text-yellow-600" },
    archived:  { label: "В архиве",    className: "bg-gray-500/15 text-gray-600" },
};

function StudioCell({
    name,
    handle,
    avatar,
}: {
    name: string;
    handle: string;
    avatar: string;
}) {
    return (
        <div className="flex gap-2.5 items-center">
            {avatar ? (
                <img
                    src={avatar}
                    alt=""
                    className="h-8 w-8 rounded-full object-cover shrink-0"
                    width={32}
                    height={32}
                />
            ) : (
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-medium shrink-0">
                    {(name || "—").slice(0, 1).toUpperCase()}
                </div>
            )}
            <div className="truncate max-w-40">
                <h6 className="text-sm font-medium truncate">{name}</h6>
                {handle && (
                    <p className="text-xs text-muted-foreground truncate">@{handle}</p>
                )}
            </div>
        </div>
    );
}

const TableComp = ({
    games,
    studioTiker,
}: {
    games: Game[];
    studioTiker: string;
}) => {
    const router = useRouter();

    const tableActionData: TableAction[] = [
        { icon: FolderMinus, listtitle: "Удалить" },
    ];

    return (
        <div className="lg:py-5 sm:py-16 py-8 px-5 max-w-7xl mx-auto">
            <Card className="w-full rounded-md border-0 overflow-hidden pb-0 pt-6 gap-6">
                <CardHeader className='px-6'>
                    <CardTitle>Ваши проекты</CardTitle>
                </CardHeader>
                <CardContent className="px-0">
                    <div className="overflow-x-auto">
                        <Table className="min-w-2xl w-full">
                            <TableHeader>
                                <TableRow className="hover:bg-transparent!">
                                    <TableHead className="p-3 ps-6">ID</TableHead>
                                    <TableHead className="p-2">Название</TableHead>
                                    <TableHead className="p-2">Статус</TableHead>
                                    <TableHead className="p-2">Платформы</TableHead>
                                    <TableHead className="p-2">Разработчик</TableHead>
                                    <TableHead className="p-2">Издатель</TableHead>
                                    <TableHead className="p-3 pe-6 text-right">Действия</TableHead>
                                </TableRow>
                            </TableHeader>

                            <TableBody className="divide-y divide-border dark:divide-darkborder">
                                {games.map((g) => {
                                    const s = statusMap[g.status] ?? {
                                        label: g.status,
                                        className: "bg-muted text-muted-foreground",
                                    };

                                    const editHref = `/studio/${studioTiker}/games/${g.id}/edit`;

                                    return (
                                        <TableRow
                                            key={g.id}
                                            onClick={(e) => {
                                                // не уводим, если клик по кнопке/ссылке/меню
                                                const el = e.target as HTMLElement;
                                                if (el.closest('button, a, input, [role="menu"], [data-slot="dropdown-menu-trigger"], [data-slot="dropdown-menu-content"]')) {
                                                    return;
                                                }
                                                router.push(editHref);
                                            }}
                                            className="cursor-pointer transition-colors hover:bg-muted/30"
                                        >
                                            {/* ID + размытая обложка слева */}
                                            <TableCell className="relative isolate whitespace-nowrap p-3 ps-6 font-mono text-xs">
                                                {g.cover && (
                                                    <div className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-[clamp(280px,38vw,540px)] overflow-hidden">
                                                        <div
                                                            className="absolute -inset-2 bg-cover bg-left bg-no-repeat blur-[12px] scale-110 [mask-image:linear-gradient(to_right,white_0%,white_22%,transparent_85%)] [-webkit-mask-image:linear-gradient(to_right,white_0%,white_22%,transparent_85%)]"
                                                            style={{ backgroundImage: `url(${g.cover})` }}
                                                        />
                                                        <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/25 to-transparent" />
                                                    </div>
                                                )}
                                                <span className="relative z-10">#{g.id}</span>
                                            </TableCell>

                                            {/* Название + мини-обложка */}
                                            <TableCell className="relative whitespace-nowrap p-2 text-xs">
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className="h-12 w-12 rounded-md bg-muted bg-center bg-no-repeat bg-cover overflow-hidden shrink-0 ring-1 ring-white/10"
                                                        style={g.cover ? { backgroundImage: `url(${g.cover})` } : undefined}
                                                    >
                                                        {!g.cover && (
                                                            <Brush width={18} height={18} className="mx-auto mt-3 text-gray-400" />
                                                        )}
                                                    </div>
                                                    <div>
                                                        <h6 className="text-sm font-medium">{g.project}</h6>
                                                        <p className="text-xs text-muted-foreground">
                                                            Дата изменения: {g.date}
                                                        </p>
                                                    </div>
                                                </div>
                                            </TableCell>

                                            {/* Статус */}
                                            <TableCell className="relative whitespace-nowrap p-2">
                                                <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", s.className)}>
                                                    {s.label}
                                                </span>
                                            </TableCell>

                                            {/* Платформы */}
                                            <TableCell className="relative whitespace-nowrap p-2 text-sm">
                                                {g.platforms}
                                            </TableCell>

                                            {/* Разработчик */}
                                            <TableCell className="relative whitespace-nowrap p-2">
                                                <StudioCell
                                                    name={g.developerName}
                                                    handle={g.developerHandle}
                                                    avatar={g.developerAvatar}
                                                />
                                            </TableCell>

                                            {/* Издатель */}
                                            <TableCell className="relative whitespace-nowrap p-2">
                                                <StudioCell
                                                    name={g.publisherName}
                                                    handle={g.publisherHandle}
                                                    avatar={g.publisherAvatar}
                                                />
                                            </TableCell>

                                            {/* Действия — гасим всплытие, чтобы клик по меню не уводил */}
                                            <TableCell
                                                className="relative whitespace-nowrap p-3 pe-6"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <div className="flex items-center justify-end">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger>
                                                            <span className="flex justify-center items-center rounded-full p-2 hover:bg-muted cursor-pointer">
                                                                <EllipsisVertical width={16} height={16} />
                                                            </span>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            {tableActionData.map((action, idx) => (
                                                                <DropdownMenuItem
                                                                    key={idx}
                                                                    className="group flex gap-3 hover:bg-accent! cursor-pointer"
                                                                >
                                                                    <action.icon />
                                                                    <span>{action.listtitle}</span>
                                                                </DropdownMenuItem>
                                                            ))}
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default TableComp;