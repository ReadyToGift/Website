import { and, eq, like } from "drizzle-orm";
import { db } from "@/db";
import { lists } from "@/schema";
import { bucket } from "@/storage";
import { isListPublic } from "@/utils/weddingPublication";

export const prerender = false;

export const GET = async ({ params, locals }) => {
    if (!params.id) return new Response(null, { status: 404 });

    const imageUrl = `/api/content/wedding/image/${params.id}`;
    const matchingLists = await db
        .select({
            author: lists.author,
            private: lists.private,
            type: lists.type,
            publicExpiry: lists.publicExpiry,
            weddingSections: lists.weddingSections,
        })
        .from(lists)
        .where(
            and(
                eq(lists.type, "wedding"),
                like(lists.weddingSections, `%${params.id}%`),
            ),
        );
    const referencedLists = matchingLists.filter((list) =>
        (list.weddingSections || []).some(
            (section) =>
                section.imageUrl === imageUrl ||
                section.images?.some((image) => image.imageUrl === imageUrl),
        ),
    );
    if (
        !referencedLists.some(
            (list) => isListPublic(list) || list.author === locals.user?.id,
        )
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
