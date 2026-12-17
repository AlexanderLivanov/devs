"use client";

import { Check, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export const PLATFORMS: { value: string; label: string }[] = [
    { value: "windows", label: "Windows" },
    { value: "macos",   label: "macOS" },
    { value: "linux",   label: "Linux" },
    { value: "android", label: "Android" },
    { value: "ios",     label: "iOS" },
    { value: "web",     label: "Web" },
];

export function PlatformSelect({
    value,
    onChange,
}: {
    /** первый элемент — основная платформа */
    value: string[];
    onChange: (next: string[]) => void;
}) {
    const toggle = (p: string) => {
        if (value.includes(p)) {
            onChange(value.filter((x) => x !== p));
        } else {
            onChange([...value, p]);
        }
    };

    const makePrimary = (p: string) => {
        if (!value.includes(p)) return;
        onChange([p, ...value.filter((x) => x !== p)]);
    };

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {PLATFORMS.map((p) => {
                const selected = value.includes(p.value);
                const isPrimary = selected && value[0] === p.value;

                return (
                    <div
                        key={p.value}
                        className={cn(
                            "flex items-center gap-3 p-3 rounded-md border transition-colors",
                            selected
                                ? "border-primary bg-primary/5"
                                : "hover:bg-muted/30"
                        )}
                    >
                        <button
                            type="button"
                            onClick={() => toggle(p.value)}
                            className={cn(
                                "h-5 w-5 rounded border flex items-center justify-center shrink-0",
                                selected ? "bg-primary border-primary" : "border-border"
                            )}
                        >
                            {selected && <Check className="h-3.5 w-3.5 text-white" />}
                        </button>

                        <span className="text-sm flex-1">{p.label}</span>

                        {selected && (
                            <button
                                type="button"
                                onClick={() => makePrimary(p.value)}
                                title={isPrimary ? "Основная платформа" : "Сделать основной"}
                                className={cn(
                                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                                    isPrimary
                                        ? "bg-amber-500/15 text-amber-600"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                <Star className={cn("h-3 w-3", isPrimary && "fill-amber-500 text-amber-500")} />
                                {isPrimary ? "основная" : "сделать основной"}
                            </button>
                        )}
                    </div>
                );
            })}
        </div>
    );
}