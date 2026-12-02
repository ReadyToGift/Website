import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { fulfillments, items, lists } from "@/schema";
import { MAX_TEXT_LENGTHS, sanitizeText } from "@/utils/validation";
import { isListPublic } from "@/utils/weddingPublication";

export const prerender = false;

const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
    });

const getItem = async (itemId) => {
    const [item] = await db
        .select({
            id: items.id,
            price: items.price,
            allowContributions: items.allowContributions,
            communityList: items.communityList,
            listAuthor: lists.author,
            listPrivate: lists.private,
            listType: lists.type,
            publicExpiry: lists.publicExpiry,
            spoilSurprises: lists.spoilSurprises,
        })
        .from(items)
        .leftJoin(lists, eq(lists.id, items.list))
        .where(eq(items.id, itemId));
    return item;
};

export const POST = async (context) => {
    try {
        const user = context.locals.user;
        const { itemId, name, amount } = await context.request.json();
        if (!itemId || typeof itemId !== "string") {
            return json({ message: "Invalid item ID" }, 400);
        }
        if (
            name != null &&
            (typeof name !== "string" ||
                sanitizeText(name, MAX_TEXT_LENGTHS.fulfillmentName) === null)
        )
            return json({ message: "Invalid name" }, 400);

        const item = await getItem(itemId);
        if (!item) return json({ message: "Item not found" }, 404);
        if (item.communityList) {
            return json(
                { message: "Community items cannot be fulfilled" },
                400,
            );
        }
        if (
            !isListPublic({
                private: item.listPrivate,
                type: item.listType,
                publicExpiry: item.publicExpiry,
            }) &&
            (!user || item.listAuthor !== user.id)
        ) {
            return json({ message: "Unauthorized" }, 403);
        }
        if (user && item.listAuthor === user.id && !item.spoilSurprises) {
            return json(
                {
                    message:
                        "List owners can only fulfill their own items when Spoil surprises is enabled",
                },
                403,
            );
        }

        const isContribution = amount != null;
        if (
            isContribution &&
            !sanitizeText(name, MAX_TEXT_LENGTHS.fulfillmentName)
        ) {
            return json({ message: "Enter your name" }, 400);
        }
        if (
            isContribution &&
            (typeof amount !== "number" ||
                !Number.isFinite(amount) ||
                amount <= 0 ||
                Math.round(amount * 100) !== amount * 100)
        ) {
            return json({ message: "Enter a valid contribution amount" }, 400);
        }
        if (isContribution && !item.allowContributions) {
            return json(
                { message: "Contributions are disabled for this item" },
                403,
            );
        }

        const [existingFulfillment] = await db
            .select({ id: fulfillments.id })
            .from(fulfillments)
            .where(
                and(eq(fulfillments.item, itemId), isNull(fulfillments.amount)),
            );
        if (existingFulfillment) {
            return json(
                {
                    message:
                        "This item is already fulfilled. Please refresh the page.",
                },
                409,
            );
        }

        const [fulfillment] = await db
            .insert(fulfillments)
            .values({
                item: itemId,
                name: sanitizeText(
                    name || "",
                    MAX_TEXT_LENGTHS.fulfillmentName,
                ),
                amount: isContribution ? Math.round(amount * 100) / 100 : null,
            })
            .returning();

        if (isContribution) {
            const contributionRows = await db
                .select({ amount: fulfillments.amount })
                .from(fulfillments)
                .where(eq(fulfillments.item, itemId));
            return json({
                contribution: fulfillment,
                contributionTotal: contributionRows.reduce(
                    (total, row) => total + (row.amount || 0),
                    0,
                ),
                contributionCount: contributionRows.filter(
                    (row) => row.amount != null,
                ).length,
            });
        }

        return json({ fulfillment });
    } catch (error) {
        console.error(error);
        if (error.message?.includes("UNIQUE constraint failed")) {
            return json(
                {
                    message:
                        "This item was just fulfilled. Please refresh the page.",
                },
                409,
            );
        }
        return json({ message: "Internal server error" }, 500);
    }
};

export const DELETE = async (context) => {
    try {
        const user = context.locals.user;
        const { fulfillmentId, itemId } = await context.request.json();
        let fulfillment;

        if (fulfillmentId) {
            [fulfillment] = await db
                .select({
                    id: fulfillments.id,
                    itemId: fulfillments.item,
                    amount: fulfillments.amount,
                    listAuthor: lists.author,
                    listPrivate: lists.private,
                    listType: lists.type,
                    publicExpiry: lists.publicExpiry,
                })
                .from(fulfillments)
                .leftJoin(items, eq(items.id, fulfillments.item))
                .leftJoin(lists, eq(lists.id, items.list))
                .where(eq(fulfillments.id, fulfillmentId));
        } else if (itemId) {
            [fulfillment] = await db
                .select({
                    id: fulfillments.id,
                    itemId: fulfillments.item,
                    amount: fulfillments.amount,
                    listAuthor: lists.author,
                    listPrivate: lists.private,
                    listType: lists.type,
                    publicExpiry: lists.publicExpiry,
                })
                .from(fulfillments)
                .leftJoin(items, eq(items.id, fulfillments.item))
                .leftJoin(lists, eq(lists.id, items.list))
                .where(
                    and(
                        eq(fulfillments.item, itemId),
                        isNull(fulfillments.amount),
                    ),
                );
        }

        if (!fulfillment)
            return json({ message: "Fulfillment not found" }, 404);
        if (
            !isListPublic({
                private: fulfillment.listPrivate,
                type: fulfillment.listType,
                publicExpiry: fulfillment.publicExpiry,
            }) &&
            (!user || fulfillment.listAuthor !== user.id)
        ) {
            return json({ message: "Unauthorized" }, 403);
        }
        await db
            .delete(fulfillments)
            .where(eq(fulfillments.id, fulfillment.id));

        return json({
            message:
                fulfillment.amount == null
                    ? "Item unfulfilled successfully"
                    : "Contribution removed successfully",
            itemId: fulfillment.itemId,
            contribution: fulfillment.amount != null,
        });
    } catch (error) {
        console.error(error);
        return json({ message: "Internal server error" }, 500);
    }
};
