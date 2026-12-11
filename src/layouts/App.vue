<template>
    <v-app :theme="activeTheme">
        <QuackbackSupport
            :instance-url="appConfig.quackbackUrl"
            :sso-enabled="appConfig.quackbackSsoEnabled"
            v-slot="{ open, toggle, close }"
        >
            <DashNav
                :loading="loading"
                :has-support-widget="!!appConfig.quackbackUrl"
                :support-open="open"
                @support="toggle"
                @dismiss-support="close"
            />
        </QuackbackSupport>
        <v-main>
            <div class="route-content">
                <router-view
                    v-if="
                        !loading &&
                        (!routeRequiresAuth || (routeRequiresAuth && !!user))
                    "
                />
                <div
                    v-else
                    class="startup-loader"
                    role="status"
                    aria-live="polite"
                >
                    <v-progress-circular
                        indeterminate
                        size="80"
                        width="8"
                        color="primary-accent"
                        aria-hidden="true"
                    />
                    <h1>Loading…</h1>
                </div>
            </div>
            <GlobalDialogs />
            <v-snackbar
                v-model="showUpdatePrompt"
                location="bottom"
                width="100%"
                color="primary"
                elevation="2"
                :timeout="-1"
            >
                <div class="snackbar-content update-available">
                    <span
                        >A new version of the app is available.<br>Please
                        refresh to ensure the best experience.</span
                    >
                    <div class="buttons">
                        <v-btn color="" variant="text" @click="refreshApp">
                            Refresh
                        </v-btn>
                        <v-btn
                            variant="tonal"
                            color=""
                            @click="showUpdatePromptStore.set(false)"
                        >
                            Dismiss
                        </v-btn>
                    </div>
                </div>
            </v-snackbar>
            <div
                v-show="!$vuetify.display.mobile || appConfig.quackbackUrl"
                class="floating-actions-space"
            >
                <div
                    id="app-floating-create-actions"
                    class="floating-actions"
                />
            </div>
            <SiteFooter />
        </v-main>
    </v-app>
</template>

<script setup>
import { useStore } from "@nanostores/vue";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useTheme } from "vuetify";
import {
    VApp,
    VBtn,
    VMain,
    VProgressCircular,
    VSnackbar,
} from "vuetify/components";
import "vuetify/styles";
import "@/assets/main.scss";
import DashNav from "@/components/DashNav.vue";
import GlobalDialogs from "@/components/GlobalDialogs.vue";
import QuackbackSupport from "@/components/QuackbackSupport.vue";
import SiteFooter from "@/components/SiteFooter.vue";
import { init as initAuth, user as userStore } from "@/stores/auth";
import { init as initBilling } from "@/stores/billing";
import { config } from "@/stores/config";
import { $prefs } from "@/stores/prefs";
import { appInstalled, deferredPrompt } from "@/stores/pwa";
import {
    showUpdatePrompt as showUpdatePromptStore,
    startVersionCheck,
    stopVersionCheck,
} from "@/stores/version";

const loading = ref(true);

const appConfig = useStore(config);
const prefs = useStore($prefs);
const router = useRouter();
const user = useStore(userStore);

const routeRequiresAuth = computed(() => {
    if (!router?.currentRoute?.value) return false;
    const currentRoute = router.currentRoute.value;
    return currentRoute?.meta?.requiresAuth === true;
});
const vuetifyTheme = useTheme();
const root = document.documentElement;
const initialTheme = root.dataset.initialTheme === "dark" ? "dark" : "light";
const activeTheme = computed(() => {
    if (loading.value) return initialTheme;
    return prefs.value?.darkMode === true ? "dark" : "light";
});

const showUpdatePrompt = useStore(showUpdatePromptStore);

const refreshApp = () => {
    window.location.reload();
};

watch(
    activeTheme,
    (themeName) => {
        const { background, "on-background": foreground } =
            vuetifyTheme.themes.value[themeName].colors;

        vuetifyTheme.change(themeName);
        root.style.backgroundColor = background;
        root.style.color = foreground;
        root.style.colorScheme = themeName;
        document
            .querySelector('meta[name="theme-color"]')
            ?.setAttribute("content", background);
    },
    { immediate: true },
);

window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt.set(e);
    console.log("beforeinstallprompt event fired");
});

window.addEventListener("appinstalled", () => {
    appInstalled.set(true);
    console.log("App is installed!");
});

onMounted(async () => {
    startVersionCheck(1000 * 60 * 5); // Check every 5 minutes
    await initAuth({ router });
    await initBilling();

    loading.value = false;
});

onUnmounted(stopVersionCheck);
</script>

<style scoped>
.v-application {
    height: auto;
    min-height: 100vh;
    min-height: 100dvh;
}

.v-main {
    display: flex;
    flex-direction: column;
    min-height: 0;
}

.route-content {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-width: 0;
}

.route-content > :deep(.page-content),
.route-content > :deep(.loader-outer) {
    flex: 1 0 auto;
    height: auto;
}

.startup-loader {
    flex: 1 0 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2rem;
    padding: 2rem 0;
}

.update-available {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    gap: 1rem;

    .buttons {
        display: flex;
        gap: 1rem;
    }

    @media screen and (max-width: 768px) {
        flex-direction: column;
        align-items: stretch;
    }
}

:global(:root) {
    --app-header-height: 64px;
    --mobile-tab-bar-height: calc(64px + env(safe-area-inset-bottom));
    --floating-actions-right: max(5vw, 1rem, env(safe-area-inset-right));
    --floating-actions-bottom: calc(var(--mobile-tab-bar-height) + 1rem);
    --floating-actions-clearance: 4.25rem;
    --desktop-support-top: calc(var(--app-header-height) + 0.75rem);
    --desktop-support-right: calc((100vw - var(--section-width)) / 2);
}

.v-application:has(.mobile-tab-bar) .v-main {
    padding-bottom: calc(var(--v-layout-bottom) + env(safe-area-inset-bottom));
}

.floating-actions-space {
    flex: none;
    height: var(--floating-actions-clearance);
}

.floating-actions-space:not(:has(.floating-actions > *)) {
    display: none;
}

.floating-actions {
    position: fixed;
    right: var(--floating-actions-right);
    bottom: var(--floating-actions-bottom);
    z-index: 900;
}

:global(:root .quackback-panel.quackback-widget-iframe-wrapper) {
    border: 1px solid rgb(var(--v-theme-outline-variant));
    background-color: rgb(var(--v-theme-surface));
    box-shadow:
        0 0 0 1px rgba(var(--v-theme-shadow), 0.22),
        0 0.75rem 2rem rgba(var(--v-theme-shadow), 0.3);
}

:global(:root .quackback-widget-iframe) {
    /* The widget sets its iframe to normal inline. Let it inherit the app mode. */
    color-scheme: inherit !important;
}

:global(:root .quackback-backdrop) {
    background-color: rgba(var(--v-theme-scrim), 0.4);
}

.v-application:has(.desktop-header) .floating-actions {
    right: max(1.5rem, calc((100vw - var(--section-width)) / 2));
    bottom: 1.5rem;
}

:global(
    :root:has(.mobile-tab-bar) .quackback-panel.quackback-widget-iframe-wrapper
) {
    --support-gap: 0.625rem;
    --support-bottom: calc(var(--mobile-tab-bar-height) + var(--support-gap));
    inset: auto var(--support-gap) var(--support-bottom);
    width: auto;
    height: min(
        60dvh,
        calc(
            100dvh -
            var(--app-header-height) -
            var(--support-bottom) -
            var(--support-gap)
        )
    );
    border-radius: 0.75rem;
    opacity: 0;
    transform: none;
    transition:
        opacity 180ms ease,
        visibility 180ms;
    z-index: 1900;
}

:global(
    :root:has(.mobile-tab-bar)
        .quackback-panel.quackback-widget-iframe-wrapper.quackback-open
) {
    opacity: 1;
}

:global(:root:has(.mobile-tab-bar) .quackback-backdrop) {
    display: none;
}

@media (min-width: 640px) {
    :global(
        :root:has(.desktop-header)
            .quackback-panel.quackback-widget-iframe-wrapper
    ) {
        top: var(--desktop-support-top);
        right: var(--desktop-support-right);
        bottom: auto;
        left: auto;
        max-width: calc(100vw - var(--desktop-support-right) - 1rem);
        max-height: calc(100dvh - var(--desktop-support-top) - 1rem);
        transform-origin: top right;
        z-index: 1900;
    }
}
</style>
