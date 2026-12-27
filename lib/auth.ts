import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { pool } from "@/lib/db";

const COOKIE_NAME = "dustore_auth";

export type CurrentUser = {
    uid: number;
    telegramId: number | null;
    username: string | null;
    globalRole: number;
    studioId: number | null;
};

type JwtPayload = {
    uid?: number;
    telegram_id?: number | null;
    username?: string | null;
    global_role?: number;
    studio_id?: number | null;
};

function parseUser(payload: JwtPayload): CurrentUser | null {
    const uid = Number(payload.uid);

    if (!Number.isSafeInteger(uid) || uid <= 0) {
        return null;
    }

    return {
        uid,
        telegramId:
            payload.telegram_id != null
                ? Number(payload.telegram_id)
                : null,
        username: payload.username ?? null,
        globalRole: Number(payload.global_role ?? 0),
        studioId:
            payload.studio_id != null
                ? Number(payload.studio_id)
                : null,
    };
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
    const c = await cookies();
    const token = c.get(COOKIE_NAME)?.value;

    if (!token) return null;

    if (process.env.DEV_SESSION_SECRET) {
        try {
            const secret = new TextEncoder().encode(
                process.env.DEV_SESSION_SECRET
            );

            const { payload } = await jwtVerify(token, secret, {
                issuer: "https://dev.dustore.ru",
                audience: "https://dev.dustore.ru",
                algorithms: ["HS256"],
            });

            return parseUser(payload as JwtPayload);
        } catch {
        }
    }

    if (process.env.DUSTORE_JWT_SECRET) {
        try {
            const secret = new TextEncoder().encode(
                process.env.DUSTORE_JWT_SECRET
            );

            const { payload } = await jwtVerify(token, secret, {
                issuer: "dustore.ru",
                algorithms: ["HS256"],
            });

            return parseUser(payload as JwtPayload);
        } catch {
        }
    }

    return null;
}

export async function getCurrentTelegramId(): Promise<number | null> {
    const user = await getCurrentUser();

    if (!user) return null;

    if (user.telegramId !== null) {
        return user.telegramId;
    }

    try {
        const [rows] = await pool.query(
            "SELECT telegram_id FROM users WHERE id = ? LIMIT 1",
            [user.uid]
        );

        const tg = (rows as Array<{ telegram_id: string }>)[0]?.telegram_id;

        if (!tg) return null;

        const n = Number(tg);

        return Number.isSafeInteger(n) && n > 0 ? n : null;
    } catch {
        return null;
    }
}