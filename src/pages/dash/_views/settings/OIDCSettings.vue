<template>
    <section class="oidc-settings">
        <h2>OpenID Connect</h2>
        <p class="intro">
            Register an application that can let people sign in with
            ReadyTo.Gift. Use the exact callback URL supplied by the
            application.
        </p>
        <div class="credential-row discovery-url">
            <span>Discovery URL</span>
            <code>{{ discoveryUrl }}</code>
            <v-btn
                size="small"
                variant="text"
                aria-label="Copy discovery URL"
                @click="copy(discoveryUrl)"
            >
                Copy
            </v-btn>
        </div>

        <v-alert v-if="error" type="error" variant="tonal" class="mb-4">
            {{ error }}
        </v-alert>
        <v-alert v-if="created" type="success" variant="tonal" class="mb-4">
            <div class="credential-result">
                <h3>Client created</h3>
                <p>
                    Copy the secret now and add it to the application's server
                    configuration. It will not be shown again.
                </p>
                <div class="credential-row">
                    <span>Client ID</span>
                    <code>{{ created.client_id }}</code>
                    <v-btn
                        size="small"
                        variant="text"
                        @click="copy(created.client_id)"
                    >
                        Copy
                    </v-btn>
                </div>
                <div class="credential-row">
                    <span>Client secret</span>
                    <code>{{ created.client_secret }}</code>
                    <v-btn
                        size="small"
                        variant="text"
                        @click="copy(created.client_secret)"
                    >
                        Copy
                    </v-btn>
                </div>
            </div>
        </v-alert>

        <v-card variant="flat" color="surface-container-low" class="mb-4">
            <v-card-title>Register an application</v-card-title>
            <v-card-text>
                <v-form @submit.prevent="createClient">
                    <v-text-field
                        v-model.trim="clientName"
                        label="Application name"
                        autocomplete="off"
                        required
                    />
                    <v-text-field
                        class="callback-field"
                        v-model.trim="redirectUri"
                        label="Callback URL"
                        type="url"
                        placeholder="https://example.com/oauth/callback"
                        hint="Copy this URL from the application's OIDC settings."
                        persistent-hint
                        required
                    />
                    <p class="scope-note">
                        This creates a confidential web client using
                        authorization code with PKCE. It can request
                        <code>openid profile email</code>.
                    </p>
                    <v-btn
                        type="submit"
                        color="primary"
                        :loading="creating"
                        :disabled="!clientName || !redirectUri"
                    >
                        Create client
                    </v-btn>
                </v-form>
            </v-card-text>
        </v-card>

        <v-card variant="flat" color="surface-container-low">
            <v-card-title>Registered applications</v-card-title>
            <v-list v-if="clients.length" lines="two" bg-color="transparent">
                <v-list-item v-for="client in clients" :key="client.clientId">
                    <v-list-item-title>{{ client.name }}</v-list-item-title>
                    <v-list-item-subtitle>
                        Client ID: {{ client.clientId }}
                    </v-list-item-subtitle>
                    <v-list-item-subtitle
                        v-for="uri in client.redirectUris"
                        :key="uri"
                    >
                        Callback: {{ uri }}
                    </v-list-item-subtitle>
                </v-list-item>
            </v-list>
            <v-card-text
                v-else-if="!loadingClients"
                class="text-medium-emphasis"
            >
                No applications registered yet.
            </v-card-text>
            <v-card-text v-else>
                <v-progress-linear indeterminate color="primary" />
            </v-card-text>
        </v-card>
    </section>
</template>

<script setup>
import { onMounted, ref } from "vue";

const discoveryUrl = new URL(
    "/api/auth/.well-known/openid-configuration",
    window.location.origin,
).href;
const clientName = ref("");
const redirectUri = ref("");
const creating = ref(false);
const loadingClients = ref(true);
const clients = ref([]);
const created = ref(null);
const error = ref("");

const loadClients = async () => {
    loadingClients.value = true;
    try {
        const response = await fetch("/api/admin/oauth-clients", {
            credentials: "same-origin",
        });
        const result = await response.json();
        if (!response.ok)
            throw new Error(result.error || "Unable to load clients.");
        clients.value = result.clients;
    } catch (cause) {
        error.value = cause.message || "Unable to load OAuth clients.";
    } finally {
        loadingClients.value = false;
    }
};

const createClient = async () => {
    creating.value = true;
    error.value = "";
    created.value = null;
    try {
        const response = await fetch("/api/admin/oauth-clients", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                client_name: clientName.value,
                redirect_uri: redirectUri.value,
            }),
        });
        const result = await response.json();
        if (!response.ok)
            throw new Error(result.error || "Unable to create client.");
        created.value = result.client;
        clientName.value = "";
        redirectUri.value = "";
        await loadClients();
    } catch (cause) {
        error.value = cause.message || "Unable to create OAuth client.";
    } finally {
        creating.value = false;
    }
};

const copy = async (value) => {
    try {
        await navigator.clipboard.writeText(value);
    } catch {
        error.value = "Unable to copy. Select and copy the value instead.";
    }
};

onMounted(loadClients);
</script>

<style lang="scss" scoped>
.oidc-settings {
    h2 {
        margin-bottom: 0.75rem;
    }

    .intro,
    .discovery-url,
    .scope-note {
        margin-bottom: 1rem;
    }

    .scope-note {
        color: rgb(var(--v-theme-on-surface));
        font-size: 0.9rem;
        font-weight: 500;
        line-height: 1.5;
    }

    .callback-field :deep(.v-messages__message) {
        color: rgb(var(--v-theme-on-surface-variant));
        opacity: 1;
    }

    .credential-result {
        display: grid;
        gap: 0.5rem;
        width: 100%;
    }

    .credential-result h3,
    .credential-result p {
        margin: 0;
    }

    .credential-row {
        display: grid;
        grid-template-columns: 8rem minmax(0, 1fr) auto;
        align-items: center;
        gap: 0.5rem;
    }

    .credential-row code {
        overflow-wrap: anywhere;
        color: rgb(var(--v-theme-on-surface));
    }

    @media screen and (max-width: 600px) {
        .credential-row {
            grid-template-columns: minmax(0, 1fr) auto;
        }

        .credential-row span {
            grid-column: 1 / -1;
        }
    }
}
</style>
