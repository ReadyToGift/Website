import { createRouter, createWebHistory } from "vue-router";
import { checkOAuthAdmin, getCurrentUser } from "@/stores/auth";
import { config } from "@/stores/config";

let clientRouter;

if (!import.meta.env.SSR) {
    clientRouter = createRouter({
        history: createWebHistory(import.meta.env.BASE_URL || "/"),
        scrollBehavior(to, _from, savedPosition) {
            if (savedPosition) return savedPosition;
            if (to.meta.scrollToTop) return { top: 0, left: 0 };
        },
        routes: [
            {
                path: "/",
                redirect: "/dash/lists",
            },
            {
                path: "/list/:listId",
                component: () => import("@/pages/list/_views/WishList.vue"),
            },
            {
                path: "/dash/login",
                component: () => import("@/pages/dash/_views/LoginPage.vue"),
                meta: { requiresAuth: false },
            },
            {
                path: "/dash/consent",
                component: () => import("@/pages/dash/_views/ConsentPage.vue"),
                meta: { requiresAuth: true },
            },
            {
                path: "/dash/register",
                component: () => import("@/pages/dash/_views/RegisterPage.vue"),
                meta: { requiresAuth: false },
            },
            {
                path: "/dash/settings",
                redirect: "/dash/settings/account",
                meta: { requiresAuth: true },
            },
            {
                path: "/dash/settings/account",
                component: () => import("@/pages/dash/_views/SettingsPage.vue"),
                meta: { requiresAuth: true, settingsTab: "account" },
            },
            {
                path: "/dash/settings/oidc",
                component: () => import("@/pages/dash/_views/SettingsPage.vue"),
                meta: {
                    requiresAuth: true,
                    requiresOAuthAdmin: true,
                    settingsTab: "oidc",
                },
            },
            {
                path: "/dash/about",
                component: () => import("@/pages/dash/_views/SettingsPage.vue"),
                meta: { settingsTab: "about" },
            },
            {
                path: "/dash/recovery/start",
                component: () =>
                    import("@/pages/dash/_views/recovery/StartRecovery.vue"),
            },
            {
                path: "/dash/recovery/complete",
                component: () =>
                    import("@/pages/dash/_views/recovery/CompleteRecovery.vue"),
            },
            {
                path: "/legal/privacy",
                component: () => import("@/pages/dash/_views/PrivacyPage.vue"),
                meta: { scrollToTop: true },
            },
            {
                path: "/legal/terms",
                component: () => import("@/pages/dash/_views/TermsPage.vue"),
                meta: { scrollToTop: true },
            },
            {
                path: "/dash/lists",
                component: () => import("@/pages/dash/_views/UserLists.vue"),
                meta: { requiresAuth: true, scrollToTop: true },
            },
            {
                path: "/dash/saved",
                name: "saved-lists",
                component: () => import("@/pages/dash/_views/UserLists.vue"),
                props: { savedOnly: true },
                meta: { requiresAuth: true, scrollToTop: true },
            },
            {
                path: "/:pathMatch(.*)",
                component: () => import("@/pages/404/_NotFound.vue"),
            },
            config.get().enableBilling && {
                path: "/dash/settings/billing",
                component: () => import("@/pages/dash/_views/SettingsPage.vue"),
                meta: { requiresAuth: true, settingsTab: "billing" },
            },
        ].filter(Boolean),
    });

    clientRouter.beforeEach(async (to, _from, next) => {
        const currentUser = await getCurrentUser();
        if (to.meta?.requiresAuth) {
            if (!currentUser) {
                return next({
                    path: "/dash/login",
                    query: { redirect: encodeURIComponent(to.fullPath) },
                });
            }
            if (
                to.meta.requiresOAuthAdmin &&
                !(await checkOAuthAdmin(currentUser))
            ) {
                return next("/dash/settings/account");
            }
        } else if (to.meta?.requiresAuth === false) {
            if (currentUser && to.path !== "/dash/login") {
                return next("/dash/lists");
            }
        }
        next();
    });
}

export { clientRouter };
