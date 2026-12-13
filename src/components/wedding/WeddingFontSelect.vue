<template>
    <v-select
        v-model="font"
        :label="label"
        :items="WEDDING_FONT_OPTIONS"
        hide-details="auto"
    >
        <template #item="{ item, props: itemProps }">
            <v-list-item v-bind="itemProps" role="option">
                <template #title>
                    <span :style="{ fontFamily: weddingFontFamily(item.value) }">
                        {{ item.title }}
                    </span>
                </template>
            </v-list-item>
        </template>
        <template #selection="{ item }">
            <span :style="{ fontFamily: weddingFontFamily(item.value) }">
                {{ item.title }}
            </span>
        </template>
    </v-select>
</template>

<script setup>
import "@fontsource-variable/lora/wght.css";
import "@fontsource/libertinus-serif-display/latin-400.css";
import "@fontsource/luxurious-script/latin-400.css";
import { VListItem, VSelect } from "vuetify/components";
import {
    weddingFontFamily,
    WEDDING_FONT_OPTIONS,
} from "@/utils/weddingFonts";

defineProps({
    label: {
        required: true,
        type: String,
    },
});

const font = defineModel({ type: String });
</script>
