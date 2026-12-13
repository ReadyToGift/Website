export const isListPublic = (list, now = new Date()) => {
    if (list.private) return false;
    if (list.type !== "wedding") return true;
    return Boolean(
        list.publicExpiry &&
            new Date(list.publicExpiry).getTime() > now.getTime(),
    );
};

// Calendar months, clamped to the last day of the target month.
export const parseWeddingDurationMonths = (productName) => {
    const match = productName?.match(/\(\s*(\d+)\s+months?\s*\)\s*$/i);
    if (!match) return null;
    const months = Number(match[1]);
    return Number.isSafeInteger(months) && months > 0 ? months : null;
};

export const addPublicationMonths = (date, months) => {
    if (!Number.isSafeInteger(months) || months < 1) {
        throw new Error(
            "Publication duration must be a positive number of months",
        );
    }
    const result = new Date(date);
    const day = result.getUTCDate();
    result.setUTCDate(1);
    result.setUTCMonth(result.getUTCMonth() + months);
    const lastDay = new Date(
        Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
    ).getUTCDate();
    result.setUTCDate(Math.min(day, lastDay));
    if (Number.isNaN(result.getTime())) {
        throw new Error(
            "Publication expiry is outside the supported date range",
        );
    }
    return result;
};

// Rebuild the paid timeline after a refund. Each purchase keeps its original
// number of calendar months, while later purchases move forward to fill the
// period that was refunded.
export const scheduleWeddingPurchases = (purchases) => {
    const sorted = [...purchases].sort(
        (a, b) =>
            new Date(a.paidAt) - new Date(b.paidAt) ||
            a.orderId.localeCompare(b.orderId),
    );
    let previousExpiry = null;
    return sorted.map((purchase) => {
        const originalStart = new Date(purchase.startsAt);
        const originalExpiry = new Date(purchase.expiresAt);
        const durationMonths =
            (originalExpiry.getUTCFullYear() - originalStart.getUTCFullYear()) *
                12 +
            originalExpiry.getUTCMonth() -
            originalStart.getUTCMonth();
        const paidAt = new Date(purchase.paidAt);
        const startsAt =
            previousExpiry && previousExpiry > paidAt ? previousExpiry : paidAt;
        const expiresAt = addPublicationMonths(startsAt, durationMonths);
        previousExpiry = expiresAt;
        return { orderId: purchase.orderId, startsAt, expiresAt };
    });
};
