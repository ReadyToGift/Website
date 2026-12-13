import { QUACKBACK_SECRET, QUACKBACK_URL } from "astro:env/server";
import { Buffer } from "node:buffer";
import { createHmac } from "node:crypto";

export const getQuackbackUrl = () => {
    if (!QUACKBACK_URL || !URL.canParse(QUACKBACK_URL)) return null;

    const url = new URL(QUACKBACK_URL);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;

    return url.origin;
};

export const quackbackSsoEnabled = Boolean(
    getQuackbackUrl() && QUACKBACK_SECRET,
);

const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");

export const signQuackbackToken = (user) => {
    const header = encode({ alg: "HS256", typ: "JWT" });
    const claims = encode({
        sub: user.id,
        email: user.email,
        email_verified: user.emailVerified === true,
        name: user.name,
        exp: Math.floor(Date.now() / 1000) + 300,
    });
    const input = `${header}.${claims}`;
    const signature = createHmac("sha256", QUACKBACK_SECRET)
        .update(input)
        .digest("base64url");

    return `${input}.${signature}`;
};
