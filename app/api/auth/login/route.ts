import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const DEV_ORIGIN = "https://dev.dustore.ru";

function randomValue(bytes = 32): string {
    return randomBytes(bytes).toString("base64url");
}

function normalizeBackurl(value: string | null): string {
    if (!value) return "/";

    try {
        const url = new URL(value, DEV_ORIGIN);

        if (url.origin !== DEV_ORIGIN) return "/";

        return url.pathname + url.search + url.hash;
    } catch {
        return "/";
    }
}

export async function GET(request: NextRequest) {
    const issuer = process.env.DUSTORE_ID_ISSUER;
    const clientId = process.env.DUSTORE_ID_CLIENT_ID;
    const redirectUri = process.env.DUSTORE_ID_REDIRECT_URI;

    if (!issuer || !clientId || !redirectUri) {
        return new NextResponse("OIDC configuration is incomplete", {
            status: 500,
        });
    }

    const state = randomValue();
    const nonce = randomValue();
    const verifier = randomValue(48);
    const backurl = normalizeBackurl(
        request.nextUrl.searchParams.get("backurl")
    );

    const challenge = createHash("sha256")
        .update(verifier)
        .digest("base64url");

    const url = new URL("/oauth/authorize", issuer);

    url.searchParams.set("response_type", "code");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("scope", "openid profile email");
    url.searchParams.set("state", state);
    url.searchParams.set("nonce", nonce);
    url.searchParams.set("code_challenge", challenge);
    url.searchParams.set("code_challenge_method", "S256");

    const response = NextResponse.redirect(url);

    const cookieOptions = {
        httpOnly: true,
        secure: true,
        sameSite: "lax" as const,
        path: "/",
        maxAge: 600,
    };

    response.cookies.set("dustore_oidc_state", state, cookieOptions);
    response.cookies.set("dustore_oidc_nonce", nonce, cookieOptions);
    response.cookies.set("dustore_oidc_verifier", verifier, cookieOptions);
    response.cookies.set(
        "dustore_oidc_backurl",
        Buffer.from(backurl).toString("base64url"),
        cookieOptions
    );

    return response;
}