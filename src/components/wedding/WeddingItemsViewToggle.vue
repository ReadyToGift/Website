<template>
    <v-btn-group
        class="view-toggle"
        role="group"
        aria-label="Registry layout"
        border
        divided
        rounded="0"
        variant="text"
    >
        <v-btn
            :class="{ 'is-selected': mode === 'line' }"
            :aria-pressed="mode === 'line'"
            aria-label="List view"
            :prepend-icon="mdiViewList"
            rounded="0"
            @click="mode = 'line'"
        >
            List
        </v-btn>
        <v-btn
            :class="{ 'is-selected': mode === 'grid' }"
            :aria-pressed="mode === 'grid'"
            aria-label="Grid view"
            :prepend-icon="mdiViewGrid"
            rounded="0"
            @click="mode = 'grid'"
        >
            Grid
        </v-btn>
    </v-btn-group>
</template>

<script setup>
import { mdiViewGrid, mdiViewList } from "@mdi/js";
import { onMounted, ref, watch } from "vue";
import { VBtn, VBtnGroup } from "vuetify/components";

const storageKey = "wedding-items-view";
const mode = ref("line");

const applyMode = (value) => {
    document.documentElement.dataset.weddingItemsView = value;
};

onMounted(() => {
    let savedMode;
    try {
        savedMode = window.localStorage.getItem(storageKey);
    } catch {}
    if (savedMode === "grid" || savedMode === "line") mode.value = savedMode;
    applyMode(mode.value);
});

watch(mode, (value) => {
    try {
        window.localStorage.setItem(storageKey, value);
    } catch {}
    applyMode(value);
});
</script>

<style scoped>
.view-toggle {
    background: var(--wedding-paper, #fff);
    border-color: var(--wedding-accent, #083c62);
    box-shadow: none;
}

.view-toggle :deep(.v-btn) {
    color: var(--wedding-accent, #083c62);
    font-family: var(--wedding-secondary-font, Georgia, serif);
    font-size: 0.95rem;
    min-width: 5.5rem;
    padding-inline: 0.75rem;
    text-transform: none;
}

.view-toggle :deep(.v-btn.is-selected) {
    background: var(--wedding-accent, #083c62);
    color: #fff;
}

.view-toggle :deep(.v-btn:not(.is-selected):hover) {
    background: var(--wedding-accent-light, #e1eef7);
}

.view-toggle :deep(.v-btn:focus-visible) {
    outline: 2px solid currentColor;
    outline-offset: -3px;
}
</style>
