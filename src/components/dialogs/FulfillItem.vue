<template>
    <v-btn
        :prepend-icon="item.fulfillment ? mdiGiftOffOutline : mdiGiftOutline"
        :variant="variant"
        :loading="instant && loading"
        @click="handleActivate"
    >
        {{
            item.fulfillment
                ? item.fulfillment.name || "Fulfilled"
                : item.allowContributions
                  ? "Contribute"
                  : "Fulfill"
        }}
    </v-btn>

    <v-dialog max-width="500px" v-model="dialogOpen">
        <template v-slot:default="{ isActive }">
            <v-card
                :title="item.allowContributions ? 'Contribute' : 'Fulfill Item'"
                v-if="!item.fulfillment"
            >
                <v-card-text>
                    <template v-if="item.allowContributions">
                        <v-text-field
                            label="Name"
                            v-model.trim="name"
                            maxlength="32"
                            counter
                            autofocus
                        />
                        <div class="d-flex align-start ga-2">
                            <v-text-field
                                label="Amount contributed"
                                v-model.number="amount"
                                type="number"
                                min="0.01"
                                step="0.01"
                                :prefix="currencySymbol"
                                @keyup.enter="contributeItem"
                            />
                            <v-btn
                                v-if="item.price > 0 && remainingAmount > 0"
                                class="mt-2"
                                variant="tonal"
                                @click="amount = remainingAmount"
                            >
                                {{ fullPriceButtonText }}
                            </v-btn>
                        </div>
                        <div class="text-body-2">
                            Contributions are recorded here; arrange payment
                            with the group separately.
                        </div>
                    </template>
                    <template v-else>
                        <v-text-field
                            label="Your name (optional)"
                            v-model="name"
                            autofocus
                            @keyup.enter="fulfillItem"
                            maxlength="32"
                            counter
                        />
                        <b>Thank you!</b>
                        This helps other viewers avoid duplicates. The list
                        owner sees fulfilled gifts only if they enable Spoil
                        surprises.
                    </template>

                    <v-alert
                        v-if="alert"
                        type="error"
                        border="start"
                        elevation="2"
                        :icon="mdiAlert"
                        :title="alert.title"
                        :text="alert.text"
                        class="mt-4"
                    />
                </v-card-text>
                <v-card-actions>
                    <v-btn text="Cancel" @click="isActive.value = false" />
                    <v-btn
                        color="primary"
                        :text="
                            item.allowContributions ? 'Contribute' : 'Fulfill'
                        "
                        @click="
                            item.allowContributions
                                ? contributeItem()
                                : fulfillItem()
                        "
                        variant="elevated"
                        :loading="loading"
                    />
                </v-card-actions>
            </v-card>
            <v-card title="Unfulfill Item" v-else>
                <v-card-text>
                    Are you sure you want to do this? It can be undone at any
                    time

                    <v-alert
                        v-if="alert"
                        type="error"
                        border="start"
                        elevation="2"
                        :icon="mdiAlert"
                        :title="alert.title"
                        :text="alert.text"
                        class="mt-4"
                    />
                </v-card-text>
                <v-card-actions>
                    <v-btn text="Cancel" @click="isActive.value = false" />
                    <v-btn
                        color="primary"
                        text="Unfulfill"
                        @click="unfulfillItem"
                        variant="elevated"
                        :loading="loading"
                    />
                </v-card-actions>
            </v-card>
        </template>
    </v-dialog>
</template>

<script>
import { mdiAlert, mdiGiftOffOutline, mdiGiftOutline } from "@mdi/js";
import { useStore } from "@nanostores/vue";
import {
    VAlert,
    VBtn,
    VCard,
    VCardActions,
    VCardText,
    VDialog,
    VTextField,
} from "vuetify/components";
import { user as userStore } from "@/stores/auth";
import { handleFetch } from "@/utils/handleFetch";

export default {
    title: "ListDialog",
    components: {
        VDialog,
        VCard,
        VCardText,
        VCardActions,
        VBtn,
        VAlert,
        VTextField,
    },
    props: {
        item: {
            type: Object,
            default: () => ({}),
        },
        currency: {
            type: String,
            default: "GBP",
        },
        variant: {
            type: String,
            default: "elevated",
        },
        instant: {
            type: Boolean,
            default: false,
        },
    },
    data() {
        return {
            alert: false,
            dialogOpen: false,
            loading: false,
            mdiAlert,
            mdiGiftOutline,
            mdiGiftOffOutline,
            amount: null,
            name: "",
            user: useStore(userStore),
        };
    },
    computed: {
        currencySymbol() {
            return new Intl.NumberFormat("en-GB", {
                style: "currency",
                currency: this.currency,
            })
                .formatToParts(0)
                .find((part) => part.type === "currency")?.value;
        },
        remainingAmount() {
            return Math.max(
                0,
                Math.round(
                    (Number(this.item.price || 0) -
                        Number(this.item.contributionTotal || 0)) *
                        100,
                ) / 100,
            );
        },
        fullPriceButtonText() {
            if (!this.item.price || this.item.price <= 0) return "Full price";
            const label = this.item.contributionTotal
                ? "Remaining"
                : "Full price";
            const amount = new Intl.NumberFormat("en-GB", {
                style: "currency",
                currency: this.currency,
            }).format(this.remainingAmount);
            return `${label} ${amount}`;
        },
    },
    methods: {
        handleActivate() {
            if (this.instant) {
                if (this.item.fulfillment) {
                    this.unfulfillItem();
                } else {
                    this.fulfillItem();
                }
                return;
            }

            this.dialogOpen = true;
        },
        async fulfillItem() {
            this.loading = true;
            this.alert = false;
            let result;
            try {
                const [resp, fulfillError] = await handleFetch(
                    "/api/content/item/fulfillment",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            itemId: this.item.id,
                            name: this.name !== "" ? this.name : null,
                        }),
                    },
                );

                if (fulfillError) {
                    this.alert = {
                        text:
                            fulfillError.message ||
                            "An unknown error occurred.",
                        title: "Error",
                    };
                    this.loading = false;
                    return;
                }

                result = resp.fulfillment;
            } catch (e) {
                this.alert = {
                    text: e.message || "An unknown error occurred.",
                    title: "Error",
                };
                this.loading = false;
                return;
            }

            this.$emit("fulfillItem", {
                ...result,
                itemId: this.item.id,
            });

            this.dialogOpen = false;
            this.loading = false;
        },
        async contributeItem() {
            this.loading = true;
            this.alert = false;
            try {
                const [resp, error] = await handleFetch(
                    "/api/content/item/fulfillment",
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            itemId: this.item.id,
                            amount: Number(this.amount),
                            name: this.name,
                        }),
                    },
                );
                if (error) {
                    this.alert = {
                        text: error.message || "An unknown error occurred.",
                        title: "Error",
                    };
                    this.loading = false;
                    return;
                }
                this.$emit("contributeItem", {
                    itemId: this.item.id,
                    contributionTotal: resp.contributionTotal,
                    contributionCount: resp.contributionCount,
                    contribution: resp.contribution,
                });
                this.dialogOpen = false;
                this.amount = null;
                this.name = "";
            } catch (error) {
                this.alert = {
                    text: error.message || "An unknown error occurred.",
                    title: "Error",
                };
            }
            this.loading = false;
        },
        async unfulfillItem() {
            this.loading = true;
            this.alert = false;
            try {
                const [, unfulfillError] = await handleFetch(
                    "/api/content/item/fulfillment",
                    {
                        method: "DELETE",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            fulfillmentId: this.item.fulfillment.id,
                            itemId: this.item.id,
                        }),
                    },
                );

                if (unfulfillError) {
                    this.alert = {
                        text:
                            unfulfillError.message ||
                            "An unknown error occurred.",
                        title: "Error",
                    };
                    this.loading = false;
                    return;
                }
            } catch (e) {
                this.alert = {
                    text: e.message || "An unknown error occurred.",
                    title: "Error",
                };
                this.loading = false;
                return;
            }

            this.$emit("unfulfillItem");

            this.dialogOpen = false;
            this.loading = false;
        },
    },
    mounted() {
        if (this.user?.name) {
            this.name = this.user.name.split(" ")[0];
        }
    },
};
</script>
