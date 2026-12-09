<template>
    <main class="page-content consent-page">
        <section class="consent-content" aria-live="polite">
            <div v-if="loading" class="loading-state">
                <v-progress-circular indeterminate color="primary" />
                <p>Checking this authorization request…</p>
            </div>
            <div v-else-if="error" class="error-state">
                <v-alert
                    type="error"
                    variant="tonal"
                    density="compact"
                    title="Unable to continue"
                >
                    {{ error }}
                </v-alert>
                <v-btn variant="text" to="/dash/lists">
                    Return to Readyto.gift
                </v-btn>
            </div>
            <template v-else-if="context">
                <h1>Connect an application</h1>
                <p>
                    <strong>{{ context.client.name }}</strong>
                    is asking to connect to your Readyto.gift account.
                </p>
                <p class="detail">
                    The authorization response will be sent to
                    <strong>{{ context.redirectHost }}</strong>.
                </p>
                <p v-if="context.clientHost" class="detail">
                    Client identifier host:
                    <strong>{{ context.clientHost }}</strong>
                </p>
                <div v-if="context.scopes.length" class="scope-list">
                    <h2>Requested access</h2>
                    <ul>
                        <li v-for="scope in context.scopes" :key="scope">
                            {{ scopeDescriptions[scope] || scope }}
                        </li>
                    </ul>
                </div>
                <div v-if="context.claims.length" class="scope-list">
                    <h2>Requested profile details</h2>
                    <ul>
                        <li v-for="claim in context.claims" :key="claim">
                            {{ claim }}
                        </li>
                    </ul>
                </div>
                <p class="detail">
                    The application name and links are supplied by the
                    application and do not confirm who operates it.
                </p>
                <div class="actions">
                    <v-btn
                        color="primary"
                        :loading="submitting"
                        @click="respond(true)"
                    >
                        Allow
                    </v-btn>
                    <v-btn
                        variant="outlined"
                        :disabled="submitting"
                        @click="respond(false)"
                    >
                        Deny
                    </v-btn>
                </div>
                <p v-if="responseError" class="error-text" role="alert">
                    {{ responseError }}
                </p>
            </template>
        </section>
    </main>
</template>

<script setup>
import { onMounted, ref } from "vue";
import { authClient } from "@/stores/auth";

const loading = ref(true);
const submitting = ref(false);
const context = ref(null);
const error = ref("");
const responseError = ref("");

const scopeDescriptions = {
    openid: "Confirm your account identity",
    profile: "View your profile information",
    email: "View your email address",
    offline_access: "Maintain access when you are away",
};

onMounted(async () => {
    try {
        const query = new URLSearchParams(window.location.search);
        const response = await fetch(
            `/api/oauth-consent-context?${query.toString()}`,
            { credentials: "same-origin" },
        );
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Invalid request.");
        context.value = result;
    } catch (cause) {
        error.value = cause.message || "Unable to verify this application.";
    } finally {
        loading.value = false;
    }
});

const respond = async (accept) => {
    submitting.value = true;
    responseError.value = "";
    try {
        const oauthQuery = new URLSearchParams(window.location.search).get(
            "oauth_query",
        );
        const { error: consentError } = await authClient.oauth2.consent({
            accept,
            ...(oauthQuery && { oauth_query: oauthQuery }),
        });
        if (consentError) throw consentError;
    } catch (cause) {
        responseError.value =
            cause.message || "Your choice could not be saved.";
        submitting.value = false;
    }
};
</script>

<style scoped>
.consent-page {
    width: 400px;
    max-width: 90%;
    height: 100%;
    margin: auto;
    padding: 2rem 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 1rem;
}

.consent-content {
    box-sizing: border-box;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
}

h1,
h2,
p {
    margin: 0;
}

h2 {
    font-size: 1.1rem;
}

.detail {
    color: rgb(var(--v-theme-on-surface));
    overflow-wrap: anywhere;
    width: 100%;
}

.scope-list {
    box-sizing: border-box;
    width: 100%;
    padding: 1rem 1.25rem;
    background: rgb(var(--v-theme-surface-container-low));
    border-radius: 0.5rem;
}

.scope-list ul {
    margin: 0.75rem 0 0;
    padding-left: 1.25rem;
}

.actions {
    display: flex;
    width: 100%;
    gap: 0.75rem;
}

.loading-state,
.error-state {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
}

.error-text {
    color: rgb(var(--v-theme-error));
}
</style>
