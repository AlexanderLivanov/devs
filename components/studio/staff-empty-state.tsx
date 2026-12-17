"use client";

import EmptyState from "@/components/shadcn-space/blocks/empty-state-02/empty-state";
import { Plus, Copy, Search } from "lucide-react";

export function StaffEmptyState({
    inviteLink,
    bringinUrl,
}: {
    inviteLink: string;
    bringinUrl: string;
}) {
    return (
        <EmptyState
            title="Пригласите команду в студию"
            description="Добавьте сотрудников — разработчиков, дизайнеров, модераторов. Они получат доступ к проектам студии и смогут работать вместе. Пригласите по email, поделитесь ссылкой или найдите специалистов на Bringin."
            inviteLink={inviteLink}
            primaryAction={{
                label: "Пригласить сотрудника",
                icon: <Plus className="size-4" />,
            }}
            secondaryAction={{
                label: "Скопировать ссылку",
                icon: <Copy className="size-4" />,
            }}
            tertiaryAction={{
                label: "Найти на Bringin",
                icon: <Search className="size-4" />,
                onClick: () => {
                    window.open(bringinUrl, "_blank", "noopener,noreferrer");
                },
            }}
        />
    );
}