export const addWeddingFulfillments = (items, fulfillments, reveal) =>
    items.map((item) => {
        const itemFulfillments = reveal
            ? fulfillments.filter((fulfillment) => fulfillment.item === item.id)
            : [];
        const contributions = item.allowContributions
            ? itemFulfillments
                  .filter((fulfillment) => fulfillment.amount != null)
                  .map(({ id, name, amount, createdAt }) => ({
                      id,
                      name,
                      amount,
                      createdAt,
                  }))
            : [];

        return {
            ...item,
            fulfillment:
                itemFulfillments.find(
                    (fulfillment) => fulfillment.amount == null,
                ) ?? null,
            contributions,
            contributionCount: contributions.length,
            contributionTotal: contributions.reduce(
                (total, contribution) => total + contribution.amount,
                0,
            ),
        };
    });
