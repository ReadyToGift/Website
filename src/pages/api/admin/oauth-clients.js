import { auth } from "@/auth.js";
import { isOAuthAdmin, jsonResponse } from "@/server/oauth-admin";

const readOAuthAdmin = (context) => {
    if (!context.locals.user)
        return jsonResponse({ error: "Sign in required." }, 401);
    if (!isOAuthAdmin(context.locals.user)) {
        return jsonResponse({ error: "Admin access required." }, 403);
    }
    return null;
};

export const GET = async (context) => {
    const denied = readOAuthAdmin(context);
    if (denied) return denied;

    try {
        const clients = await auth.api.getOAuthClients({
            headers: context.request.headers,
        });
        return jsonResponse({
            clients: (clients || []).map((client) => ({
                clientId: client.client_id,
                name: client.client_name || "Unnamed application",
                redirectUris: client.redirect_uris || [],
                scopes: client.scope || "",
            })),
        });
    } catch (error) {
        console.error("Unable to list OAuth clients", error);
        return jsonResponse({ error: "Unable to load OAuth clients." }, 500);
    }
};

export const POST = async (context) => {
    const denied = readOAuthAdmin(context);
    if (denied) return denied;

    const origin = context.request.headers.get("origin");
    if (!origin || origin !== new URL(context.request.url).origin) {
        return jsonResponse({ error: "Invalid request origin." }, 403);
    }

    let body;
    try {
        body = await context.request.json();
    } catch {
        return jsonResponse({ error: "Invalid request body." }, 400);
    }

    const clientName =
        typeof body.client_name === "string" ? body.client_name.trim() : "";
    const redirectUri =
        typeof body.redirect_uri === "string" ? body.redirect_uri.trim() : "";
    if (!clientName || !redirectUri) {
        return jsonResponse(
            { error: "Enter an application name and redirect URI." },
            400,
        );
    }

    try {
        const client = await auth.api.adminCreateOAuthClient({
            headers: context.request.headers,
            body: {
                client_name: clientName,
                redirect_uris: [redirectUri],
                token_endpoint_auth_method: "client_secret_basic",
                application_type: "web",
                grant_types: ["authorization_code", "refresh_token"],
                response_types: ["code"],
                scope: "openid profile email",
                require_pkce: true,
            },
        });

        return jsonResponse({ client }, 201);
    } catch (error) {
        console.error("Unable to create OAuth client", error);
        return jsonResponse(
            { error: error.message || "Unable to create OAuth client." },
            400,
        );
    }
};

export const prerender = false;
