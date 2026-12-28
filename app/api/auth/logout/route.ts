import { NextResponse } from "next/server";

export async function GET() {
    const response = NextResponse.redirect(
        new URL("/", "https://dev.dustore.ru")
    );

    const options = {
        httpOnly: true,
        secure: true,
        sameSite: "lax" as const,
        path: "/",
        maxAge: 0,
    };

    response.cookies.set("dustore_auth", "", options);

    response.cookies.set("dustore_auth", "", {
        ...options,
        domain: ".dustore.ru",
    });

    return response;
}