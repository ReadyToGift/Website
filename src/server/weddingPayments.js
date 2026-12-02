import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { lists, weddingListPurchases } from "@/schema";
import { addPublicationMonths } from "@/utils/weddingPublication";

export const recordWeddingPayment = async (event, productId) => {
    const order = event.data;
    if (order.product_id !== productId) return;

    const listId = order.metadata?.weddingListId;
    const durationMonths = Number(order.metadata?.weddingDurationMonths);
    const customerId = order.customer_id;
    const userId = order.customer?.external_id;
    if (
        !listId ||
        !customerId ||
        !userId ||
        !order.id ||
        !Number.isSafeInteger(durationMonths) ||
        durationMonths < 1
    ) {
        throw new Error("Wedding order is missing list or customer identity");
    }

    const [list] = await db.select().from(lists).where(eq(lists.id, listId));
    if (list?.type !== "wedding" || list.author !== userId) {
        throw new Error(`Wedding order ${order.id} has no matching list owner`);
    }

    const [existing] = await db
        .select({
            expiresAt: weddingListPurchases.expiresAt,
            refundedAt: weddingListPurchases.refundedAt,
        })
        .from(weddingListPurchases)
        .where(eq(weddingListPurchases.orderId, order.id));
    if (existing) {
        if (
            !existing.refundedAt &&
            (!list.publicExpiry || list.publicExpiry < existing.expiresAt)
        ) {
            await db
                .update(lists)
                .set({ private: false, publicExpiry: existing.expiresAt })
                .where(eq(lists.id, listId));
        }
        return;
    }

    const paidAt = new Date(event.timestamp);
    if (Number.isNaN(paidAt.getTime())) {
        throw new Error(`Wedding order ${order.id} has invalid payment time`);
    }
    const startsAt =
        list.publicExpiry && list.publicExpiry > paidAt
            ? list.publicExpiry
            : paidAt;
    const expiresAt = addPublicationMonths(startsAt, durationMonths);

    const inserted = await db
        .insert(weddingListPurchases)
        .values({
            orderId: order.id,
            listId,
            customerId,
            paidAt,
            startsAt,
            expiresAt,
        })
        .onConflictDoNothing()
        .returning({ orderId: weddingListPurchases.orderId });
    if (!inserted.length) return recordWeddingPayment(event, productId);

    await db
        .update(lists)
        .set({ private: false, publicExpiry: expiresAt })
        .where(eq(lists.id, listId));
};

export const recordWeddingRefund = async (event, productId) => {
    const order = event.data;
    if (order.product_id !== productId || order.status !== "refunded") return;

    const [purchase] = await db
        .select()
        .from(weddingListPurchases)
        .where(eq(weddingListPurchases.orderId, order.id));
    if (!purchase || purchase.refundedAt) return;

    const refundedAt = new Date(event.timestamp);
    await db
        .update(weddingListPurchases)
        .set({ refundedAt })
        .where(eq(weddingListPurchases.orderId, order.id));

    if (!purchase.listId) return;
    const [latest] = await db
        .select({ expiresAt: weddingListPurchases.expiresAt })
        .from(weddingListPurchases)
        .where(
            and(
                eq(weddingListPurchases.listId, purchase.listId),
                isNull(weddingListPurchases.refundedAt),
            ),
        )
        .orderBy(desc(weddingListPurchases.expiresAt))
        .limit(1);
    const [list] = await db
        .select({ private: lists.private })
        .from(lists)
        .where(eq(lists.id, purchase.listId));
    if (!list) return;
    await db
        .update(lists)
        .set({
            private: !latest || latest.expiresAt <= new Date() || list.private,
            publicExpiry: latest?.expiresAt ?? null,
        })
        .where(eq(lists.id, purchase.listId));
};
