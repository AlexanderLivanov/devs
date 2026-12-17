"use client";

import { useMemo, useRef, useState } from "react";
import { X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const GENRE_SUGGESTIONS = [
    "Action", "Adventure", "RPG", "Strategy", "Shooter", "Puzzle",
    "Horror", "Simulator", "Racing", "Sports", "Indie", "Casual",
    "MMO", "Platformer", "Fighting", "Visual Novel", "Survival",
    "Roguelike", "Metroidvania", "Sandbox",
];

export function GenreMultiSelect({
    value,
    onChange,
}: {
    value: string[];
    onChange: (next: string[]) => void;
}) {
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return GENRE_SUGGESTIONS.filter(
            (g) => !value.includes(g) && (q === "" || g.toLowerCase().includes(q))
        );
    }, [query, value]);

    const add = (g: string) => {
        const clean = g.trim();
        if (!clean) return;
        if (!value.includes(clean)) onChange([...value, clean]);
        setQuery("");
        setOpen(false);
        inputRef.current?.focus();
    };

    const remove = (g: string) => onChange(value.filter((x) => x !== g));

    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            if (filtered.length > 0 && query.trim() !== "") {
                // если ввели точное совпадение или просто Enter — добавим введённое
                const exact = GENRE_SUGGESTIONS.find(
                    (g) => g.toLowerCase() === query.trim().toLowerCase()
                );
                add(exact ?? query);
            } else if (query.trim()) {
                add(query);
            }
        }
        if (e.key === "Backspace" && query === "" && value.length > 0) {
            onChange(value.slice(0, -1));
        }
    };

    return (
        <div className="relative">
            <div
                className={cn(
                    "flex flex-wrap items-center gap-1.5 min-h-10 rounded-md border bg-background px-2 py-1.5 text-sm",
                    "focus-within:ring-2 focus-within:ring-ring"
                )}
                onClick={() => inputRef.current?.focus()}
            >
                {value.map((g) => (
                    <span
                        key={g}
                        className="inline-flex items-center gap-1 rounded-full bg-primary/15 text-primary px-2 py-0.5 text-xs font-medium"
                    >
                        {g}
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); remove(g); }}
                            className="hover:text-foreground"
                        >
                            <X className="h-3 w-3" />
                        </button>
                    </span>
                ))}

                <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setTimeout(() => setOpen(false), 150)}
                    onKeyDown={onKeyDown}
                    placeholder={value.length === 0 ? "Начните вводить жанр…" : "Добавить жанр…"}
                    className="flex-1 min-w-24 bg-transparent outline-none text-sm"
                />
            </div>

            {open && (filtered.length > 0 || query.trim() !== "") && (
                <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md max-h-60 overflow-y-auto">
                    {filtered.slice(0, 8).map((g) => (
                        <button
                            key={g}
                            type="button"
                            onMouseDown={(e) => { e.preventDefault(); add(g); }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-left hover:bg-accent"
                        >
                            <Plus className="h-3.5 w-3.5 text-muted-foreground" />
                            {g}
                        </button>
                    ))}
                    {query.trim() !== "" && !GENRE_SUGGESTIONS.some(g => g.toLowerCase() === query.trim().toLowerCase()) && (
                        <button
                            type="button"
                            onMouseDown={(e) => { e.preventDefault(); add(query); }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-left hover:bg-accent border-t"
                        >
                            <Plus className="h-3.5 w-3.5 text-muted-foreground" />
                            Добавить «{query.trim()}»
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}