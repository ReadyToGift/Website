import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { passkeyClient } from "@better-auth/passkey/client";
import { persistentAtom } from "@nanostores/persistent";
import { polarClient } from "@polar-sh/better-auth/client";
import { createAuthClient } from "better-auth/client";
import { magicLinkClient, twoFactorClient } from "better-auth/client/plugins";
import { atom } from "nanostores";
import { loadConfig } from "./config";
import { loadPrefs } from "./prefs";

export let authClient;
export let session;
let authReady;
export const user = atom(null);
export const oauthAdmin = atom(false);
export const mfaFactors = atom({});
export const previouslyLoggedInUserID = persistentAtom(
    "previouslyLoggedInUserID",
    null,
);
export const authInitialized = atom(false);
let oauthAdminStatusUserId;

export const checkOAuthAdmin = async (sessionUser) => {
    const userId = sessionUser?.id;
    if (!userId) return false;

    const isAdmin = await fetch("/api/admin/status", {
        credentials: "same-origin",
    })
        .then((response) => (response.ok ? response.json() : null))
        .then((result) => Boolean(result?.isOAuthAdmin))
        .catch(() => false);

    if (user.get()?.id !== userId) return false;
    oauthAdmin.set(isAdmin);
    return isAdmin;
};

const refreshOAuthAdminStatus = (sessionUser) => {
    const userId = sessionUser?.id || null;
    if (userId === oauthAdminStatusUserId) return;
    oauthAdminStatusUserId = userId;
    oauthAdmin.set(false);
    if (userId) void checkOAuthAdmin(sessionUser);
};

const updateUser = (sessionData) => {
    const sessionUser = sessionData?.user ?? null;
    user.set(sessionUser);
    refreshOAuthAdminStatus(sessionUser);
    if (sessionUser?.id) {
        previouslyLoggedInUserID.set(sessionUser.id);
    }
    loadPrefs(sessionUser || {});
    mfaFactors.set({
        totp: Boolean(sessionUser?.twoFactorEnabled),
    });
    return sessionUser;
};

export const init = () => {
    authReady ??= loadConfig().then(({ enableBilling }) => {
        const plugins = [
            twoFactorClient(),
            magicLinkClient(),
            passkeyClient(),
            oauthProviderClient(),
        ];
        if (enableBilling) plugins.push(polarClient());

        authClient = createAuthClient({ plugins });
        session = authClient.useSession;

        return new Promise((resolve) => {
            session.subscribe((state) => {
                if (state.isPending) return;
                updateUser(state.data);
                authInitialized.set(true);
                resolve();
            });
        });
    });
    return authReady;
};

export const setUser = ({ user: userData }) => user.set(userData);

export const getCurrentUser = async () => {
    try {
        if (!authInitialized.get()) {
            console.log("Auth initialized during getCurrentUser");
            await init();
        }
        return user.get();
    } catch (error) {
        console.error("Error getting current user:", error);
        return null;
    }
};

export const getMFAFactors = async () => {
    await init();
    await session.get().refetch();
    updateUser(session.get().data);
    return mfaFactors.get();
};

export const refreshSession = async () => {
    await init();
    await session.get().refetch();
    return updateUser(session.get().data);
};

export async function logOut() {
    try {
        await init();
        await authClient.signOut();
    } catch (error) {
        console.error("Error signing out:", error);
    } finally {
        user.set(null);
        oauthAdminStatusUserId = null;
        oauthAdmin.set(false);
        mfaFactors.set({});
        authInitialized.set(true);
    }
}

export default {
    init,
    user,
    logOut,
};
