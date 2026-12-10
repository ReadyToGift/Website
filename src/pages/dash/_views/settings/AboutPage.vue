<template>
    <v-card variant="tonal">
        <v-card-title> About Readyto.gift </v-card-title>
        <v-card-text>
            <v-list>
                <v-list-item :prepend-icon="mdiInformationOutline">
                    <strong>Version:</strong>
                    {{ loadCommit.get() || "Unknown" }}
                </v-list-item>
                <v-list-item :prepend-icon="mdiCalendarClock">
                    <strong>Build Date:</strong>
                    {{ loadBuildDate.get() || "Unknown" }}
                </v-list-item>
                <v-list-item
                    :prepend-icon="mdiGithub"
                    href="https://github.com/ReadyToGift/Website"
                    rel="noopener noreferrer"
                    target="_blank"
                    title="GitHub"
                    subtitle="View the Readyto.gift source code"
                />
            </v-list>
        </v-card-text>
    </v-card>
</template>

<script setup>
import { mdiCalendarClock, mdiGithub, mdiInformationOutline } from "@mdi/js";
import {
    VCard,
    VCardText,
    VCardTitle,
    VList,
    VListItem,
} from "vuetify/components";
import { loadBuildDate, loadCommit } from "@/stores/version";
</script>
