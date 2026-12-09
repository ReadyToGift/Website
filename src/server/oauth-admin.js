import { OAUTH_ADMIN_EMAILS } from "astro:env/server";

const adminEmails = new Set(
    (OAUTH_ADMIN_EMAILS || "")
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
);

export const isOAuthAdmin = (user) =>
    Boolean(
        user?.emailVerified &&
            user.email &&
            adminEmails.has(user.email.trim().toLowerCase()),
    );

export const jsonResponse = (body, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: {
            "Cache-Control": "no-store",
            "Content-Type": "application/json; charset=utf-8",
        },
    });
