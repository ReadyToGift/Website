<template>
    <div class="wedding-create-item-fab" :class="{ inline }">
        <ModifyItem
            :list="list"
            :currency="list.currency"
            :wishlist-owner="true"
            :wedding-list="true"
            @newItem="handleNewItem"
        />
    </div>
    <GlobalDialogs />
</template>

<script setup>
import ModifyItem from "@/components/dialogs/ModifyItem.vue";
import GlobalDialogs from "@/components/GlobalDialogs.vue";
import { reloadAtWeddingAnchor } from "@/utils/weddingItemAnchor";

defineProps({
    inline: {
        default: false,
        type: Boolean,
    },
    list: {
        required: true,
        type: Object,
    },
});

const handleNewItem = ({ item }) => {
    reloadAtWeddingAnchor(item?.id);
};
</script>

<style scoped>
.wedding-create-item-fab {
    bottom: 1.5rem;
    position: fixed;
    right: 1.5rem;
    z-index: 5;
}

.wedding-create-item-fab.inline {
    position: static;
}

.wedding-create-item-fab.inline :deep(.v-fab) {
    background: transparent;
    box-shadow: none;
}
</style>
