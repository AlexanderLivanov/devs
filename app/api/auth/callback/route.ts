import { NextRequest, NextResponse } from "next/server";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

const DEV_ORIGIN = "https://dev.dustore.ru";

type TokenResponse = {
    access_token?: string;
    id_token?: string;
    token_type?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
};

const cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: "lax" as const,
    path: "/",
};

export async function GET(request: NextRequest) {
    const issuer = process.env.DUSTORE_ID_ISSUER;
    const clientId = process.env.DUSTORE_ID_CLIENT_ID;
    const clientSecret = process.env.DUSTORE_ID_CLIENT_SECRET;
    const redirectUri = process.env.DUSTORE_ID_REDIRECT_URI;
    const sessionSecret = process.env.DEV_SESSION_SECRET;

    if (!issuer || !clientId || !clientSecret || !redirectUri || !sessionSecret) {
        return new NextResponse("Authentication configuration is incomplete", {
            status: 500,
        });
    }

    const params = request.nextUrl.searchParams;
    const code = params.get("code");
    const returnedState = params.get("state");

    const expectedState = request.cookies.get("dustore_oidc_state")?.value;
    const expectedNonce = request.cookies.get("dustore_oidc_nonce")?.value;
    const verifier = request.cookies.get("dustore_oidc_verifier")?.value;
    const encodedBackurl = request.cookies.get("dustore_oidc_backurl")?.value;

    const clearTemporaryCookies = (response: NextResponse) => {
        for (const name of [
            "dustore_oidc_state",
            "dustore_oidc_nonce",
            "dustore_oidc_verifier",
            "dustore_oidc_backurl",
        ]) {
            response.cookies.set(name, "", {
                ...cookieOptions,
                maxAge: 0,
            });
        }

        return response;
    };

    let backurl = "/";

    if (encodedBackurl) {
        try {
            const decoded = Buffer.from(
                encodedBackurl,
                "base64url"
            ).toString("utf8");

            const target = new URL(decoded, DEV_ORIGIN);

            if (target.origin === DEV_ORIGIN) {
                backurl = target.pathname + target.search + target.hash;
            }
        } catch {
            backurl = "/";
        }
    }

    if (
        params.has("error") ||
        !code ||
        !returnedState ||
        !expectedState ||
        returnedState !== expectedState ||
        !expectedNonce ||
        !verifier
    ) {
        return clearTemporaryCookies(
            new NextResponse("OIDC authorization failed", {
                status: 400,
            })
        );
    }

    try {
        const tokenResponse = await fetch(
            new URL("/oauth/token", issuer),
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: new URLSearchParams({
                    grant_type: "authorization_code",
                    client_id: clientId,
                    client_secret: clientSecret,
                    code,
                    redirect_uri: redirectUri,
                    code_verifier: verifier,
                }),
                cache: "no-store",
            }
        );

        const responseText = await tokenResponse.text();

        let tokens: TokenResponse;

        try {
            tokens = JSON.parse(responseText) as TokenResponse;
        } catch {
            console.error(
                "[auth] Token endpoint returned invalid JSON:",
                tokenResponse.status,
                responseText.slice(0, 1000)
            );

            return clearTemporaryCookies(
                new NextResponse("Token endpoint returned invalid response", {
                    status: 502,
                })
            );
        }

        if (!tokenResponse.ok || !tokens.id_token) {
            console.error("[auth] Token endpoint rejected authorization:", {
                status: tokenResponse.status,
                error: tokens.error,
                description: tokens.error_description,
            });

            return clearTemporaryCookies(
                new NextResponse("Token exchange failed", {
                    status: 401,
                })
            );
        }

        const jwks = createRemoteJWKSet(
            new URL("/.well-known/jwks.json", issuer)
        );

        const { payload } = await jwtVerify(tokens.id_token, jwks, {
            issuer,
            audience: clientId,
            algorithms: ["RS256"],
        });

        if (
            typeof payload.sub !== "string" ||
            payload.nonce !== expectedNonce
        ) {
            return clearTemporaryCookies(
                new NextResponse("Invalid identity token", {
                    status: 401,
                })
            );
        }

        const [rows] = await pool.query(
            `SELECT id, telegram_id, username, global_role
             FROM users
             WHERE dustore_id_sub = ?
             LIMIT 1`,
            [payload.sub]
        );

        const user = (rows as Array<{
            id: number | string;
            telegram_id: number | string;
            username: string | null;
            global_role: number | string;
        }>)[0];

        if (!user) {
            return clearTemporaryCookies(
                new NextResponse(
                    "DUSTORE ID account is not linked to a Dustore account",
                    {
                        status: 403,
                    }
                )
            );
        }

        const uid = Number(user.id);
        const rawTelegramId = Number(user.telegram_id);
        const telegramId =
            Number.isSafeInteger(rawTelegramId) && rawTelegramId > 0
                ? rawTelegramId
                : null;
        const globalRole = Number(user.global_role ?? 0);

        if (
            !Number.isSafeInteger(uid) ||
            uid <= 0 ||
            !Number.isSafeInteger(globalRole)
        ) {
            return clearTemporaryCookies(
                new NextResponse("Invalid Dustore account data", {
                    status: 403,
                })
            );
        }

        const sessionToken = await new SignJWT({
            uid,
            telegram_id: telegramId,
            username: user.username,
            global_role: globalRole,
            studio_id: null,
        })
            .setProtectedHeader({ alg: "HS256" })
            .setIssuer(DEV_ORIGIN)
            .setAudience(DEV_ORIGIN)
            .setIssuedAt()
            .setExpirationTime("30d")
            .sign(new TextEncoder().encode(sessionSecret));

        const response = NextResponse.redirect(
            new URL(backurl, DEV_ORIGIN)
        );

        response.cookies.set("dustore_auth", sessionToken, {
            ...cookieOptions,
            maxAge: 60 * 60 * 24 * 30,
        });

        return clearTemporaryCookies(response);
    } catch (error) {
        console.error("[auth] OIDC callback failed", error);

        return clearTemporaryCookies(
            new NextResponse("Authentication failed", {
                status: 401,
            })
        );
    }
}