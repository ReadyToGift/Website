import { isOAuthAdmin, jsonResponse } from "@/server/oauth-admin";

export const GET = ({ locals }) =>
    jsonResponse({ isOAuthAdmin: isOAuthAdmin(locals.user) });

export const prerender = false;
