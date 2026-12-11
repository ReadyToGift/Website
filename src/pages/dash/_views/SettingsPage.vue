<template>
    <div class="page-content">
        <v-card color="surface" variant="flat" class="pa-0 mb-4">
            <v-card-item class="px-0">
                <template v-slot:title>
                    <h1 class="mb-0">Settings</h1>
                </template>
            </v-card-item>
        </v-card>
        <v-sheet elevation="0">
            <v-tabs color="primary" :model-value="tab">
                <v-tab
                    value="account"
                    to="/dash/settings/account"
                    :disabled="!user"
                >
                    Account
                </v-tab>
                <v-tab
                    v-if="config.enableBilling"
                    value="billing"
                    to="/dash/settings/billing"
                    :disabled="!user"
                >
                    Billing
                </v-tab>
                <v-tab v-if="oauthAdmin" value="oidc" to="/dash/settings/oidc">
                    OIDC
                </v-tab>
                <v-tab value="about" to="/dash/about"> About </v-tab>
            </v-tabs>
            <v-divider color="outline-variant" :opacity="0.55" />
            <v-tabs-window :model-value="tab">
                <v-tabs-window-item value="account" class="pt-4">
                    <AccountSettings />
                </v-tabs-window-item>
                <v-tabs-window-item
                    v-if="config.enableBilling"
                    value="billing"
                    class="pt-4"
                >
                    <BillingSettings />
                </v-tabs-window-item>
                <v-tabs-window-item v-if="oauthAdmin" value="oidc" class="pt-4">
                    <OIDCSettings v-if="tab === 'oidc'" />
                </v-tabs-window-item>
                <v-tabs-window-item value="about" class="pt-4">
                    <AboutPage />
                </v-tabs-window-item>
            </v-tabs-window>
        </v-sheet>
    </div>
</template>

<script setup>
import { useStore } from "@nanostores/vue";
import { computed } from "vue";
import { useRoute } from "vue-router";
import {
    oauthAdmin as oauthAdminStore,
    user as userStore,
} from "@/stores/auth";
import { config as configStore } from "@/stores/config";
import AboutPage from "./settings/AboutPage.vue";
import AccountSettings from "./settings/AccountSettings.vue";
import BillingSettings from "./settings/BillingSettings.vue";
import OIDCSettings from "./settings/OIDCSettings.vue";

const config = useStore(configStore);

const user = useStore(userStore);
const oauthAdmin = useStore(oauthAdminStore);

const route = useRoute();
const tab = computed(() => route.meta.settingsTab);
</script>

<style lang="scss" scoped>
main {
    .page-content {
        width: var(--section-width);
        margin: 0 auto;
        padding: 2rem 0;
    }

}
</style>
