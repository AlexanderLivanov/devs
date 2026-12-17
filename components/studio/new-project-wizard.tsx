"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Check, ArrowLeft, ArrowRight, ImagePlus, Loader2 } from "lucide-react";
import { GenreMultiSelect } from "@/components/studio/genre-multi-select";
import { PlatformSelect } from "@/components/studio/platform-select";

const AGE_RATINGS = ["0+", "6+", "12+", "16+", "18+"];

const STEPS = [
    { id: "name-genre", title: "Основное",         hint: "Название и жанры игры" },
    { id: "platforms",  title: "Платформы",        hint: "Отметьте платформы; первая выбранная — основная" },
    { id: "short",      title: "Краткое описание", hint: "Одно-два предложения" },
    { id: "description",title: "Описание",         hint: "Подробно о игре" },
    { id: "price-age",  title: "Цена и возраст",   hint: "Сколько стоит и для кого" },
    { id: "cover",      title: "Обложка",          hint: "Можно пропустить" },
    { id: "done",       title: "Проект создан",    hint: "" },
];

type CreatedGame = { id: number; name: string; status: string };

export default function NewProjectWizard({
    studioId,
    studioTiker,
    studioName,
}: {
    studioId: number;
    studioTiker: string;
    studioName: string;
}) {
    const router = useRouter();
    const [step, setStep] = useState(0);
    const [data, setData] = useState({
        name: "",
        genres: [] as string[],
        platforms: [] as string[],
        short_description: "",
        description: "",
        price: "0",
        age_rating: "0+",
        cover: null as File | null,
    });

    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [created, setCreated] = useState<CreatedGame | null>(null);

    const isValid = (() => {
        switch (step) {
            case 0: return data.name.trim().length >= 2 && data.genres.length > 0;
            case 1: return data.platforms.length > 0;
            case 2: return data.short_description.trim().length >= 10;
            case 3: return data.description.trim().length >= 20;
            case 4: {
                const p = Number(data.price);
                return !isNaN(p) && p >= 0 && AGE_RATINGS.includes(data.age_rating);
            }
            case 5: return true;
            default: return false;
        }
    })();

    useEffect(() => {
        const el = document.getElementById(`step-${step}`) as HTMLInputElement | HTMLTextAreaElement | null;
        el?.focus();
    }, [step]);

    const next = () => {
        if (!isValid || submitting) return;
        if (step === 5) { submit(); return; }
        setStep((s) => Math.min(s + 1, STEPS.length - 1));
    };
    const back = () => setStep((s) => Math.max(s - 1, 0));

    const onEnter = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && isValid && !submitting) {
            e.preventDefault();
            next();
        }
    };

    const submit = async () => {
        setSubmitting(true);
        setSubmitError(null);
        try {
            const fd = new FormData();
            fd.append("studio_id", String(studioId));
            fd.append("name", data.name);
            fd.append("genre", data.genres.join(", "));
            fd.append("platforms", data.platforms.join(","));
            fd.append("short_description", data.short_description);
            fd.append("description", data.description);
            fd.append("price", data.price);
            fd.append("age_rating", data.age_rating);
            if (data.cover) fd.append("cover", data.cover);

            const res = await fetch("/api/game", { method: "POST", body: fd });
            const json = await res.json();
            if (!res.ok) { setSubmitError(json.error ?? "Не удалось создать проект"); return; }

            setCreated(json.game);
            setStep(6);
            // редирект на страницу редактирования
            router.push(`/studio/${studioTiker}/games/${json.game.id}/edit`);
        } catch (e: any) {
            setSubmitError(e?.message ?? "Сетевая ошибка");
        } finally {
            setSubmitting(false);
        }
    };

    const current = STEPS[step];

    return (
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
            <div className="w-full max-w-xl">
                <div className="mb-3 flex items-center gap-2">
                    {STEPS.slice(0, -1).map((s, i) => (
                        <div key={s.id} className="flex-1">
                            <div className={cn(
                                "h-1 rounded-full transition-colors",
                                i < step ? "bg-primary" : i === step ? "bg-primary/50" : "bg-muted",
                            )} />
                        </div>
                    ))}
                </div>
                <div className="mb-3 text-xs text-muted-foreground flex items-center justify-between">
                    <span>Шаг {Math.min(step + 1, STEPS.length - 1)} из {STEPS.length - 1}</span>
                    <span>Студия: {studioName}</span>
                </div>

                <Card className="overflow-hidden [--card-spacing:0]">
                    <div className="p-6" onKeyDown={onEnter}>
                        <div key={step} className="animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out">
                            <h2 className="text-xl font-semibold">{current.title}</h2>
                            {current.hint && <p className="text-sm text-muted-foreground mt-1">{current.hint}</p>}

                            <div className="mt-6 space-y-3">
                                {step === 0 && (
                                    <>
                                        <Input
                                            id={`step-${step}`}
                                            value={data.name}
                                            onChange={(e) => setData({ ...data, name: e.target.value })}
                                            placeholder="Название игры"
                                            className="text-lg h-12"
                                            maxLength={100}
                                        />
                                        <GenreMultiSelect
                                            value={data.genres}
                                            onChange={(genres) => setData({ ...data, genres })}
                                        />
                                    </>
                                )}

                                {step === 1 && (
                                    <PlatformSelect
                                        value={data.platforms}
                                        onChange={(platforms) => setData({ ...data, platforms })}
                                    />
                                )}

                                {step === 2 && (
                                    <div className="space-y-1">
                                        <textarea
                                            id={`step-${step}`}
                                            value={data.short_description}
                                            onChange={(e) => setData({ ...data, short_description: e.target.value })}
                                            placeholder="Краткое описание (10–200 символов)"
                                            rows={3}
                                            maxLength={200}
                                            className="w-full rounded-md border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                                        />
                                        {data.short_description.length > 0 && data.short_description.trim().length < 10 && (
                                            <p className="text-xs text-red-500">
                                                Ещё {10 - data.short_description.trim().length} символов
                                            </p>
                                        )}
                                    </div>
                                )}

                                {step === 3 && (
                                    <div className="space-y-1">
                                        <textarea
                                            id={`step-${step}`}
                                            value={data.description}
                                            onChange={(e) => setData({ ...data, description: e.target.value })}
                                            placeholder="Полное описание игры (минимум 20 символов)"
                                            rows={8}
                                            maxLength={5000}
                                            className="w-full rounded-md border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                                        />
                                        {data.description.length > 0 && data.description.trim().length < 20 && (
                                            <p className="text-xs text-red-500">
                                                Ещё {20 - data.description.trim().length} символов
                                            </p>
                                        )}
                                    </div>
                                )}

                                {step === 4 && (
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                            <label className="text-xs text-muted-foreground">Цена (₽, 0 = бесплатно)</label>
                                            <Input
                                                id={`step-${step}`}
                                                type="number"
                                                value={data.price}
                                                onChange={(e) => setData({ ...data, price: e.target.value })}
                                                min="0"
                                                step="1"
                                                className="h-12"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs text-muted-foreground">Возрастной рейтинг</label>
                                            <select
                                                value={data.age_rating}
                                                onChange={(e) => setData({ ...data, age_rating: e.target.value })}
                                                className="w-full h-12 rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                            >
                                                {AGE_RATINGS.map((r) => <option key={r} value={r}>{r}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                )}

                                {step === 5 && (
                                    <div className="space-y-3">
                                        <label className="flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed p-8 cursor-pointer hover:bg-muted/30 transition-colors">
                                            <ImagePlus className="h-8 w-8 text-muted-foreground" />
                                            <span className="text-sm text-muted-foreground">
                                                {data.cover ? data.cover.name : "Нажмите, чтобы загрузить обложку"}
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) => setData({ ...data, cover: e.target.files?.[0] ?? null })}
                                            />
                                        </label>
                                        {submitError && <p className="text-xs text-red-500">{submitError}</p>}
                                    </div>
                                )}

                                {step === 6 && created && (
                                    <div className="flex flex-col items-center gap-3 py-6 text-center">
                                        <div className="h-12 w-12 rounded-full bg-emerald-500/15 flex items-center justify-center">
                                            <Check className="h-6 w-6 text-emerald-600" />
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            Проект <span className="font-medium text-foreground">«{created.name}»</span> создан.
                                        </p>
                                        <p className="text-xs text-muted-foreground">Переходим в редактор…</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {step < STEPS.length - 1 && (
                        <div className="flex items-center justify-between border-t border-border px-6 py-4">
                            <Button variant="ghost" size="sm" onClick={back} disabled={step === 0 || submitting}>
                                <ArrowLeft className="h-4 w-4 mr-1" /> Назад
                            </Button>
                            <Button size="sm" onClick={next} disabled={!isValid || submitting}>
                                {submitting ? (
                                    <>Сохраняем… <Loader2 className="h-4 w-4 ml-1 animate-spin" /></>
                                ) : step === 5 ? (
                                    <>Создать <Check className="h-4 w-4 ml-1" /></>
                                ) : (
                                    <>Далее <ArrowRight className="h-4 w-4 ml-1" /></>
                                )}
                            </Button>
                        </div>
                    )}
                </Card>
            </div>
        </div>
    );
}