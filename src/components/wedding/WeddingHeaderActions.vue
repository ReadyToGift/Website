<template>
    <WeddingHelpDialog
        :can-manage="props.canManage"
        :published="published"
        :public-expiry="props.list.publicExpiry"
    />
    <EditList
        v-if="canManage"
        :list="list"
        compact
        @updateList="handleUpdate"
    />
    <v-btn
        v-if="canManage && billingEnabled && !paymentReturning"
        rounded="0"
        variant="text"
        :loading="checkingOut"
        :disabled="!weddingOffer?.checkoutAvailable"
        @click="startCheckout"
    >
        {{ checkoutLabel }}
    </v-btn>
    <v-btn
        v-if="canManage && paymentReturning"
        rounded="0"
        variant="text"
        disabled
    >
        Payment processing — refresh shortly
    </v-btn>
    <v-btn
        v-if="canManage && published"
        class="wedding-public-status"
        rounded="0"
        variant="text"
        disabled
    >
        Public until {{ expiryLabel }}
    </v-btn>
    <v-btn
        v-if="published"
        class="wedding-share-button"
        :class="{ 'is-standalone': !canManage }"
        :prepend-icon="mdiShare"
        rounded="0"
        variant="text"
        @click="copyListURL"
    >
        Share list
    </v-btn>
    <DeleteList v-if="canManage" :list="list" compact />

    <v-snackbar v-model="checkoutErrorOpen" color="error" :timeout="5000">
        {{ checkoutError }}
    </v-snackbar>

    <v-snackbar
        v-model="shareSnackbarOpen"
        color="primary"
        rounded="pill"
        :timeout="2000"
        text="Link copied to clipboard"
    />
</template>

<script setup>
import { mdiShare } from "@mdi/js";
import { computed, onMounted, ref } from "vue";
import DeleteList from "@/components/dialogs/DeleteList.vue";
import EditList from "@/components/dialogs/EditList.vue";
import WeddingHelpDialog from "@/components/wedding/WeddingHelpDialog.vue";
import { getWeddingProduct } from "@/stores/billing";
import { formatMinorCurrency } from "@/stores/currency";
import { handleFetch } from "@/utils/handleFetch";

const props = defineProps({
    billingEnabled: {
        default: false,
        type: Boolean,
    },
    canManage: {
        default: false,
        type: Boolean,
    },
    list: {
        required: true,
        type: Object,
    },
});

const shareSnackbarOpen = ref(false);
const checkoutErrorOpen = ref(false);
const checkoutError = ref("");
const checkingOut = ref(false);
const weddingOffer = ref(null);
const paymentReturning =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("payment") === "success";

onMounted(async () => {
    if (props.canManage && props.billingEnabled) {
        weddingOffer.value = await getWeddingProduct();
    }
});

onMounted(() => {
    if (!props.canManage || !paymentReturning) return;
    const previousExpiry = Number(
        new URLSearchParams(window.location.search).get("previousExpiry"),
    );
    const publicationUpdated = (list) =>
        !list.private && new Date(list.publicExpiry).getTime() > previousExpiry;
    const clearPaymentReturn = () => {
        const url = new URL(window.location.href);
        url.searchParams.delete("payment");
        url.searchParams.delete("previousExpiry");
        window.location.replace(url.href);
    };
    if (publicationUpdated(props.list)) {
        clearPaymentReturn();
        return;
    }
    let attempts = 0;
    const checkPublication = async () => {
        const [response] = await handleFetch(
            `/api/content/list?listId=${encodeURIComponent(props.list.id)}`,
        );
        if (response?.list && publicationUpdated(response.list)) {
            clearPaymentReturn();
            return;
        }
        if (++attempts < 12) window.setTimeout(checkPublication, 2500);
    };
    window.setTimeout(checkPublication, 2500);
});
const published = computed(
    () =>
        !props.list.private &&
        props.list.publicExpiry &&
        new Date(props.list.publicExpiry).getTime() > Date.now(),
);
const checkoutLabel = computed(() => {
    if (!weddingOffer.value) return "Pricing unavailable";
    if (!weddingOffer.value.checkoutAvailable)
        return "Checkout temporarily unavailable";
    const { price, durationMonths } = weddingOffer.value;
    const amount = formatMinorCurrency(
        price.price_amount,
        price.price_currency,
    );
    const duration = `${durationMonths} ${durationMonths === 1 ? "month" : "months"}`;
    const expiryStatus = props.list.publicExpiry
        ? `${
              new Date(props.list.publicExpiry).getTime() <= Date.now()
                  ? "Expired"
                  : "Expires"
          } ${expiryLabel.value}`
        : null;
    return [
        `${props.list.publicExpiry ? "Renew" : "Publish"} for ${amount}`,
        duration,
        expiryStatus,
    ]
        .filter(Boolean)
        .join(" - ");
});
const expiryLabel = computed(() =>
    new Date(props.list.publicExpiry).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
    }),
);

const startCheckout = async () => {
    checkingOut.value = true;
    try {
        const [response, error] = await handleFetch("/api/billing/wedding", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ listId: props.list.id }),
        });
        if (error || !response?.url)
            throw new Error(error?.message || "Unable to start checkout");
        window.location.assign(response.url);
    } catch (error) {
        checkoutError.value = error.message;
        checkoutErrorOpen.value = true;
        checkingOut.value = false;
    }
};

const copyListURL = async () => {
    const listURL = new URL(window.location.href);
    listURL.hash = "";

    if (navigator.share) {
        try {
            await navigator.share({ url: listURL.href });
            return;
        } catch (error) {
            if (error?.name === "AbortError") return;
        }
    }

    await navigator.clipboard.writeText(listURL.href);
    shareSnackbarOpen.value = true;
};

const handleUpdate = ({ list: updatedList }) => {
    if (updatedList?.shortUrl) {
        window.location.assign(
            `/wedding/${encodeURIComponent(updatedList.shortUrl)}`,
        );
    } else {
        window.location.reload();
    }
};
</script>

<style scoped>
.wedding-public-status.v-btn--disabled {
    opacity: 1;
}

.wedding-share-button.is-standalone {
    background: var(--wedding-paper, #fff);
    border: 1px solid var(--wedding-accent, #083c62);
    color: var(--wedding-accent, #083c62);
    font-size: 0.95rem;
    letter-spacing: normal;
    min-height: 3rem;
    text-transform: none;
}
.wedding-share-button.is-standalone:hover,
.wedding-share-button.is-standalone:focus-visible {
    background: var(--wedding-accent-light, #e1eef7);
}
</style>
