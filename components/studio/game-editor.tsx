"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Pencil, Save, Eye, Loader2, Check, Plus, Trash2, Upload, Star,
    Heart, Download, Play, Calendar, Gamepad2, Tag, AlertCircle,
} from "lucide-react";
import { GenreMultiSelect } from "@/components/studio/genre-multi-select";
import { PlatformSelect } from "@/components/studio/platform-select";
import { calculateGameQuality } from "@/lib/game-quality";

const AGE_RATINGS = ["0+", "6+", "12+", "16+", "18+"];
const STATUSES = [
    { value: "draft", label: "Черновик" },
    { value: "published", label: "Опубликовано" },
    { value: "closed", label: "Закрыто" },
];

const PLATFORM_LABELS: Record<string, string> = {
    windows: "Windows", macos: "macOS", linux: "Linux",
    android: "Android", ios: "iOS", web: "Web",
};

type GameInput = {
    id: number;
    name: string;
    genre: string;
    platforms: string;
    short_description: string | null;
    description: string | null;
    price: string | number;
    age_rating: string | null;
    release_date: string | null;
    languages: string | null;
    game_website: string | null;
    path_to_cover: string | null;
    banner_url: string | null;
    icon_url: string | null;
    trailer_url: string | null;
    screenshots: any[];
    features: any[];
    requirements: any[];
    status: string;
    hidden: number;
    in_subscription: number;
    announce_enabled: number;
    announce_date: string | null;
    announce_tbd: number;
    developer: number;
    publisher: number;
    moderation_status?: string | null;
};

type StudioInput = { id: number; name: string; tiker: string };

/** Безопасное преобразование в YYYY-MM-DD для <input type="date">. */
function toDateInput(v: any): string {
    if (!v) return "";
    if (v instanceof Date) {
        if (isNaN(v.getTime())) return "";
        const y = v.getFullYear();
        const m = String(v.getMonth() + 1).padStart(2, "0");
        const d = String(v.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }
    const s = String(v);
    const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return match ? `${match[1]}-${match[2]}-${match[3]}` : "";
}

/** Форматирует "YYYY-MM-DD" в "DD.MM.YYYY" без TZ-сдвига. */
function formatDateRu(iso: string): string {
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return iso;
    return `${m[3]}.${m[2]}.${m[1]}`;
}

export default function GameEditor({
    game,
    studio,
}: {
    game: GameInput;
    studio: StudioInput;
}) {
    const router = useRouter();
    const [mode, setMode] = useState<"edit" | "preview">("edit");
    const [saving, setSaving] = useState(false);
    const [savedAt, setSavedAt] = useState<Date | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [moderationStatus, setModerationStatus] = useState(game.moderation_status ?? "draft");

    const initialGenres = game.genre ? game.genre.split(",").map(s => s.trim()).filter(Boolean) : [];
    const initialPlatforms = game.platforms ? game.platforms.split(",").map(s => s.trim().toLowerCase()).filter(Boolean) : [];

    const [form, setForm] = useState({
        name: game.name ?? "",
        genres: initialGenres,
        platforms: initialPlatforms,
        short_description: game.short_description ?? "",
        description: game.description ?? "",
        price: String(game.price ?? "0"),
        age_rating: game.age_rating ?? "0+",
        release_date: toDateInput(game.release_date),
        languages: game.languages ?? "",
        game_website: game.game_website ?? "",
        path_to_cover: game.path_to_cover ?? "",
        banner_url: game.banner_url ?? "",
        icon_url: game.icon_url ?? "",
        trailer_url: game.trailer_url ?? "",
        screenshots: (game.screenshots ?? []).map((s: any) => typeof s === "string" ? s : s.path).filter(Boolean) as string[],
        features: (game.features ?? []).map((f: any) => ({ icon: f.icon ?? "", title: f.title ?? "", description: f.description ?? "" })),
        requirements: (game.requirements ?? []).map((r: any) => ({ label: r.label ?? "", value: r.value ?? "" })),
        status: game.status ?? "draft",
        hidden: Boolean(game.hidden),
        in_subscription: Boolean(game.in_subscription),
        announce_enabled: Boolean(game.announce_enabled),
        announce_date: toDateInput(game.announce_date),
        announce_tbd: Boolean(game.announce_tbd),
    });

    const quality = calculateGameQuality({
        name: form.name,
        genre: form.genres.join(", "),
        platforms: form.platforms,
        short_description: form.short_description,
        description: form.description,
        age_rating: form.age_rating,
        languages: form.languages,
        screenshots: form.screenshots,
        trailer_url: form.trailer_url,
        features: form.features,
        requirements: form.requirements,
        path_to_cover: form.path_to_cover,
        banner_url: form.banner_url,
        icon_url: form.icon_url,
    });

    const [activeTab, setActiveTab] = useState<"about" | "feed" | "forum" | "reviews">("about");

    const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
        setForm((f) => ({ ...f, [k]: v }));
    };

    const save = async () => {
        if (uploadingScreenshots) {
            setError("Дождитесь окончания загрузки скриншотов");
            return false;
        }

        if (form.screenshots.length < 3 || form.screenshots.length > 10) {
            setError("Для игры необходимо от 3 до 10 скриншотов");
            return false;
        }

        setSaving(true);
        setError(null);
        try {
            const payload = {
                name: form.name,
                genre: form.genres.join(", "),
                platforms: form.platforms.join(","),
                short_description: form.short_description,
                description: form.description,
                price: Number(form.price),
                age_rating: form.age_rating,
                release_date: form.release_date || null,
                languages: form.languages,
                game_website: form.game_website,
                path_to_cover: form.path_to_cover,
                banner_url: form.banner_url,
                icon_url: form.icon_url,
                trailer_url: form.trailer_url,
                screenshots: form.screenshots.map(p => ({ path: p })),
                features: form.features,
                requirements: form.requirements,
                status: form.status,
                hidden: form.hidden,
                in_subscription: form.in_subscription,
                announce_enabled: form.announce_enabled,
                announce_date: form.announce_date || null,
                announce_tbd: form.announce_tbd,
            };
            const res = await fetch(`/api/game/${game.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const json = await res.json();
            if (!res.ok) { setError(json.error ?? "Не удалось сохранить"); return false; }
            setModerationStatus(json.game?.moderation_status ?? "draft");
            setSavedAt(new Date());
            return true;
        } catch (e: any) {
            setError(e?.message ?? "Сетевая ошибка");
            return false;
        } finally {
            setSaving(false);
        }
    };

    const submitForModeration = async () => {
        if (submitting || saving || deleting || uploadingScreenshots) return;

        if (!quality.canSubmit) {
            setError("Сначала заполните обязательные поля и наберите минимум 75 GQI");
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            const saved = await save();
            if (!saved) return;

            const response = await fetch(`/api/game/${game.id}/submit-moderation`, {
                method: "POST",
            });
            const data = await response.json();

            if (!response.ok) {
                setError(data.error ?? "Не удалось отправить игру на модерацию");
                return;
            }

            setModerationStatus("pending");
            setSavedAt(new Date());
        } catch (e: any) {
            setError(e?.message ?? "Ошибка отправки на модерацию");
        } finally {
            setSubmitting(false);
        }
    };

    const [uploadingScreenshots, setUploadingScreenshots] = useState(false);

    const uploadImage = async (file: File, target: "path_to_cover" | "banner_url" | "icon_url" | "screenshot"): Promise<boolean> => {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("game_id", String(game.id));
        fd.append("target", target);

        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const json = await res.json();

        if (!res.ok) {
            setError(json.error ?? "Ошибка загрузки");
            return false;
        }

        if (target === "screenshot") {
            setForm((f) => ({ ...f, screenshots: [...f.screenshots, json.url] }));
        } else {
            setForm((f) => ({ ...f, [target]: json.url }));
        }

        return true;
    };

    const uploadScreenshots = async (files: File[]) => {
        if (!files.length) return;

        const remaining = 10 - form.screenshots.length;

        if (files.length > remaining) {
            setError(`Можно добавить ещё ${remaining} скриншотов. Максимум — 10.`);
            return;
        }

        setError(null);
        setUploadingScreenshots(true);

        try {
            for (const file of files) {
                const success = await uploadImage(file, "screenshot");
                if (!success) break;
            }
        } catch (e: any) {
            setError(e?.message ?? "Ошибка загрузки скриншотов");
        } finally {
            setUploadingScreenshots(false);
        }
    };

    const preview = {
        title: form.name || "Без названия",
        studioName: studio.name,
        studioTiker: studio.tiker,
        short: form.short_description || form.description || "",
        genres: form.genres,
        platforms: form.platforms,
        age: form.age_rating,
        release: form.release_date,
        cover: form.path_to_cover || form.icon_url || form.banner_url,
        banner: form.banner_url || form.path_to_cover,
        icon: form.icon_url || form.path_to_cover,
        price: Number(form.price || 0),
        description: form.description,
        screenshots: form.screenshots,
        features: form.features,
        requirements: form.requirements,
        trailer: form.trailer_url,
        languages: form.languages,
        website: form.game_website,
        status: form.status,
        hidden: form.hidden,
    };

    async function deleteGame() {
        if (deleting || saving) return;

        const confirmed = window.confirm(
            `Удалить игру «${form.name || game.name}»? Это действие нельзя отменить.`
        );

        if (!confirmed) return;

        setDeleting(true);
        setError(null);

        try {
            const response = await fetch(`/api/game/${game.id}`, {
                method: "DELETE",
            });

            const data = await response.json();

            if (!response.ok) {
                const dependencies = Array.isArray(data.dependencies)
                    ? `\nСвязанные таблицы: ${data.dependencies.join(", ")}`
                    : "";

                throw new Error((data.error || "Не удалось удалить игру") + dependencies);
            }

            router.push(`/studio/${studio.tiker.toLowerCase()}`);
            router.refresh();
        } catch (e: any) {
            setError(e?.message || "Ошибка удаления игры");
            setDeleting(false);
        }
    }

    return (
        <div className="min-h-screen bg-[#0d0118] text-[#f0e6ff]">
            {/* Верхняя панель */}
            <div className="sticky top-0 z-40 border-b border-white/10 bg-[#0d0118]/95 backdrop-blur">
                <div className="max-w-[1200px] mx-auto px-5 py-3 flex items-center gap-3">
                    <Link href={`/studio/${studio.tiker}`} className="text-sm text-white/60 hover:text-white">
                        ← В студию
                    </Link>
                    <span className="text-white/20">/</span>
                    <span className="text-sm font-medium truncate">{form.name || "Новый проект"}</span>

                    <div className="ml-auto flex items-center gap-2">
                        {savedAt && (
                            <span className="text-xs text-emerald-400 inline-flex items-center gap-1">
                                <Check className="h-3.5 w-3.5" /> Сохранено
                            </span>
                        )}
                        {error && (
                            <span className="text-xs text-red-400 inline-flex items-center gap-1">
                                <AlertCircle className="h-3.5 w-3.5" /> {error}
                            </span>
                        )}

                        <div className="flex rounded-md border border-white/10 overflow-hidden">
                            <button
                                onClick={() => setMode("edit")}
                                className={cn(
                                    "px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors",
                                    mode === "edit" ? "bg-[#c32178] text-white" : "text-white/60 hover:text-white"
                                )}
                            >
                                <Pencil className="h-3.5 w-3.5" /> Редактирование
                            </button>
                            <button
                                onClick={() => setMode("preview")}
                                className={cn(
                                    "px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors",
                                    mode === "preview" ? "bg-[#c32178] text-white" : "text-white/60 hover:text-white"
                                )}
                            >
                                <Eye className="h-3.5 w-3.5" /> Предпросмотр
                            </button>
                        </div>

                        {mode === "edit" && (
                            <Button
                                size="sm"
                                variant="destructive"
                                onClick={deleteGame}
                                disabled={deleting || saving}
                            >
                                {deleting ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Trash2 className="w-4 h-4" />
                                )}
                                {deleting ? "Удаление..." : "Удалить игру"}
                            </Button>
                        )}

                        {mode === "edit" && (
                            <div className="relative group flex items-center gap-1.5 text-sm">
                                <span className="text-white/50">GQI</span>
                                <span className={`font-semibold tabular-nums ${
                                    quality.score >= 75 ? "text-emerald-400" : "text-white"
                                }`}>
                                    {quality.score}/100
                                </span>
                                <button
                                    type="button"
                                    aria-label="Подробнее о GQI"
                                    className="w-4 h-4 rounded-full border border-white/30 text-white/55 hover:text-white hover:border-white/70 text-[10px] leading-none"
                                >
                                    ?
                                </button>
                                <div className="absolute right-0 top-full mt-2 z-50 hidden group-hover:block group-focus-within:block w-64 rounded-xl border border-white/10 bg-[#190b25] p-3 shadow-2xl">
                                    <div className="text-xs font-semibold text-white mb-2">
                                        Заполненность карточки
                                    </div>
                                    <div className="space-y-2">
                                        {quality.breakdown.map((item) => (
                                            <div key={item.label} className="flex items-center justify-between gap-3 text-xs">
                                                <span className="flex items-center gap-2 min-w-0">
                                                    <span className={item.points === item.max ? "text-emerald-400" : "text-white/35"}>
                                                        {item.points === item.max ? "✓" : "○"}
                                                    </span>
                                                    <span className={item.points === item.max ? "text-white/80" : "text-white/50"}>
                                                        {item.label}
                                                    </span>
                                                </span>
                                                <span className="text-white/60 tabular-nums shrink-0">
                                                    {item.points}/{item.max}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="border-t border-white/10 mt-3 pt-2 text-[11px] text-white/40">
                                        Для отправки на модерацию нужно 75 GQI и выполнение обязательных требований.
                                    </div>
                                </div>
                            </div>
                        )}

                        {mode === "edit" && (
                            <Button
                                size="sm"
                                onClick={submitForModeration}
                                disabled={!quality.canSubmit || submitting || saving || deleting || uploadingScreenshots || moderationStatus === "pending"}
                                className="bg-emerald-700 hover:bg-emerald-600 text-white disabled:opacity-40"
                            >
                                {submitting ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
                                {moderationStatus === "pending" ? "На модерации" : submitting ? "Отправка..." : "Отправить на модерацию"}
                            </Button>
                        )}

                        {mode === "edit" && (
                            <Button size="sm" onClick={save} disabled={saving || deleting || submitting} className="bg-[#c32178] hover:bg-[#a51a63] text-white">
                                {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
                                Сохранить
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {/* Витрина */}
            <div className="relative">
                {/* ─────── БАННЕР ─────── */}
                <div
                    className="w-full h-[320px] bg-cover bg-center relative"
                    style={{
                        backgroundImage: preview.banner ? `url(${preview.banner})` : undefined,
                        backgroundColor: preview.banner ? undefined : "#150625",
                    }}
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0d0118] pointer-events-none" />

                    {mode === "edit" && (
                        preview.banner ? (
                            <div className="absolute top-3 right-3 flex gap-2 z-10">
                                <UploadButton
                                    onUpload={(f) => uploadImage(f, "banner_url")}
                                    label="Изменить баннер"
                                />
                            </div>
                        ) : (
                            <BannerUploadButton onUpload={(f) => uploadImage(f, "banner_url")} />
                        )
                    )}
                </div>

                <div className="max-w-[1200px] mx-auto px-5 pb-16 -mt-24 relative">
                    {/* ─────── ШАПКА ИГРЫ ─────── */}
                    <div className="flex gap-6 items-end mb-8">
                        <div className="relative shrink-0">
                            {preview.icon ? (
                                <>
                                    <div
                                        className="w-[120px] h-[120px] rounded-2xl bg-cover bg-center border-2 border-white/10 shadow-xl"
                                        style={{ backgroundImage: `url(${preview.icon})` }}
                                    />
                                    {mode === "edit" && (
                                        <div className="absolute -bottom-2 -right-2 z-10">
                                            <UploadButton
                                                onUpload={(f) => uploadImage(f, "icon_url")}
                                                label="Иконка"
                                                small
                                            />
                                        </div>
                                    )}
                                </>
                            ) : (
                                mode === "edit" ? (
                                    <IconUploadButton onUpload={(f) => uploadImage(f, "icon_url")} />
                                ) : (
                                    <div className="w-[120px] h-[120px] rounded-2xl bg-[#2a1739] border-2 border-white/10 shadow-xl" />
                                )
                            )}
                        </div>

                        <div className="flex-1 min-w-0 pb-1">
                            {mode === "edit" ? (
                                <Input
                                    value={form.name}
                                    onChange={(e) => set("name", e.target.value)}
                                    className="text-2xl font-bold bg-white/5 border-white/10 text-white h-12"
                                    placeholder="Название игры"
                                />
                            ) : (
                                <h1 className="text-[clamp(1.4rem,4vw,2.2rem)] font-extrabold text-white leading-tight">
                                    {preview.title}
                                </h1>
                            )}

                            <div className="flex items-center gap-2 mt-2 text-sm text-white/50">
                                <span>от</span>
                                <Link href={`/studio/${studio.tiker}`} className="text-white/80 hover:text-white underline-offset-2 hover:underline">
                                    {preview.studioName}
                                </Link>
                            </div>

                            {mode === "edit" ? (
                                <textarea
                                    value={form.short_description}
                                    onChange={(e) => set("short_description", e.target.value)}
                                    placeholder="Краткое описание…"
                                    rows={2}
                                    className="mt-3 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-white resize-none focus:outline-none focus:ring-2 focus:ring-[#c32178]"
                                />
                            ) : (
                                preview.short && (
                                    <p className="mt-3 text-white/70 max-w-2xl">{preview.short}</p>
                                )
                            )}

                            <div className="flex flex-wrap gap-2 mt-4">
                                {preview.genres.map((g) => (
                                    <Chip key={g} icon={<Tag className="h-3 w-3" />}>{g}</Chip>
                                ))}
                                {preview.platforms.map((p, i) => (
                                    <Chip key={p} icon={<Gamepad2 className="h-3 w-3" />}>
                                        {PLATFORM_LABELS[p] ?? p}{i === 0 ? " ★" : ""}
                                    </Chip>
                                ))}
                                {preview.age && <Chip>{preview.age}</Chip>}
                                {preview.release && (
                                    <Chip icon={<Calendar className="h-3 w-3" />}>
                                        {formatDateRu(preview.release)}
                                    </Chip>
                                )}
                                {preview.status !== "draft" && (
                                    <Chip>{preview.status === "published" ? "Опубликовано" : "Закрыто"}</Chip>
                                )}
                                {preview.hidden && <Chip>Скрыта</Chip>}
                            </div>
                        </div>
                    </div>

                    {/* Сетка: main + sidebar */}
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
                        <div className="min-w-0 order-2 lg:order-1">
                            {/* Табы */}
                            <div className="flex gap-1 border-b border-white/10 mb-6 overflow-x-auto">
                                {[
                                    { id: "about", label: "Об игре" },
                                    { id: "feed", label: "Лента" },
                                    { id: "forum", label: "Обсуждения" },
                                    { id: "reviews", label: "Отзывы" },
                                ].map((t) => (
                                    <button
                                        key={t.id}
                                        onClick={() => setActiveTab(t.id as any)}
                                        className={cn(
                                            "px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap",
                                            activeTab === t.id
                                                ? "border-[#c32178] text-white"
                                                : "border-transparent text-white/50 hover:text-white"
                                        )}
                                    >
                                        {t.label}
                                    </button>
                                ))}
                            </div>

                            {activeTab === "about" && (
                                <div className="space-y-8">
                                    {/* Скриншоты */}
                                    <section>
                                        <div className="flex items-center justify-between mb-3">
                                            <div>
                                                <h2 className="text-lg font-bold text-white">Скриншоты</h2>
                                                <p className="text-xs text-white/40 mt-1">
                                                    {form.screenshots.length} / 10 · Минимум 3
                                                </p>
                                            </div>
                                            {mode === "edit" && (
                                                <UploadButton
                                                    multiple
                                                    disabled={form.screenshots.length >= 10 || uploadingScreenshots}
                                                    onUploadMany={uploadScreenshots}
                                                    label={uploadingScreenshots ? "Загрузка..." : "Добавить скриншоты"}
                                                />
                                            )}
                                        </div>
                                        {preview.screenshots.length === 0 ? (
                                            <p className="text-sm text-white/40 border border-dashed border-white/10 rounded-xl p-6 text-center">
                                                Скриншотов пока нет
                                            </p>
                                        ) : (
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                                {preview.screenshots.map((src, i) => (
                                                    <div key={i} className="relative group aspect-video rounded-lg overflow-hidden border border-white/10">
                                                        <div className="w-full h-full bg-cover bg-center" style={{ backgroundImage: `url(${src})` }} />
                                                        {mode === "edit" && (
                                                            <button
                                                                onClick={() => set("screenshots", form.screenshots.filter((_, idx) => idx !== i))}
                                                                className="absolute top-1.5 right-1.5 h-7 w-7 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </section>

                                    {/* Описание */}
                                    <section>
                                        <h2 className="text-lg font-bold text-white mb-3">Описание</h2>
                                        {mode === "edit" ? (
                                            <textarea
                                                value={form.description}
                                                onChange={(e) => set("description", e.target.value)}
                                                rows={8}
                                                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white resize-y focus:outline-none focus:ring-2 focus:ring-[#c32178]"
                                                placeholder="Подробное описание игры…"
                                            />
                                        ) : (
                                            <div className="text-white/70 leading-relaxed whitespace-pre-line">
                                                {preview.description || "Описание не заполнено"}
                                            </div>
                                        )}
                                    </section>

                                    {/* Особенности */}
                                    <section>
                                        <div className="flex items-center justify-between mb-3">
                                            <h2 className="text-lg font-bold text-white">Особенности</h2>
                                            {mode === "edit" && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => set("features", [...form.features, { icon: "✨", title: "", description: "" }])}
                                                    className="border-white/10 text-white hover:bg-white/10"
                                                >
                                                    <Plus className="h-3.5 w-3.5 mr-1" /> Добавить
                                                </Button>
                                            )}
                                        </div>
                                        {form.features.length === 0 ? (
                                            <p className="text-sm text-white/40 border border-dashed border-white/10 rounded-xl p-6 text-center">
                                                Особенностей пока нет
                                            </p>
                                        ) : (
                                            <div className="space-y-3">
                                                {form.features.map((f, i) => (
                                                    <div key={i} className="flex gap-3 items-start rounded-xl border border-white/10 bg-white/5 p-4">
                                                        {mode === "edit" ? (
                                                            <>
                                                                <Input
                                                                    value={f.icon}
                                                                    onChange={(e) => {
                                                                        const next = [...form.features];
                                                                        next[i] = { ...next[i], icon: e.target.value };
                                                                        set("features", next);
                                                                    }}
                                                                    className="w-14 text-center bg-white/5 border-white/10 text-white"
                                                                />
                                                                <div className="flex-1 space-y-2">
                                                                    <Input
                                                                        value={f.title}
                                                                        onChange={(e) => {
                                                                            const next = [...form.features];
                                                                            next[i] = { ...next[i], title: e.target.value };
                                                                            set("features", next);
                                                                        }}
                                                                        placeholder="Заголовок"
                                                                        className="bg-white/5 border-white/10 text-white"
                                                                    />
                                                                    <Input
                                                                        value={f.description}
                                                                        onChange={(e) => {
                                                                            const next = [...form.features];
                                                                            next[i] = { ...next[i], description: e.target.value };
                                                                            set("features", next);
                                                                        }}
                                                                        placeholder="Описание"
                                                                        className="bg-white/5 border-white/10 text-white"
                                                                    />
                                                                </div>
                                                                <button
                                                                    onClick={() => set("features", form.features.filter((_, idx) => idx !== i))}
                                                                    className="text-white/40 hover:text-red-400"
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <div className="text-2xl">{f.icon}</div>
                                                                <div>
                                                                    <div className="font-semibold text-white">{f.title}</div>
                                                                    <div className="text-sm text-white/50">{f.description}</div>
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </section>

                                    {/* Трейлер */}
                                    <section>
                                        <h2 className="text-lg font-bold text-white mb-3">Трейлер</h2>
                                        {mode === "edit" ? (
                                            <Input
                                                value={form.trailer_url}
                                                onChange={(e) => set("trailer_url", e.target.value)}
                                                placeholder="URL трейлера (YouTube / VK / Rutube)"
                                                className="bg-white/5 border-white/10 text-white"
                                            />
                                        ) : preview.trailer ? (
                                            <div className="relative aspect-video rounded-xl overflow-hidden border border-white/10 bg-black flex items-center justify-center">
                                                <Play className="h-12 w-12 text-white/70" />
                                                <a href={preview.trailer} target="_blank" rel="noopener" className="absolute inset-0" />
                                            </div>
                                        ) : (
                                            <p className="text-sm text-white/40 border border-dashed border-white/10 rounded-xl p-6 text-center">
                                                Трейлер не добавлен
                                            </p>
                                        )}
                                    </section>

                                    {/* Требования */}
                                    <section>
                                        <div className="flex items-center justify-between mb-3">
                                            <h2 className="text-lg font-bold text-white">Системные требования</h2>
                                            {mode === "edit" && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => set("requirements", [...form.requirements, { label: "", value: "" }])}
                                                    className="border-white/10 text-white hover:bg-white/10"
                                                >
                                                    <Plus className="h-3.5 w-3.5 mr-1" /> Добавить
                                                </Button>
                                            )}
                                        </div>
                                        {form.requirements.length === 0 ? (
                                            <p className="text-sm text-white/40 border border-dashed border-white/10 rounded-xl p-6 text-center">
                                                Требований пока нет
                                            </p>
                                        ) : (
                                            <div className="grid sm:grid-cols-2 gap-3">
                                                {form.requirements.map((r, i) => (
                                                    <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-3">
                                                        {mode === "edit" ? (
                                                            <div className="space-y-2">
                                                                <Input
                                                                    value={r.label}
                                                                    onChange={(e) => {
                                                                        const next = [...form.requirements];
                                                                        next[i] = { ...next[i], label: e.target.value };
                                                                        set("requirements", next);
                                                                    }}
                                                                    placeholder="Параметр (например, ОС)"
                                                                    className="bg-white/5 border-white/10 text-white text-xs"
                                                                />
                                                                <div className="flex gap-2">
                                                                    <Input
                                                                        value={r.value}
                                                                        onChange={(e) => {
                                                                            const next = [...form.requirements];
                                                                            next[i] = { ...next[i], value: e.target.value };
                                                                            set("requirements", next);
                                                                        }}
                                                                        placeholder="Значение"
                                                                        className="bg-white/5 border-white/10 text-white text-xs"
                                                                    />
                                                                    <button
                                                                        onClick={() => set("requirements", form.requirements.filter((_, idx) => idx !== i))}
                                                                        className="text-white/40 hover:text-red-400 shrink-0"
                                                                    >
                                                                        <Trash2 className="h-4 w-4" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <div className="text-xs text-white/40">{r.label}</div>
                                                                <div className="text-sm font-semibold text-white">{r.value}</div>
                                                            </>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </section>
                                </div>
                            )}

                            {activeTab === "feed" && (
                                <EmptyTab title="Лента" text="Здесь будут публикации игроков и новости студии." />
                            )}
                            {activeTab === "forum" && (
                                <EmptyTab title="Обсуждения" text="Ветки обсуждений игры." />
                            )}
                            {activeTab === "reviews" && (
                                <EmptyTab title="Отзывы" text="Отзывы игроков появятся после публикации." />
                            )}
                        </div>

                        {/* SIDEBAR */}
                        <aside className="order-1 lg:order-2 space-y-4">
                            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                                {mode === "edit" ? (
                                    <div className="space-y-3">
                                        <div>
                                            <label className="text-xs text-white/50">Цена (₽, 0 = бесплатно)</label>
                                            <Input
                                                type="number"
                                                value={form.price}
                                                onChange={(e) => set("price", e.target.value)}
                                                min="0"
                                                className="bg-white/5 border-white/10 text-white mt-1"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs text-white/50">Возрастной рейтинг</label>
                                            <select
                                                value={form.age_rating}
                                                onChange={(e) => set("age_rating", e.target.value)}
                                                className="w-full mt-1 h-10 rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white"
                                            >
                                                {AGE_RATINGS.map((r) => <option key={r} value={r} className="bg-[#1a0a2a]">{r}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-xs text-white/50">Статус</label>
                                            <select
                                                value={form.status}
                                                onChange={(e) => set("status", e.target.value)}
                                                className="w-full mt-1 h-10 rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white"
                                            >
                                                {STATUSES.map((s) => <option key={s.value} value={s.value} className="bg-[#1a0a2a]">{s.label}</option>)}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-xs text-white/50">Дата релиза</label>
                                            <Input
                                                type="date"
                                                value={form.release_date}
                                                onChange={(e) => set("release_date", e.target.value)}
                                                className="bg-white/5 border-white/10 text-white mt-1"
                                            />
                                        </div>
                                        <label className="flex items-center gap-2 text-sm text-white/70 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={form.hidden}
                                                onChange={(e) => set("hidden", e.target.checked)}
                                                className="accent-[#c32178]"
                                            />
                                            Скрыть из магазина
                                        </label>
                                        <label className="flex items-center gap-2 text-sm text-white/70 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={form.in_subscription}
                                                onChange={(e) => set("in_subscription", e.target.checked)}
                                                className="accent-[#c32178]"
                                            />
                                            Включить в подписку
                                        </label>
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex items-start justify-between gap-2 mb-3">
                                            <div className="text-3xl font-extrabold text-white">
                                                {preview.price > 0 ? `${preview.price.toLocaleString("ru-RU")} ₽` : "Бесплатно"}
                                            </div>
                                            <button className="h-10 w-10 rounded-full border border-white/10 flex items-center justify-center text-white/50 hover:text-amber-400 hover:border-amber-400 transition-colors">
                                                <Heart className="h-5 w-5" />
                                            </button>
                                        </div>
                                        <Button className="w-full bg-gradient-to-br from-[#c32178] to-[#74155d] hover:opacity-90 text-white font-bold">
                                            {preview.price > 0 ? <><Tag className="h-4 w-4 mr-2" /> Купить</> : <><Download className="h-4 w-4 mr-2" /> Скачать</>}
                                        </Button>
                                        <div className="mt-3 text-xs text-white/40 leading-relaxed">
                                            {preview.platforms.length > 0 && (
                                                <>Платформы: {preview.platforms.map(p => PLATFORM_LABELS[p] ?? p).join(", ")}</>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                                <h3 className="text-xs uppercase tracking-wider text-white/40 mb-3">Об игре</h3>
                                {mode === "edit" ? (
                                    <div className="space-y-3">
                                        <div>
                                            <label className="text-xs text-white/50">Жанры</label>
                                            <div className="mt-1">
                                                <GenreMultiSelect value={form.genres} onChange={(g) => set("genres", g)} />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-xs text-white/50">Платформы (первая — основная)</label>
                                            <div className="mt-1">
                                                <PlatformSelect value={form.platforms} onChange={(p) => set("platforms", p)} />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-xs text-white/50">Языки</label>
                                            <Input
                                                value={form.languages}
                                                onChange={(e) => set("languages", e.target.value)}
                                                placeholder="Русский, English"
                                                className="bg-white/5 border-white/10 text-white mt-1"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs text-white/50">Сайт игры</label>
                                            <Input
                                                value={form.game_website}
                                                onChange={(e) => set("game_website", e.target.value)}
                                                placeholder="https://…"
                                                className="bg-white/5 border-white/10 text-white mt-1"
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-2 text-sm">
                                        <InfoRow label="Жанры" value={preview.genres.join(", ") || "—"} />
                                        <InfoRow label="Платформы" value={preview.platforms.map(p => PLATFORM_LABELS[p] ?? p).join(", ") || "—"} />
                                        <InfoRow label="Языки" value={preview.languages || "—"} />
                                        <InfoRow label="Возраст" value={preview.age || "—"} />
                                    </div>
                                )}
                            </div>

                            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-center">
                                <div className="text-3xl mb-2">🏢</div>
                                <div className="font-bold text-white text-sm">{studio.name}</div>
                                <div className="text-xs text-white/40 mt-1">Студия-разработчик</div>
                                <Link
                                    href={`/studio/${studio.tiker}`}
                                    className="mt-3 inline-block w-full rounded-md border border-white/10 py-2 text-xs text-white/70 hover:bg-white/10 transition-colors"
                                >
                                    Все игры разработчика
                                </Link>
                            </div>
                        </aside>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ───────────────────────── Вспомогательные ───────────────────────── */

function Chip({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
    return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c32178]/15 border border-[#c32178]/30 px-2.5 py-1 text-xs font-semibold text-[#e88fc0]">
            {icon}{children}
        </span>
    );
}

function InfoRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex justify-between gap-3 py-1.5 border-b border-white/5 last:border-0">
            <span className="text-white/40">{label}</span>
            <span className="text-white font-medium text-right">{value}</span>
        </div>
    );
}

function EmptyTab({ title, text }: { title: string; text: string }) {
    return (
        <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
            <div className="text-lg font-semibold text-white mb-1">{title}</div>
            <div className="text-sm text-white/40">{text}</div>
        </div>
    );
}

/** Большая кнопка «добавить баннер» — по центру пустого баннера. */
function BannerUploadButton({ onUpload }: { onUpload: (file: File) => void }) {
    const ref = useRef<HTMLInputElement>(null);
    return (
        <>
            <input
                ref={ref}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUpload(f);
                    e.target.value = "";
                }}
            />
            <button
                type="button"
                onClick={() => ref.current?.click()}
                className="absolute inset-4 z-10 flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed border-white/15 hover:border-[#c32178]/60 hover:bg-[#c32178]/5 transition-all cursor-pointer group"
            >
                <div className="h-20 w-20 rounded-full bg-[#c32178]/15 group-hover:bg-[#c32178]/25 transition-colors flex items-center justify-center">
                    <Plus className="h-10 w-10 text-[#c32178]" strokeWidth={2.5} />
                </div>
                <span className="text-sm font-medium text-white/70 group-hover:text-white transition-colors">
                    добавить баннер
                </span>
            </button>
        </>
    );
}

/** Большая кнопка «иконка» — по центру пустого места иконки. */
function IconUploadButton({ onUpload }: { onUpload: (file: File) => void }) {
    const ref = useRef<HTMLInputElement>(null);
    return (
        <>
            <input
                ref={ref}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUpload(f);
                    e.target.value = "";
                }}
            />
            <button
                type="button"
                onClick={() => ref.current?.click()}
                className="w-[120px] h-[120px] rounded-2xl border-2 border-dashed border-white/20 hover:border-[#c32178]/60 hover:bg-[#c32178]/5 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer group"
            >
                <div className="h-10 w-10 rounded-full bg-[#c32178]/15 group-hover:bg-[#c32178]/25 transition-colors flex items-center justify-center">
                    <Plus className="h-5 w-5 text-[#c32178]" strokeWidth={2.5} />
                </div>
                <span className="text-[10px] font-medium text-white/60 group-hover:text-white transition-colors">
                    иконка
                </span>
            </button>
        </>
    );
}

/** Маленькая кнопка загрузки (для уже загруженных картинок, скриншотов). */
function UploadButton({
    onUpload,
    onUploadMany,
    label,
    small,
    multiple,
    disabled,
}: {
    onUpload?: (file: File) => void;
    onUploadMany?: (files: File[]) => void;
    label: string;
    small?: boolean;
    multiple?: boolean;
    disabled?: boolean;
}) {
    const ref = useRef<HTMLInputElement>(null);
    return (
        <>
            <input
                ref={ref}
                type="file"
                accept="image/*"
                multiple={multiple}
                disabled={disabled}
                className="hidden"
                onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (multiple && onUploadMany) {
                        if (files.length) onUploadMany(files);
                    } else if (files[0] && onUpload) {
                        onUpload(files[0]);
                    }
                    e.target.value = "";
                }}
            />
            <button
                type="button"
                disabled={disabled}
                onClick={() => ref.current?.click()}
                className={cn(
                    "inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-black/50 backdrop-blur px-2.5 py-1.5 text-xs font-medium text-white hover:bg-black/70 transition-colors disabled:opacity-40 disabled:cursor-not-allowed",
                    small && "px-2 py-1"
                )}
            >
                <Upload className="h-3.5 w-3.5" />
                {label}
            </button>
        </>
    );
}