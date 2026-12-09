import { quackbackSsoEnabled, signQuackbackToken } from "@/server/quackback";

export const prerender = false;

const headers = { "Cache-Control": "no-store" };

export const POST = ({ locals: { user } }) => {
    if (!quackbackSsoEnabled)
        return new Response(null, { status: 404, headers });
    if (!user) return new Response(null, { status: 401, headers });
    if (!user.emailVerified)
        return new Response(null, { status: 403, headers });

    return Response.json({ ssoToken: signQuackbackToken(user) }, { headers });
};
