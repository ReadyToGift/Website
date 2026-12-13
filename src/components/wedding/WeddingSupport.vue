<template>
    <QuackbackSupport
        :instance-url="instanceUrl"
        :sso-enabled="ssoEnabled"
        v-slot="{ open, toggle }"
    >
        <v-btn
            :href="instanceUrl ? undefined : 'mailto:support@readyto.gift'"
            :aria-expanded="instanceUrl ? open : undefined"
            :prepend-icon="mdiHelpCircleOutline"
            :color="accentColor"
            variant="flat"
            @click="toggle"
        >
            Support
        </v-btn>
    </QuackbackSupport>
</template>

<script setup>
import { mdiHelpCircleOutline } from "@mdi/js";
import { onMounted } from "vue";
import QuackbackSupport from "@/components/QuackbackSupport.vue";
import { init as initAuth } from "@/stores/auth";

const props = defineProps({
    accentColor: { type: String, required: true },
    authenticated: Boolean,
    instanceUrl: { type: String, default: null },
    ssoEnabled: Boolean,
});

onMounted(() => {
    if (props.authenticated && props.ssoEnabled) {
        void initAuth().catch((error) => {
            console.error("Failed to initialize support identity:", error);
        });
    }
});
</script>
