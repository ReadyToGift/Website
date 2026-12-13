<template>
    <div class="wedding-item-actions">
        <v-btn-group
            v-if="showFulfillment || websiteUrl"
            class="item-primary-actions"
            tag="fieldset"
            aria-label="Gift actions"
            border
            divided
            rounded="0"
            variant="text"
        >
            <FulfillItem
                v-if="showFulfillment"
                :item="item"
                :currency="currency"
                :instant="
                    wishlistOwner &&
                    list.spoilSurprises &&
                    !item.allowContributions &&
                    !!item.fulfillment
                "
                variant="text"
                @fulfillItem="reloadItem"
                @contributeItem="reloadItem"
                @unfulfillItem="reloadItem"
            />
            <v-menu
                v-if="
                    showFulfillment &&
                    item.allowContributions &&
                    item.contributions?.length
                "
            >
                <template #activator="{ props: activatorProps }">
                    <v-btn
                        v-bind="activatorProps"
                        :prepend-icon="mdiChevronDown"
                        :aria-label="`Show contributions for ${item.title}`"
                        variant="text"
                    >
                        {{ item.contributionCount }}
                        contributed
                    </v-btn>
                </template>
                <v-list density="compact">
                    <v-list-item
                        v-for="contribution in sortedContributions"
                        :key="contribution.id"
                        :title="`${contribution.name}: ${formatAmount(contribution.amount)}`"
                        :subtitle="formatDate(contribution.createdAt)"
                    >
                        <template #append>
                            <v-btn
                                :icon="mdiClose"
                                :aria-label="`Remove contribution from ${contribution.name}`"
                                size="small"
                                variant="text"
                                @click.stop="removeContribution(contribution)"
                            />
                        </template>
                    </v-list-item>
                </v-list>
            </v-menu>
            <v-btn
                v-if="websiteUrl"
                :href="websiteUrl"
                :prepend-icon="mdiOpenInNew"
                target="_blank"
                variant="text"
            >
                Open website
            </v-btn>
        </v-btn-group>
        <v-btn-group
            v-if="wishlistOwner && !item.communityList"
            class="item-manage-actions"
            tag="fieldset"
            aria-label="Manage gift"
            border
            divided
            rounded="0"
            variant="text"
        >
            <ModifyItem
                :currency="currency"
                :item="item"
                :list="list"
                variant="text"
                :wishlist-owner="wishlistOwner"
                :wedding-list="true"
                @editItem="reloadItem"
            />
            <DeleteItem
                :item="item"
                variant="text"
                @removeItem="reloadRegistry"
            />
        </v-btn-group>
    </div>
</template>

<script setup>
import { mdiChevronDown, mdiClose, mdiOpenInNew } from "@mdi/js";
import { computed } from "vue";
import DeleteItem from "@/components/dialogs/DeleteItem.vue";
import FulfillItem from "@/components/dialogs/FulfillItem.vue";
import ModifyItem from "@/components/dialogs/ModifyItem.vue";
import { create as createDialog } from "@/stores/dialogs";
import { handleFetch } from "@/utils/handleFetch";
import { reloadAtWeddingAnchor } from "@/utils/weddingItemAnchor";

const props = defineProps({
    currency: {
        required: true,
        type: String,
    },
    item: {
        required: true,
        type: Object,
    },
    list: {
        required: true,
        type: Object,
    },
    showFulfillment: {
        default: true,
        type: Boolean,
    },
    wishlistOwner: {
        default: false,
        type: Boolean,
    },
});

const websiteUrl = computed(() => {
    if (typeof props.item.url !== "string") return null;

    try {
        const url = new URL(props.item.url);
        return ["http:", "https:"].includes(url.protocol) ? url.href : null;
    } catch {
        return null;
    }
});
const sortedContributions = computed(() =>
    [...(props.item.contributions || [])].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    ),
);
const formatAmount = (amount) =>
    new Intl.NumberFormat("en-GB", {
        currency: props.currency,
        style: "currency",
    }).format(amount);
const formatDate = (value) =>
    value
        ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
              new Date(value),
          )
        : "";

const removeContribution = async (contribution) => {
    const confirmation = await createDialog({
        actions: [
            { action: "close", text: "Cancel" },
            { action: "close", color: "error", text: "Remove" },
        ],
        async: true,
        text: "Remove this contribution? The total will be updated for everyone.",
        title: "Remove contribution?",
        variant: "warning",
    });
    if (confirmation.action !== "Remove") return;

    const [, error] = await handleFetch("/api/content/item/fulfillment", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fulfillmentId: contribution.id }),
    });
    if (error) {
        await createDialog({
            actions: [{ action: "close", color: "primary", text: "Okay" }],
            text: error.message || "Unable to remove this contribution.",
            title: "Could not remove contribution",
            variant: "warning",
        });
        return;
    }
    reloadItem();
};

const reloadItem = () => reloadAtWeddingAnchor(props.item.id);
const reloadRegistry = () => reloadAtWeddingAnchor();
</script>

<style scoped>
.wedding-item-actions {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    justify-content: flex-end;
}

.wedding-item-actions :deep(.v-btn-group) {
    background: var(--wedding-paper, #fff);
    border-color: var(--wedding-accent, #083c62);
    box-shadow: none;
    color: var(--wedding-accent, #083c62);
    flex-wrap: wrap;
    height: auto;
}

.wedding-item-actions :deep(.v-btn) {
    font-family: var(--wedding-secondary-font, Georgia, serif);
    font-size: 0.95rem;
    letter-spacing: normal;
    padding-inline: 1rem;
    text-transform: none;
}

.wedding-item-actions :deep(.v-btn:hover),
.wedding-item-actions :deep(.v-btn:focus-visible) {
    background: var(--wedding-accent-light, #e1eef7);
}

@media (max-width: 768px) {
    .wedding-item-actions {
        justify-content: flex-start;
    }
}
</style>
