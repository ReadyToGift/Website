<template>
    <EditList v-if="canManage" :list="list" compact @updateList="handleUpdate" />
    <v-btn
        class="wedding-share-button"
        :class="{ 'is-standalone': !canManage }"
        :prepend-icon="mdiShare"
        rounded="0"
        variant="text"
        @click="copyListURL"
    >
        Share list
    </v-btn>
    <DeleteList v-if="canManage" :list="list" compact />

    <v-snackbar
        v-model="shareSnackbarOpen"
        color="primary"
        rounded="pill"
        :timeout="2000"
        text="Link copied to clipboard"
    />
</template>

<script setup>
import { mdiShare } from "@mdi/js";
import { ref } from "vue";
import DeleteList from "@/components/dialogs/DeleteList.vue";
import EditList from "@/components/dialogs/EditList.vue";

defineProps({
    canManage: {
        default: false,
        type: Boolean,
    },
    list: {
        required: true,
        type: Object,
    },
});

const shareSnackbarOpen = ref(false);

const copyListURL = async () => {
    const listURL = new URL(window.location.href);
    listURL.hash = "";

    if (navigator.share) {
        try {
            await navigator.share({ url: listURL.href });
            return;
        } catch (error) {
            if (error?.name === "AbortError") return;
        }
    }

    await navigator.clipboard.writeText(listURL.href);
    shareSnackbarOpen.value = true;
};

const handleUpdate = ({ list: updatedList }) => {
    if (updatedList?.shortUrl) {
        window.location.assign(
            `/wedding/${encodeURIComponent(updatedList.shortUrl)}`,
        );
    } else {
        window.location.reload();
    }
};
</script>

<style scoped>
.wedding-share-button.is-standalone {
    background: var(--wedding-paper, #fff);
    border: 1px solid var(--wedding-accent, #083c62);
    color: var(--wedding-accent, #083c62);
    font-size: 0.95rem;
    letter-spacing: normal;
    min-height: 3rem;
    text-transform: none;
}
.wedding-share-button.is-standalone:hover,
.wedding-share-button.is-standalone:focus-visible {
    background: var(--wedding-accent-light, #e1eef7);
}
</style>
