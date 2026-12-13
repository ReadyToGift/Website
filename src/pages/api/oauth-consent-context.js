import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { auth } from "@/auth.js";

const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8" },
    });

export const GET = async ({ request }) => {
    const params = new URL(request.url).searchParams;
    const nestedQuery = params.get("oauth_query");
    const signedKeys = new Set([
        "sig",
        "ba_param",
        ...params.getAll("ba_param"),
    ]);
    const signedQuery =
        nestedQuery ||
        new URLSearchParams(
            [...params].filter(([key]) => signedKeys.has(key)),
        ).toString();

    try {
        const { secret } = await auth.$context;
        if (!(await verifyOAuthQueryParams(signedQuery, secret))) {
            return json(
                { error: "This authorization request is invalid or expired." },
                400,
            );
        }

        // Use only values from the verified query. This also supports routers
        // that preserve the signed query as a single `oauth_query` parameter.
        const verifiedParams = new URLSearchParams(signedQuery);
        const clientId = verifiedParams.get("client_id");
        const redirectUri = verifiedParams.get("redirect_uri");
        if (!clientId || !redirectUri) {
            return json(
                { error: "The authorization request is incomplete." },
                400,
            );
        }

        const client = await auth.api.getOAuthClientPublic({
            query: { client_id: clientId },
            headers: request.headers,
        });
        let requestedClaims = [];
        try {
            const claims = JSON.parse(verifiedParams.get("claims") || "{}");
            requestedClaims = Object.keys(claims.userinfo || {});
        } catch {
            // The authorization endpoint validates the signed claims value.
        }
        const redirect = new URL(redirectUri);
        const clientHost = clientId.startsWith("https://")
            ? new URL(clientId).host
            : null;
        return json({
            client: {
                name: client.client_name || client.name || "An application",
                uri: client.client_uri || client.uri || null,
                terms: client.tos_uri || client.tos || null,
                policy: client.policy_uri || client.policy || null,
            },
            clientHost,
            redirectHost: redirect.host || redirect.href,
            scopes: (verifiedParams.get("scope") || "")
                .split(/\s+/)
                .filter(Boolean),
            claims: requestedClaims,
        });
    } catch (error) {
        console.error("Unable to load OAuth consent context", error);
        return json({ error: "Unable to verify this application." }, 400);
    }
};

export const prerender = false;
