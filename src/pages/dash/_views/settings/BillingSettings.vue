<template>
    <template v-if="config.enableBilling">
        <v-card variant="flat" color="surface-container-low">
            <v-card-title>Plans</v-card-title>
            <v-card-text>
                <table class="pricing">
                    <thead>
                        <tr>
                            <th></th>
                            <th>Free</th>
                            <th>Pro</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Price</td>
                            <td>
                                <v-chip rounded="pill"> Free forever </v-chip>
                            </td>
                            <td>
                                <v-chip rounded="pill" color="primary">
                                    <template v-slot:prepend v-if="proLoading">
                                        <v-progress-circular
                                            indeterminate
                                            size="20"
                                            width="2"
                                            class="mr-2"
                                        />
                                    </template>
                                    <template v-if="proLoading"> Loading </template>
                                    <template v-else>
                                        {{ proPrice }}
                                        + tax
                                    </template>
                                </v-chip>
                            </td>
                        </tr>
                        <tr>
                            <td>Public lists</td>
                            <td>
                                <p class="value">
                                    {{
                                        allLimits.free.publicLists === -1
                                            ? "Unlimited"
                                            : allLimits.free.publicLists
                                    }}
                                </p>
                                <p class="name">Public Lists</p>
                            </td>
                            <td>
                                <p class="value">
                                    {{
                                        allLimits.pro.publicLists === -1
                                            ? "Unlimited"
                                            : allLimits.pro.publicLists
                                    }}
                                </p>
                                <p class="name">Public Lists</p>
                            </td>
                        </tr>
                        <tr>
                            <td>Private lists</td>
                            <td>
                                <p class="value">
                                    {{
                                        allLimits.free.privateLists === -1
                                            ? "Unlimited"
                                            : allLimits.free.privateLists
                                    }}
                                </p>
                                <p class="name">Private Lists</p>
                            </td>
                            <td>
                                <p class="value">
                                    {{
                                        allLimits.pro.privateLists === -1
                                            ? "Unlimited"
                                            : allLimits.pro.privateLists
                                    }}
                                </p>
                                <p class="name">Private Lists</p>
                            </td>
                        </tr>
                        <tr>
                            <td>Items per list</td>
                            <td>
                                <p class="value">
                                    {{
                                        allLimits.free.itemsPerList === -1
                                            ? "Unlimited"
                                            : allLimits.free.itemsPerList
                                    }}
                                </p>
                                <p class="name">Items per list</p>
                            </td>
                            <td>
                                <p class="value">
                                    {{
                                        allLimits.pro.itemsPerList === -1
                                            ? "Unlimited"
                                            : allLimits.pro.itemsPerList
                                    }}
                                </p>
                                <p class="name">Items per list</p>
                            </td>
                        </tr>
                        <tr>
                            <td>Autofill</td>
                            <td>
                                <p class="value">
                                    {{ allLimits.free.autofill ? "✅" : "❌" }}
                                </p>
                                <p class="name">Autofill</p>
                            </td>
                            <td>
                                <p class="value">
                                    {{ allLimits.pro.autofill ? "✅" : "❌" }}
                                </p>
                                <p class="name">Autofill</p>
                            </td>
                        </tr>
                        <tr class="buttons">
                            <td></td>
                            <td>
                                <v-btn
                                    disabled
                                    variant="outlined"
                                    v-if="!billing.isPro"
                                >
                                    Already on free
                                </v-btn>
                                <v-btn
                                    :loading="!billing.billingLoaded"
                                    @click="openPortal"
                                    v-else
                                >
                                    Downgrade
                                </v-btn>
                            </td>
                            <td>
                                <v-btn
                                    :loading="proCheckoutLoading"
                                    color="primary"
                                    @click="checkoutPro"
                                    v-if="!billing.isPro"
                                >
                                    Upgrade to Pro
                                </v-btn>
                                <v-btn disabled variant="outlined" v-else>
                                    Already on pro
                                </v-btn>
                            </td>
                        </tr>
                        <tr>
                            <td class="disclaimer" colspan="3">
                                <p>
                                    Please contact support if you have any
                                    questions, or if you require higher limits than
                                    those listed here.
                                </p>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </v-card-text>
        </v-card>
        <v-card
            class="mt-4 subscription-details"
            variant="flat"
            color="surface-container-low"
            v-if="
                (!billing.billingLoaded ||
                    billing.pro ||
                    billing.inactiveSubscription) &&
                !billingDetailsFailure
            "
        >
            <v-card-title>
                Manage
                <template v-if="!billing.billingLoaded">
                    subscription
                </template>
                <template v-else-if="billing.pro">
                    {{ billing.pro.product.name }}
                </template>
                <template v-else>
                    {{ billing.inactiveSubscription.product.name }}
                </template>
            </v-card-title>
            <v-card-subtitle>
                <v-skeleton-loader
                    type="paragraph"
                    :loading="!billing.billingLoaded"
                >
                    <template
                        v-if="billing.pro && billing.pro.status === 'active'"
                    >
                        <template v-if="billing.pro.cancel_at_period_end">
                            Cancels on
                            {{ formatDate(billing.pro.current_period_end) }}
                        </template>
                        <template v-else>
                            Renews on
                            {{ formatDate(billing.pro.current_period_end) }}
                            for
                            <strong
                                >{{
                                    formatPrice(
                                        billing.pro.amount,
                                        billing.pro.currency,
                                    )
                                }}/{{ billing.pro.recurring_interval }}
                                <span
                                    class="originalPrice"
                                    v-if="
                                        billing.pro.product.prices &&
                                        billing.pro.product.prices[0]
                                            .price_amount > billing.pro.amount
                                    "
                                >
                                    {{
                                        formatPrice(
                                            billing.pro.product.prices[0]
                                                .price_amount,
                                            billing.pro.product.prices[0]
                                                .price_currency,
                                        )
                                    }}/{{
                                        billing.pro.product.prices[0]
                                            .recurring_interval
                                    }}
                                </span>
                            </strong>
                        </template>
                    </template>
                    <template v-else-if="billing.inactiveSubscription">
                        Ended on
                        {{ formatDate(billing.inactiveSubscription.ended_at) }}.
                    </template>
                </v-skeleton-loader>
            </v-card-subtitle>
            <v-card-text>
                <v-skeleton-loader
                    type="button"
                    :loading="!billing.billingLoaded"
                >
                    <v-btn
                        :loading="portalLoading"
                        :disabled="portalLoading"
                        @click="openPortal"
                    >
                        Open billing portal
                    </v-btn>
                </v-skeleton-loader>
            </v-card-text>
        </v-card>
        <v-alert
            v-if="billingDetailsFailure"
            type="error"
            variant="tonal"
            border="start"
            class="mt-4 min-w-0 overflow-visible flex-shrink-1"
            elevation="2"
            :icon="mdiAlert"
            title="Error loading billing details"
            text="Please try again later"
        />
    </template>
    <template v-else>
        <v-card variant="flat" color="surface-container-low">
            <v-card-title> Billing is not enabled </v-card-title>
            <v-card-text> Billing features are not enabled. </v-card-text>
        </v-card>
    </template>
</template>

<script setup>
import { mdiAlert } from "@mdi/js";
import { useStore } from "@nanostores/vue";
import { onMounted, shallowRef } from "vue";
import { authClient } from "@/stores/auth";
import {
    allLimits as allLimitsStore,
    billing as billingStore,
    getBillingDetails,
    getProProduct,
    init as initBilling,
} from "@/stores/billing";
import { config as configStore } from "@/stores/config";
import { create as createDialog } from "@/stores/dialogs";

const config = useStore(configStore);

const billing = useStore(billingStore);
const allLimits = useStore(allLimitsStore);

const proCheckoutLoading = shallowRef(false);
const portalLoading = shallowRef(false);

const proLoading = shallowRef(false);
const proPrice = shallowRef("");
const billingDetailsFailure = shallowRef(false);

const queryParams = new URLSearchParams(window.location.search);
const status = queryParams.get("status");

const formatPrice = (price, currency) => {
    const formattedPrice = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        minimumFractionDigits: 0,
    }).format(price / 100);

    return formattedPrice;
};

const loadProPrice = async () => {
    proLoading.value = true;
    try {
        const proProduct = await getProProduct();

        const price = proProduct.price;

        const formattedPrice = formatPrice(
            price.price_amount,
            price.price_currency,
        );

        proLoading.value = false;
        proPrice.value = `${formattedPrice}/${price.recurring_interval}`;

        return proPrice.value;
    } catch (error) {
        console.error("Failed to load Pro pricing:", error);
        proLoading.value = false;
        return "Error fetching pricing";
    }
};

const checkoutPro = async () => {
    proCheckoutLoading.value = true;
    try {
        await authClient.checkout({ slug: "pro" });
    } finally {
        proCheckoutLoading.value = false;
    }
};

const openPortal = async () => {
    portalLoading.value = true;
    try {
        await authClient.customer.portal();
    } finally {
        portalLoading.value = false;
    }
};

const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
};

onMounted(async () => {
    loadProPrice();
    const billingDetailsResp = await getBillingDetails();
    if (billingDetailsResp === false) billingDetailsFailure.value = true;

    if (status === "success") {
        await initBilling();
        createDialog({
            title: "Subscription updated",
            text: "Your subscription has been updated successfully.",
            fullscreen: false,
            actions: [
                {
                    action: "close",
                    color: "primary",
                    text: "OK",
                },
            ],
        });
    } else if (status === "canceled") {
        createDialog({
            title: "Subscription update canceled",
            text: "Your subscription update was canceled. No changes have been made to your subscription.",
            actions: [
                {
                    action: "close",
                    color: "primary",
                    text: "OK",
                },
            ],
        });
    }
});
</script>

<style lang="scss" scoped>
.pricing {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;

    th,
    td {
        padding: 0.75rem;
        text-align: center;
    }

    th {
        color: rgb(var(--v-theme-primary-accent));
        font-size: 1.1rem;
    }

    td:first-child {
        text-align: left;
        font-weight: 600;
    }

    .name {
        display: none;
    }

    .disclaimer {
        text-align: left;
        font-size: 0.875rem;
        font-weight: 400;
        color: rgb(var(--v-theme-on-surface-variant));
    }

    .v-btn {
        max-width: 100%;
    }
}

.subscription-details .originalPrice {
    text-decoration: line-through;
    opacity: 0.7;
}

@media (max-width: 767px) {
    .pricing {
        display: block;

        thead,
        tbody {
            display: block;
        }

        tr {
            display: grid;
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        }

        th:first-child,
        td:first-child:not(.disclaimer) {
            display: none;
        }

        th,
        td {
            min-width: 0;
            padding: 0.625rem 0.25rem;
        }

        .name {
            display: block;
            font-size: 0.75rem;
            color: rgb(var(--v-theme-on-surface-variant));
        }

        .disclaimer {
            grid-column: 1 / -1;
        }

        .buttons td {
            display: block;
            grid-column: 1 / -1;
        }

        .buttons .v-btn {
            min-width: min(100%, 12rem);
        }
    }
}
</style>
