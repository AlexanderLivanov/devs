import { Lock, ArrowLeft } from "lucide-react";
import Link from "next/link";

export function NoAccess({
    title,
    text,
    backHref = "/",
}: {
    title: string;
    text: string;
    backHref?: string;
}) {
    return (
        <div className="flex min-h-[calc(100vh-64px)] items-center justify-center p-6">
            <div className="max-w-md w-full rounded-lg border bg-card p-8 text-center">
                <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-red-500/15 flex items-center justify-center">
                    <Lock className="h-6 w-6 text-red-600" />
                </div>
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="text-sm text-muted-foreground mt-1">{text}</p>
                <Link
                    href={backHref}
                    className="inline-flex items-center gap-1.5 mt-6 text-sm text-primary hover:underline"
                >
                    <ArrowLeft className="h-4 w-4" /> К моей студии
                </Link>
            </div>
        </div>
    );
}