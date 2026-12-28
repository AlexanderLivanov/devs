"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, LineChart, Line,
} from "recharts";
import { MousePointerClick, Rocket, Clock, FileText, HardDrive } from "lucide-react";
import { cn } from "@/lib/utils";

export type DiskSlice = { name: string; bytes: number; builds: number };
export type DiskDebug = { db?: string; error?: string | null; rowCount?: number; raw?: unknown };
export type ActivityData = { card_clicks: number; page_views: number; launch_clicks: number; time_in_game_min: number };
export type ActivityTrendPoint = { date: string; card_clicks: number; page_views: number; launch_clicks: number; time_in_game: number };
export type MonthlyPoint = { month: string; net: number; commission: number; expenses: number };

type StatisticsBlockProps = {
    activity?: ActivityData;
    activityTrend?: ActivityTrendPoint[];
    monthly?: MonthlyPoint[];
    diskData?: DiskSlice[];
    diskQuotaBytes?: number;
    diskDebug?: DiskDebug;
};

const PLATFORM_COLORS: Record<string, string> = {
    iOS: "#3b82f6", Android: "#10b981", Windows: "#f59e0b",
    macOS: "#8b5cf6", Linux: "#ef4444", Web: "#06b6d4",
};
const FALLBACK_COLORS = ["#6b7280", "#a855f7", "#ec4899", "#84cc16", "#f97316"];

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

const DEFAULT_ACTIVITY: ActivityData = { card_clicks: 0, page_views: 0, launch_clicks: 0, time_in_game_min: 0 };

const StatisticsBlock = ({
    activity = DEFAULT_ACTIVITY,
    activityTrend = [],
    monthly = [],
    diskData = [],
    diskQuotaBytes = 10 * 1024 ** 3,
    diskDebug,
}: StatisticsBlockProps) => {
    const diskUsedBytes = diskData.reduce((s, d) => s + d.bytes, 0);
    const pieData = diskData.map((d, i) => ({
        name: d.name,
        value: d.bytes,
        builds: d.builds,
        color: PLATFORM_COLORS[d.name] ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length],
    }));

    const kpis = [
        { key: "card_clicks", label: "Клики по карточке игры", value: activity.card_clicks.toLocaleString(), delta: "+0%", positive: true, icon: MousePointerClick },
        { key: "page_views", label: "Просмотры страницы", value: activity.page_views.toLocaleString(), delta: "+0%", positive: true, icon: FileText },
        { key: "launch_clicks", label: "Клики на кнопку запуска", value: activity.launch_clicks.toLocaleString(), delta: "+0%", positive: true, icon: Rocket },
        { key: "time_in_game", label: "Время в игре", value: `${activity.time_in_game_min} мин`, delta: "+0%", positive: true, icon: Clock },
    ];

    const hasTrend = activityTrend.length > 0;
    const hasMonthly = monthly.length > 0;
    const hasDisk = pieData.length > 0 && diskUsedBytes > 0;

    return (
        <div className="grid grid-cols-12 w-full gap-6 p-6">
            {/* 1. Активность */}
            <div className="col-span-12 xl:col-span-7">
                <Card className="rounded-md h-full relative overflow-hidden">
                    <img src="/assets/stonks3.png" alt="" aria-hidden className="pointer-events-none select-none absolute bottom-0 right-0 w-[35%] opacity-15 hidden sm:block" />
                    <CardHeader className="pt-4">
                        <CardTitle className="flex items-center gap-2">Активность игроков</CardTitle>
                        <CardDescription>Клики по карточке, странице и кнопке запуска</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 relative z-10">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {kpis.map((k) => (
                                <div key={k.key} className="p-3 rounded-md border bg-muted/30">
                                    <div className="flex items-center justify-between mb-2">
                                        <k.icon className="h-4 w-4 text-muted-foreground" />
                                        <Badge variant="secondary" className={cn("text-[10px] h-5 font-normal", k.positive ? "bg-emerald-500/10 text-emerald-600" : "bg-red-500/10 text-red-600")}>{k.delta}</Badge>
                                    </div>
                                    <p className="text-xs text-muted-foreground truncate">{k.label}</p>
                                    <p className="text-lg font-semibold">{k.value}</p>
                                </div>
                            ))}
                        </div>
                        <div className="w-full">
                            {hasTrend ? (
                                <ResponsiveContainer width="100%" height={220}>
                                    <LineChart data={activityTrend}>
                                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                                        <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={11} />
                                        <YAxis yAxisId="left" tickLine={false} axisLine={false} fontSize={11} />
                                        <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} fontSize={11} />
                                        <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                                        <Line yAxisId="left" type="monotone" dataKey="card_clicks" name="Карточка" stroke="#3b82f6" strokeWidth={2} dot={false} />
                                        <Line yAxisId="left" type="monotone" dataKey="page_views" name="Страница" stroke="#10b981" strokeWidth={2} dot={false} />
                                        <Line yAxisId="left" type="monotone" dataKey="launch_clicks" name="Запуск" stroke="#f59e0b" strokeWidth={2} dot={false} />
                                        <Line yAxisId="right" type="monotone" dataKey="time_in_game" name="Мин" stroke="#ef4444" strokeWidth={2} dot={false} />
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-[220px] flex items-center justify-center text-sm text-muted-foreground border rounded-md">Нет данных о тренде</div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* 2. Диск */}
            <div className="col-span-12 xl:col-span-5">
                <Card className="rounded-md h-full">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><HardDrive className="h-4 w-4" /> Дисковое пространство</CardTitle>
                        <CardDescription>Размер билдов по платформам</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {!hasDisk ? (
                            <div className="h-[240px] overflow-auto rounded-md border bg-muted/30 p-3 font-mono text-[11px] leading-snug">
                                <div className="text-muted-foreground mb-2">DB: {diskDebug?.db ?? "?"} · rows: {diskDebug?.rowCount ?? 0}{diskDebug?.error ? ` · ERROR: ${diskDebug.error}` : ""}</div>
                                <pre className="whitespace-pre-wrap break-all">{JSON.stringify(diskDebug?.raw ?? diskData ?? [], null, 2)}</pre>
                            </div>
                        ) : (
                            <>
                                <div className="relative w-full">
                                    <ResponsiveContainer width="100%" height={240}>
                                        <PieChart>
                                            <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={2}>
                                                {pieData.map((d) => <Cell key={d.name} fill={d.color} />)}
                                            </Pie>
                                            <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any, n: any, item: any) => [`${formatBytes(Number(v))} · ${item?.payload?.builds ?? 0} билд(ов)`, n]} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                        <span className="text-2xl font-semibold">{formatBytes(diskUsedBytes)}</span>
                                        <span className="text-xs text-muted-foreground">из {formatBytes(diskQuotaBytes)}</span>
                                    </div>
                                </div>
                                <div className="space-y-2 mt-4">
                                    {pieData.map((d) => (
                                        <div key={d.name} className="flex items-center justify-between text-sm">
                                            <div className="flex items-center gap-2">
                                                <span className="h-2.5 w-2.5 rounded-md" style={{ background: d.color }} />
                                                <span className="text-muted-foreground">{d.name}</span>
                                            </div>
                                            <span className="font-medium tabular-nums">{formatBytes(d.value)} · {d.builds} шт.</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* 3. Финансы */}
            <div className="col-span-12">
                <Card className="rounded-md">
                    <CardHeader className="flex flex-row items-center justify-between gap-4">
                        <div>
                            <CardTitle>Финансы по месяцам</CardTitle>
                            <CardDescription>Заработок (с комиссией платформы) и расходы</CardDescription>
                        </div>
                        <div className="hidden sm:flex items-center gap-4 text-xs">
                            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: "#3b82f6" }} /> Чистый доход</span>
                            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: "#f59e0b" }} /> Комиссия</span>
                            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: "#ef4444" }} /> Расходы</span>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="w-full">
                            {hasMonthly ? (
                                <ResponsiveContainer width="100%" height={320}>
                                    <BarChart data={monthly} barGap={8}>
                                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} vertical={false} />
                                        <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                                        <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                                        <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={(v: any) => `$${Number(v).toLocaleString()}`} />
                                        <Bar dataKey="net" name="Чистый доход" stackId="earn" fill="#3b82f6" />
                                        <Bar dataKey="commission" name="Комиссия" stackId="earn" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                                        <Bar dataKey="expenses" name="Расходы" fill="#ef4444" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-[320px] flex items-center justify-center text-sm text-muted-foreground border rounded-xl">Нет финансовых данных</div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default StatisticsBlock;