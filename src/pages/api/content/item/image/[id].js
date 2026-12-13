import { eq } from "drizzle-orm";
import { db } from "@/db";
import { items, lists } from "@/schema";
import { bucket } from "@/storage";
import { isListPublic } from "@/utils/weddingPublication";

export const prerender = false;

export const GET = async ({ params, locals }) => {
    if (!params.id) return new Response(null, { status: 404 });

    const [list] = await db
        .select({
            author: lists.author,
            private: lists.private,
            type: lists.type,
            publicExpiry: lists.publicExpiry,
        })
        .from(items)
        .innerJoin(lists, eq(lists.id, items.list))
        .where(eq(items.imageID, params.id));
    if (!list) return new Response(null, { status: 404 });

    if (
        list.type === "wedding" &&
        !isListPublic(list) &&
        list.author !== locals.user?.id
    ) {
        return new Response(null, { status: 404 });
    }

    const file = await bucket.get(params.id);
    if (!file) return new Response(null, { status: 404 });

    return new Response(file.body, {
        headers: {
            "Content-Type":
                file.httpMetadata?.contentType ?? "application/octet-stream",
            "Content-Length": String(file.size),
            "Content-Security-Policy": "sandbox; default-src 'none'",
            "X-Content-Type-Options": "nosniff",
        },
    });
};
