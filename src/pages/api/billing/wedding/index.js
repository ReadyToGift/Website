import {
    ENABLE_BILLING,
    POLAR_ACCESS_TOKEN,
    POLAR_WEBHOOK_SECRET,
    POLAR_WEDDING_PRODUCT_ID,
} from "astro:env/server";
import { createPolar } from "@polar-sh/sdk/2026-10";
import { eq } from "drizzle-orm";
import { requireAuth } from "@/auth";
import { db } from "@/db";
import { lists } from "@/schema";
import { ensurePolarCustomer, getWeddingOffer } from "@/server/billing";

export const prerender = false;

export const GET = async () => {
    try {
        if (!ENABLE_BILLING) {
            return new Response(
                JSON.stringify({ error: "Billing is disabled" }),
                {
                    status: 404,
                    headers: { "Content-Type": "application/json" },
                },
            );
        }

        const { price, durationMonths } = await getWeddingOffer();

        return new Response(
            JSON.stringify({
                success: true,
                product: {
                    price,
                    durationMonths,
                    checkoutAvailable: Boolean(POLAR_WEBHOOK_SECRET),
                },
            }),
            {
                status: 200,
                headers: { "Content-Type": "application/json" },
            },
        );
    } catch (error) {
        if (error.message === "Wedding product ID is not configured") {
            return new Response(JSON.stringify({ error: error.message }), {
                status: 500,
                headers: { "Content-Type": "application/json" },
            });
        }

        console.error(
            `Request failed fetching wedding price: ${error.message}`,
        );
        return new Response(JSON.stringify({ error: "Request failed" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
};

export const POST = async (context) => {
    if (!ENABLE_BILLING || !POLAR_WEDDING_PRODUCT_ID) {
        return new Response(
            JSON.stringify({ message: "Wedding checkout is unavailable" }),
            {
                status: 503,
                headers: { "Content-Type": "application/json" },
            },
        );
    }
    if (!POLAR_WEBHOOK_SECRET) {
        return new Response(
            JSON.stringify({
                message:
                    "Wedding checkout needs POLAR_WEBHOOK_SECRET configured",
            }),
            {
                status: 503,
                headers: { "Content-Type": "application/json" },
            },
        );
    }

    const { unauthorizedResponse, user } = requireAuth(context);
    if (unauthorizedResponse) return unauthorizedResponse;

    try {
        const { listId } = await context.request.json();
        if (typeof listId !== "string" || !listId) {
            return new Response(
                JSON.stringify({ message: "Invalid list ID" }),
                {
                    status: 400,
                },
            );
        }

        const [list] = await db
            .select()
            .from(lists)
            .where(eq(lists.id, listId));
        if (
            !list ||
            list.author !== user.id ||
            list.type !== "wedding" ||
            !list.shortUrl
        ) {
            return new Response(
                JSON.stringify({ message: "Wedding list not found" }),
                {
                    status: 404,
                },
            );
        }

        const { durationMonths } = await getWeddingOffer();

        const customer = await ensurePolarCustomer({ user });
        const polar = createPolar({ accessToken: POLAR_ACCESS_TOKEN });
        const listUrl = new URL(
            `/wedding/${encodeURIComponent(list.shortUrl)}`,
            context.url.origin,
        );
        const successUrl = new URL(listUrl);
        successUrl.searchParams.set("payment", "success");
        successUrl.searchParams.set(
            "previousExpiry",
            String(list.publicExpiry?.getTime() ?? 0),
        );
        const checkout = await polar.checkouts.create({
            products: [POLAR_WEDDING_PRODUCT_ID],
            customer_id: customer.id,
            metadata: {
                weddingListId: list.id,
                weddingDurationMonths: durationMonths,
            },
            success_url: successUrl.href,
            return_url: listUrl.href,
        });

        return new Response(JSON.stringify({ url: checkout.url }), {
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        console.error("Failed to create wedding checkout", error);
        return new Response(
            JSON.stringify({ message: "Unable to start checkout" }),
            {
                status: 500,
                headers: { "Content-Type": "application/json" },
            },
        );
    }
};
