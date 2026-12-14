<template>
    <v-btn
        :icon="mdiUndoVariant"
        variant="text"
        density="compact"
        size="small"
        type="button"
        aria-label="Revert to previous value"
        title="Revert"
        @click="$emit('revert')"
    >
    </v-btn>
</template>

<script setup>
import { mdiUndoVariant } from "@mdi/js";
import { VBtn } from "vuetify/components";
</script>
