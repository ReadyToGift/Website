<template>
    <div class="wedding-item-actions">
        <v-btn-group
            v-if="showFulfillment || websiteUrl"
            class="item-primary-actions"
            role="group"
            aria-label="Gift actions"
            border
            divided
            rounded="0"
            variant="text"
        >
            <FulfillItem
                v-if="showFulfillment"
                :item="item"
                :instant="wishlistOwner && list.spoilSurprises"
                variant="text"
                @fulfillItem="reloadItem"
                @unfulfillItem="reloadItem"
            />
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
            role="group"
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
import { mdiOpenInNew } from "@mdi/js";
import { computed } from "vue";
import { VBtn, VBtnGroup } from "vuetify/components";
import DeleteItem from "@/components/dialogs/DeleteItem.vue";
import FulfillItem from "@/components/dialogs/FulfillItem.vue";
import ModifyItem from "@/components/dialogs/ModifyItem.vue";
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
}

.wedding-item-actions :deep(.v-btn) {
    font-family: var(--wedding-secondary-font, Georgia, serif) !important;
    font-size: 0.95rem;
    letter-spacing: normal;
    padding-inline: 0.75rem;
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
