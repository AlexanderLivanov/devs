"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Check, ArrowLeft, ArrowRight, ImagePlus, Loader2 } from "lucide-react";

const STEPS = [
    { id: "name",        title: "Как назовём студию?", hint: "От 2 до 50 символов",     placeholder: "Например, Dustore Studio" },
    { id: "slug",        title: "Адрес студии",        hint: "Латиница, цифры и дефис", placeholder: "dustore-studio" },
    { id: "description", title: "Пара слов о студии",  hint: "Минимум 10 символов",     placeholder: "Мы делаем игры про..." },
    { id: "logo",        title: "Логотип",             hint: "Можно пропустить",        placeholder: "" },
    { id: "done",        title: "Студия готова!",      hint: "",                        placeholder: "" },
];

type CreatedStudio = {
    id: number;
    tiker: string;  
    subdomain: string;
    display_name: string;
    created_at: string;
};

export default function StudioWizard() {
    const router = useRouter();
    const [step, setStep] = useState(0);
    const [data, setData] = useState({
        name: "",
        slug: "",
        description: "",
        logo: null as File | null,
    });

    // Проверка slug
    const [slugChecking, setSlugChecking] = useState(false);
    const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);

    // Submit
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [created, setCreated] = useState<CreatedStudio | null>(null);

    const slugTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Slug из имени, пока не тронут вручную
    useEffect(() => {
        if (step === 1 && !data.slug && data.name) {
            const s = data.name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "");
            setData((d) => ({ ...d, slug: s }));
        }
    }, [step, data.name, data.slug]);

    // Дебаунс-проверка slug
    useEffect(() => {
        if (step !== 1) return;
        setSlugAvailable(null);
        if (!/^[a-z0-9-]{3,30}$/.test(data.slug)) return;

        if (slugTimer.current) clearTimeout(slugTimer.current);
        setSlugChecking(true);

        slugTimer.current = setTimeout(async () => {
            try {
                const res = await fetch(`/api/studio/check-subdomain?slug=${encodeURIComponent(data.slug)}`);
                const json = await res.json();
                setSlugAvailable(Boolean(json.available));
            } catch {
                setSlugAvailable(null);
            } finally {
                setSlugChecking(false);
            }
        }, 400);

        return () => {
            if (slugTimer.current) clearTimeout(slugTimer.current);
        };
    }, [step, data.slug]);

    // Валидность текущего шага
    const isValid =
        step === 0 ? data.name.trim().length >= 2 :
        step === 1 ? /^[a-z0-9-]{3,30}$/.test(data.slug) && slugAvailable === true :
        step === 2 ? data.description.trim().length >= 10 :
        step === 3 ? true :
        false;

    // Фокус
    useEffect(() => {
        const el = document.getElementById(`step-${step}`) as HTMLInputElement | HTMLTextAreaElement | null;
        el?.focus();
    }, [step]);

    const submit = async () => {
        setSubmitting(true);
        setSubmitError(null);
        try {
            const fd = new FormData();
            fd.append("display_name", data.name);
            fd.append("subdomain", data.slug);
            fd.append("description", data.description);
            if (data.logo) fd.append("logo", data.logo);

            const res = await fetch("/api/studio", { method: "POST", body: fd });
            const json = await res.json();

            if (!res.ok) {
                setSubmitError(json.error ?? "Не удалось сохранить");
                return;
            }
            setCreated(json.studio);
            setStep(4);
        } catch (e: any) {
            setSubmitError(e?.message ?? "Сетевая ошибка");
        } finally {
            setSubmitting(false);
        }
    };

    const next = () => {
        if (!isValid || submitting) return;
        if (step === 3) {
            submit();
            return;
        }
        setStep((s) => Math.min(s + 1, STEPS.length - 1));
    };

    const back = () => setStep((s) => Math.max(s - 1, 0));

    const onEnter = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && isValid && !submitting) {
            e.preventDefault();
            next();
        }
    };

    const current = STEPS[step];

    return (
        <div className="min-h-[calc(100vh-64px)] flex items-center justify-center p-6">
            <div className="w-full max-w-xl">
                {/* Прогресс */}
                <div className="mb-3 flex items-center gap-2">
                    {STEPS.slice(0, -1).map((s, i) => (
                        <div key={s.id} className="flex-1">
                            <div className={cn(
                                "h-1 rounded-full transition-colors",
                                i < step ? "bg-primary"
                                : i === step ? "bg-primary/50"
                                : "bg-muted",
                            )} />
                        </div>
                    ))}
                </div>
                <div className="mb-3 text-xs text-muted-foreground">
                    Шаг {Math.min(step + 1, STEPS.length - 1)} из {STEPS.length - 1}
                </div>

                <Card className="overflow-hidden [--card-spacing:0]">
                    <div className="p-6" onKeyDown={onEnter}>
                        <div key={step} className="animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out">
                            <h2 className="text-xl font-semibold">{current.title}</h2>
                            {current.hint && (
                                <p className="text-sm text-muted-foreground mt-1">{current.hint}</p>
                            )}

                            <div className="mt-6 space-y-3">
                                {step === 0 && (
                                    <Input
                                        id={`step-${step}`}
                                        value={data.name}
                                        onChange={(e) => setData({ ...data, name: e.target.value })}
                                        placeholder={current.placeholder}
                                        className="text-lg h-12"
                                        maxLength={50}
                                    />
                                )}

                                {step === 1 && (
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm text-muted-foreground whitespace-nowrap">
                                                dustore.app/
                                            </span>
                                            <Input
                                                id={`step-${step}`}
                                                value={data.slug}
                                                onChange={(e) =>
                                                    setData({
                                                        ...data,
                                                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                                                    })
                                                }
                                                placeholder={current.placeholder}
                                                className="h-12"
                                            />
                                        </div>
                                        {slugChecking && (
                                            <p className="text-xs text-muted-foreground">Проверяем…</p>
                                        )}
                                        {!slugChecking && slugAvailable === false && (
                                            <p className="text-xs text-red-500">Уже занят, попробуй другой</p>
                                        )}
                                        {!slugChecking && slugAvailable === true && (
                                            <p className="text-xs text-emerald-600">Свободен</p>
                                        )}
                                    </div>
                                )}

                                {step === 2 && (
                                    <div className="space-y-1">
                                        <textarea
                                            id={`step-${step}`}
                                            value={data.description}
                                            onChange={(e) => setData({ ...data, description: e.target.value })}
                                            placeholder={current.placeholder}
                                            rows={4}
                                            maxLength={300}
                                            className="w-full rounded-md border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                                        />
                                        {data.description.length > 0 && data.description.trim().length < 10 && (
                                            <p className="text-xs text-red-500">
                                                Ещё {10 - data.description.trim().length} символов
                                            </p>
                                        )}
                                    </div>
                                )}

                                {step === 3 && (
                                    <div className="space-y-3">
                                        <label className="flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed p-8 cursor-pointer hover:bg-muted/30 transition-colors">
                                            <ImagePlus className="h-8 w-8 text-muted-foreground" />
                                            <span className="text-sm text-muted-foreground">
                                                {data.logo ? data.logo.name : "Нажмите, чтобы загрузить логотип"}
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) =>
                                                    setData({ ...data, logo: e.target.files?.[0] ?? null })
                                                }
                                            />
                                        </label>
                                        {submitError && (
                                            <p className="text-xs text-red-500">{submitError}</p>
                                        )}
                                    </div>
                                )}

                                {step === 4 && created && (
                                    <div className="flex flex-col items-center gap-3 py-6 text-center">
                                        <div className="h-12 w-12 rounded-full bg-emerald-500/15 flex items-center justify-center">
                                            <Check className="h-6 w-6 text-emerald-600" />
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            Студия{" "}
                                            <span className="font-medium text-foreground">«{created.display_name}»</span>{" "}
                                            создана.
                                        </p>
                                        <div className="text-xs text-muted-foreground font-mono space-y-0.5">
                                            <div>id: {created.id}</div>
                                            <div>subdomain: {created.subdomain}</div>
                                            <div>created_at: {new Date(created.created_at).toLocaleString("ru-RU")}</div>
                                        </div>
                                        <Button
                                            onClick={() => router.push(`/studio/${created.tiker.toLowerCase()}`)}
                                            className="mt-2"
                                        >
                                            Перейти в студию
                                        </Button>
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
                                ) : step === 3 ? (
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