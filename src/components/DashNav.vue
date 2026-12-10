<template>
    <div class="app-nav">
        <v-app-bar
            color="surface"
            elevation="0"
            :class="
                $vuetify.display.mobile ? 'mobile-header' : 'desktop-header'
            "
        >
            <div class="site-brand bg-primaryFixedDim rounded-pill">
                <v-btn
                    to="/dash/lists"
                    :prepend-icon="mdiGift"
                    :active="false"
                    color="onPrimaryFixed"
                    variant="text"
                    rounded="pill"
                    size="large"
                    class="site-brand-link"
                >
                    ReadyTo.Gift
                </v-btn>
            </div>

            <v-menu
                v-if="prefs.history?.length"
                location="bottom end"
                :min-width="240"
                :max-width="360"
            >
                <template v-slot:activator="{ props }">
                    <v-btn
                        v-bind="props"
                        :icon="mdiHistory"
                        :size="$vuetify.display.mobile ? 'large' : 'default'"
                        variant="tonal"
                        density="comfortable"
                        color="onSurface"
                        class="site-brand-history"
                        aria-label="Recently viewed"
                        title="Recently viewed"
                    />
                </template>
                <v-list density="compact" nav>
                    <v-list-item
                        v-for="entry in prefs.history"
                        :key="entry.id"
                        :to="`/list/${entry.id}`"
                        :prepend-avatar="
                            entry.author
                                ? `/api/avatar/${entry.author}`
                                : undefined
                        "
                        :title="entry.title"
                        :subtitle="entry.subtitle"
                    />
                </v-list>
            </v-menu>

            <nav
                v-if="!$vuetify.display.mobile"
                class="desktop-nav"
                aria-label="Main navigation"
            >
                <v-btn
                    to="/dash/lists"
                    :active="activeSection === 'lists'"
                    :prepend-icon="mdiFormatListBulleted"
                    variant="text"
                    color="onSurface"
                    active-color="primary"
                >
                    Lists
                </v-btn>
                <v-btn
                    to="/dash/saved"
                    :active="activeSection === 'saved'"
                    :prepend-icon="mdiStar"
                    variant="text"
                    color="onSurface"
                    active-color="primary"
                >
                    Saved
                </v-btn>
                <v-btn
                    :href="supportHref"
                    :active="supportOpen"
                    :aria-expanded="hasSupportWidget ? supportOpen : undefined"
                    :prepend-icon="mdiHelpCircleOutline"
                    variant="text"
                    color="onSurface"
                    active-color="primary"
                    class="desktop-support"
                    @click="$emit('support')"
                >
                    Support
                </v-btn>
                <v-btn
                    :to="user ? '/dash/settings/account' : '/dash/about'"
                    :active="activeSection === 'settings'"
                    :prepend-icon="mdiCog"
                    variant="text"
                    color="onSurface"
                    active-color="primary"
                >
                    Settings
                </v-btn>
            </nav>

            <QuickSettings :logging-out="loggingOut" @logout="logout">
                <template v-slot:activator="{ props }">
                    <v-btn
                        v-bind="props"
                        icon
                        variant="plain"
                        size="large"
                        density="comfortable"
                        :ripple="false"
                        class="profile-trigger"
                        aria-label="Profile menu"
                    >
                        <v-avatar
                            v-if="user"
                            :image="getVersionedAvatarPath(user)"
                            size="36"
                        />
                        <v-icon v-else :icon="mdiAccountCircle" size="32" />
                    </v-btn>
                </template>
            </QuickSettings>

            <v-progress-linear
                :active="loading"
                indeterminate
                color="primary"
                location="bottom"
                absolute
            />
        </v-app-bar>

        <v-bottom-navigation
            v-if="$vuetify.display.mobile"
            :model-value="mobileTab"
            :height="64"
            bg-color="surfaceContainer"
            color="onSurface"
            tag="nav"
            aria-label="Main navigation"
            class="mobile-tab-bar"
            grow
        >
            <v-btn
                value="lists"
                to="/dash/lists"
                :active="mobileTab === 'lists'"
                active-color="primary"
                :prepend-icon="mdiFormatListBulleted"
                @click="$emit('dismiss-support')"
            >
                Lists
            </v-btn>
            <v-btn
                value="saved"
                to="/dash/saved"
                :active="mobileTab === 'saved'"
                active-color="primary"
                :prepend-icon="mdiStar"
                @click="$emit('dismiss-support')"
            >
                Saved
            </v-btn>
            <v-btn
                value="quick-create"
                :icon="mdiPlus"
                color="primary"
                variant="elevated"
                class="mobile-create-action"
                :active="false"
                :disabled="!canQuickCreate"
                :title="quickActionLabel"
                :aria-label="quickActionLabel"
                @click="openQuickCreate"
            />
            <v-btn
                value="support"
                :href="supportHref"
                :active="mobileTab === 'support'"
                active-color="primary"
                :aria-expanded="hasSupportWidget ? supportOpen : undefined"
                :prepend-icon="mdiHelpCircleOutline"
                @click="$emit('support')"
            >
                Support
            </v-btn>
            <v-btn
                value="settings"
                to="/dash/settings/account"
                :active="mobileTab === 'settings'"
                active-color="primary"
                :prepend-icon="mdiCog"
                @click="$emit('dismiss-support')"
            >
                Settings
            </v-btn>
        </v-bottom-navigation>
    </div>
</template>

<script>
import {
    mdiAccountCircle,
    mdiCog,
    mdiFormatListBulleted,
    mdiGift,
    mdiHelpCircleOutline,
    mdiHistory,
    mdiPlus,
    mdiStar,
} from "@mdi/js";
import { useStore } from "@nanostores/vue";
import {
    VAppBar,
    VAvatar,
    VBottomNavigation,
    VBtn,
    VIcon,
    VList,
    VListItem,
    VMenu,
    VProgressLinear,
} from "vuetify/components";

import { logOut as logOutUser, user as userStore } from "@/stores/auth";
import { $prefs } from "@/stores/prefs";
import { requestQuickAction } from "@/stores/quickActions";
import { getVersionedAvatarPath } from "@/utils/avatar-url";
import QuickSettings from "./dialogs/QuickSettings.vue";

const user = useStore(userStore);
const prefs = useStore($prefs);

export default {
    components: {
        QuickSettings,
        VAppBar,
        VAvatar,
        VBottomNavigation,
        VBtn,
        VIcon,
        VList,
        VListItem,
        VMenu,
        VProgressLinear,
    },
    props: {
        hasSupportWidget: Boolean,
        supportOpen: Boolean,
        loading: {
            type: Boolean,
            default: true,
        },
    },
    emits: ["support", "dismiss-support"],
    data() {
        return {
            loggingOut: false,
            mdiAccountCircle,
            mdiCog,
            mdiFormatListBulleted,
            mdiGift,
            mdiHelpCircleOutline,
            mdiHistory,
            mdiPlus,
            mdiStar,
            prefs,
            user,
        };
    },
    computed: {
        canQuickCreate() {
            return this.activeSection === "lists" && Boolean(this.user);
        },
        quickActionLabel() {
            return this.$route.path.startsWith("/list/")
                ? "Create an item"
                : "Create a list";
        },
        mobileTab() {
            return this.supportOpen ? "support" : this.activeSection;
        },
        supportHref() {
            return this.hasSupportWidget
                ? undefined
                : "mailto:support@readyto.gift";
        },
        activeSection() {
            if (this.$route.meta.settingsTab) return "settings";
            if (this.$route.name === "saved-lists") return "saved";
            const path = this.$route.path;
            if (path === "/dash/lists" || path.startsWith("/list/")) {
                return "lists";
            }
            return null;
        },
    },
    methods: {
        getVersionedAvatarPath,
        openQuickCreate() {
            if (!this.canQuickCreate) return;
            this.$emit("dismiss-support");
            requestQuickAction(
                this.$route.path.startsWith("/list/")
                    ? "create-item"
                    : "create-list",
            );
        },
        async logout() {
            this.loggingOut = true;
            try {
                await logOutUser();
                window.location.reload();
            } finally {
                this.loggingOut = false;
            }
        },
    },
};
</script>

<style scoped>
.mobile-header :deep(.v-toolbar__content) {
    box-sizing: border-box;
    gap: 0.5rem;
    padding-inline: max(1rem, 5vw);
}

.site-brand {
    display: flex;
    flex: none;
    align-items: center;
}

.site-brand-link {
    flex: 1 1 auto;
    justify-content: flex-start;
    font-size: 1.05rem;
    font-weight: 600;
    letter-spacing: 0;
    text-indent: 0;
    text-transform: none;
}

.mobile-header .site-brand {
    flex: 1 1 auto;
    min-width: 0;
}

.site-brand-history {
    flex: none;
    border-radius: 50%;
}

.profile-trigger {
    flex: none;
    opacity: 1;
}

.desktop-header {
    border-bottom: 1px solid rgba(var(--v-theme-outlineVariant), 0.45);
}

.desktop-header :deep(.v-toolbar__content) {
    width: var(--section-width);
    margin-inline: auto;
    gap: 0.75rem;
}

.desktop-nav {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 0.25rem;
}

.desktop-nav :deep(.v-btn) {
    letter-spacing: 0;
    text-indent: 0;
    text-transform: none;
}

.desktop-support {
    margin-inline-start: auto;
}

@media (max-width: 900px) {
    .desktop-nav :deep(.v-btn:not(.v-btn--icon)) {
        padding-inline: 0.625rem;
    }
}

.mobile-tab-bar {
    min-height: var(--mobile-tab-bar-height);
    padding-bottom: env(safe-area-inset-bottom);
    overflow: visible;
}

.mobile-tab-bar :deep(.v-btn) {
    max-width: none;
    min-width: 0;
    letter-spacing: 0;
    text-indent: 0;
}

.mobile-tab-bar :deep(.mobile-create-action) {
    align-self: flex-start;
    flex: 0 0 3.5rem;
    width: 3.5rem;
    height: 3.5rem;
    min-width: 3.5rem;
    margin-top: -0.75rem;
    border-radius: 50%;
}

.mobile-tab-bar :deep(.mobile-create-action .v-icon) {
    font-size: 2rem;
}

.mobile-tab-bar :deep(.mobile-create-action) {
    background-color: rgb(var(--v-theme-primary)) !important;
    color: rgb(var(--v-theme-onPrimary)) !important;
}

.mobile-tab-bar :deep(.mobile-create-action.v-btn--disabled) {
    background-color: color-mix(
        in srgb,
        rgb(var(--v-theme-primary)) 45%,
        black
    ) !important;
    color: rgb(var(--v-theme-onPrimary)) !important;
    filter: grayscale(0.4);
    opacity: 0.62;
    box-shadow: none !important;
}

.mobile-tab-bar :deep(.v-btn--active) {
    color: rgb(var(--v-theme-primary));
    font-weight: 600;
}

.mobile-tab-bar :deep(.v-btn__prepend) {
    justify-content: center;
    width: 3.5rem;
    height: 1.75rem;
    border-radius: 999px;
}

.mobile-tab-bar :deep(.v-btn--active .v-btn__prepend) {
    background-color: rgb(var(--v-theme-primaryFixed));
    color: rgb(var(--v-theme-onPrimaryFixed));
}

.mobile-tab-bar :deep(.v-btn--active > .v-btn__overlay) {
    opacity: 0;
}
</style>
