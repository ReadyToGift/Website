<template>
    <div class="loader-outer" v-if="!list && !newItem.notFound">
        <div class="loader-inner">
            <v-progress-circular
                indeterminate
                size="80"
                width="8"
                color="primary"
                class="big-loader"
                rounded
            />
            <h1 class="loader-label">Loading list…</h1>
        </div>
    </div>
    <template v-else-if="!newItem.notFound">
        <div class="page-content">
            <PWAPrompt class="mb-5" />
            <ListCard
                :header="true"
                :list="list"
                :communityItems="communityItems"
                :quickCreateURL="quickCreateURL"
                :own-list="wishlistOwner"
                :itemLimitReached="itemLimitReached"
                @itemLimitReached="itemLimitReachedDialog"
                @quickCreate="quickCreate"
                @updateList="updateList"
                @newItem="addItem"
            />
            <div class="filters">
                <v-switch
                    label="Show Fulfilled"
                    v-model="showFulfilled"
                    inset
                    v-if="!wishlistOwner"
                />
            </div>
            <v-alert
                v-if="!wishlistOwner"
                type="info"
                :icon="mdiInformation"
                elevation="2"
                class="mt-5"
                text="The list owner sees fulfilled gifts only if they enable Spoil surprises."
                color="primary"
            >
                <template v-slot:text>
                    Mark anything as fulfilled if you've purchased or plan to
                    purchase it. This helps other visitors avoid duplicates.
                    <br><br>
                    <template v-if="list.spoilSurprises">
                        The owner will see fulfilled and contributed items as
                        they have spoiled surprises enabled.
                    </template>
                    <template v-else>
                        The owner won't see fulfilled items unless they enable
                        spoil surprises.
                    </template>
                </template>
            </v-alert>

            <div class="items" v-if="itemGroups.length">
                <div
                    class="item-group"
                    v-for="itemGroup in itemGroups"
                    :key="itemGroup.id"
                >
                    <h3>{{ itemGroup.title }}</h3>
                    <v-divider color="outline" :opacity="0.55" />
                    <div class="item-group-items">
                        <ListItem
                            v-for="item in itemGroup.items"
                            :key="item.id"
                            :item="item"
                            :list="list"
                            :wishlistOwner="wishlistOwner"
                            :currency="list.currency"
                            @itemLimitReached="itemLimitReachedDialog"
                            @removeItem="removeItem(item.id)"
                            @editItem="editItem($event)"
                            @fulfillItem="fulfillItem($event)"
                            @contributeItem="contributeItem($event)"
                            @unfulfillItem="unfulfillItem($event)"
                            @removeContribution="removeContribution($event)"
                        />
                    </div>
                </div>
            </div>
            <div class="no-items" v-else>
                <v-spacer height="20" />
                <v-alert
                    type="info"
                    :icon="mdiInformation"
                    elevation="2"
                    class="mt-5"
                    color="primary"
                >
                    <template
                        v-slot:text
                        v-if="list.items && list.items.length"
                    >
                        Items exist on this list, but they've all been
                        fulfilled. Lucky them!
                    </template>
                    <template v-slot:text v-else>
                        No items currently exist in this list.
                        <template v-if="wishlistOwner"> Add some! </template>
                    </template>
                </v-alert>
            </div>
        </div>
        <Teleport
            v-if="user"
            to="#app-floating-create-actions"
            :disabled="$vuetify.display.mobile && !appConfig.quackbackUrl"
            defer
        >
            <div :class="{ 'add-item-fab': !$vuetify.display.mobile }">
                <ModifyItem
                    ref="modifyItemDialog"
                    :list="list"
                    :currency="list.currency"
                    :hide-activator="$vuetify.display.mobile"
                    :quickCreateURL="quickCreateURL"
                    :wishlist-owner="wishlistOwner"
                    :item-limit-reached="itemLimitReached"
                    @itemLimitReached="itemLimitReachedDialog"
                    @unsetQuickCreateURL="resetQuickCreateURL"
                    @newItem="addItem"
                    @updateList="updateList"
                />
            </div>
        </Teleport>
    </template>
    <NotFound v-else />
</template>

<script>
import { mdiInformation } from "@mdi/js";
import { useStore } from "@nanostores/vue";
import {
    VAlert,
    VDivider,
    VProgressCircular,
    VSpacer,
    VSwitch,
} from "vuetify/components";
import ModifyItem from "@/components/dialogs/ModifyItem.vue";
import ListCard from "@/components/ListCard.vue";
import ListItem from "@/components/ListItem.vue";
import PWAPrompt from "@/components/PWAPrompt.vue";
import {
    previouslyLoggedInUserID as previouslyLoggedInUserIDStore,
    user as userStore,
} from "@/stores/auth";
import {
    billing as billingStore,
    limits as limitsStore,
} from "@/stores/billing";
import { config } from "@/stores/config";
import { formatter as currencyFormatter } from "@/stores/currency";
import { create as createDialog } from "@/stores/dialogs";
import { quickAction as quickActionStore } from "@/stores/quickActions";
import { $prefs, addToHistory, removeFromHistory } from "@/stores/prefs";
import {
    setCount as setListCount,
    userLists as userListsStore,
} from "@/stores/userLists";
import { handleFetch } from "@/utils/handleFetch";
import NotFound from "../../404/_NotFound.vue";

export default {
    components: {
        ListCard,
        ListItem,
        ModifyItem,
        VSwitch,
        VAlert,
        VDivider,
        VSpacer,
        VProgressCircular,
        NotFound,
        PWAPrompt,
    },
    data() {
        return {
            addToHistory,
            appConfig: useStore(config),
            communityItems: [],
            currencyFormatter,
            createDialog,
            fulfillments: [],
            billing: useStore(billingStore),
            list: false,
            limits: useStore(limitsStore),
            loadedAsAuthor: false,
            loading: {
                value: 0,
                bufferValue: 0,
                max: 3,
                status: "Loading list",
            },
            mdiInformation,
            newItem: {
                description: "",
                image: "",
                price: 0,
                priority: "none",
                title: "",
                url: "",
            },
            notFound: false,
            userLists: useStore(userListsStore),
            priceGroups: [
                0, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000,
            ],
            prefs: useStore($prefs),
            previouslyLoggedInUserID: useStore(previouslyLoggedInUserIDStore),
            showFulfilled: import.meta.env.SSR
                ? true
                : localStorage.getItem("showFulfilled") !== "false",
            sort: "price",
            user: useStore(userStore),
            quickCreateURL: null,
        };
    },
    computed: {
        itemLimitReached() {
            return (
                this.wishlistOwner &&
                this.list.itemCount >= this.limits.itemsPerList &&
                this.limits.itemsPerList != -1
            );
        },
        itemGroups() {
            if (!this.list) return [];
            const items = this.list.items || [];

            const groups = this.priceGroups
                .map((price, index) => {
                    const lowerBound =
                        index === 0 ? 0 : this.priceGroups[index - 1];
                    const upperBound = price;

                    const title =
                        price === 0
                            ? "Flexible Gifts"
                            : this.currencyFormatter(this.list.currency)
                                  .format(lowerBound)
                                  .split(".")[0] +
                              " - " +
                              this.currencyFormatter(this.list.currency)
                                  .format(upperBound)
                                  .split(".")[0];

                    return {
                        id: price,
                        items: items
                            .filter((item) => {
                                if (
                                    !this.showFulfilled &&
                                    !this.wishlistOwner &&
                                    item.fulfillment
                                )
                                    return false; // skip it
                                if (
                                    (item.price >= lowerBound &&
                                        item.price < upperBound &&
                                        item.price !== 0) ||
                                    (item.price === 0 && upperBound === 0)
                                ) {
                                    return item;
                                }
                            })
                            .sort((a, b) => {
                                if (!this.wishlistOwner) {
                                    if (a.fulfillment && !b.fulfillment)
                                        return 1;
                                    if (!a.fulfillment && b.fulfillment)
                                        return -1;
                                }

                                if (this.sort === "price") {
                                    return a.price - b.price;
                                }
                                return a.title.localeCompare(b.title);
                            }),
                        title,
                    };
                })
                .filter((group) => group.items.length);

            const itemsAboveLargestPriceGroup = items.filter((item) => {
                if (
                    !this.showFulfilled &&
                    !this.wishlistOwner &&
                    item.fulfillment
                )
                    return false;
                if (
                    item.price >= this.priceGroups[this.priceGroups.length - 1]
                ) {
                    return item;
                }
            });

            if (itemsAboveLargestPriceGroup.length) {
                groups.push({
                    id: "above",
                    items: itemsAboveLargestPriceGroup,
                    title:
                        this.currencyFormatter(this.list.currency)
                            .format(
                                this.priceGroups[this.priceGroups.length - 1],
                            )
                            .split(".")[0] + "+",
                });
            }

            if (
                (!this.wishlistOwner || this.list.spoilSurprises) &&
                this.communityItems.length
            ) {
                groups.push({
                    id: "contributed",
                    items: [...this.communityItems].sort((a, b) =>
                        this.sort === "price"
                            ? a.price - b.price
                            : a.title.localeCompare(b.title),
                    ),
                    title: "Gifts from others",
                });
            }

            return groups;
        },
        wishlistOwner() {
            if (this.loadedAsAuthor) return true;

            const userID = this.user?.id;
            const authorID = this.list?.author;

            return Boolean(userID && authorID && userID === authorID);
        },
    },
    methods: {
        openPendingQuickAction(request = quickActionStore.get()) {
            if (
                request?.type !== "create-item" ||
                !this.$refs.modifyItemDialog
            ) {
                return;
            }

            quickActionStore.set(null);
            this.$refs.modifyItemDialog.openDialog();
        },
        resetQuickCreateURL() {
            const { quickCreateURL, ...remainingQueries } = Object.fromEntries(
                new URLSearchParams(window.location.search),
            );
            if (quickCreateURL) {
                const newQueryString = new URLSearchParams(
                    remainingQueries,
                ).toString();
                const newURL =
                    window.location.pathname +
                    (newQueryString ? `?${newQueryString}` : "");
                window.history.replaceState({}, document.title, newURL);
            }
        },
        itemLimitReachedDialog() {
            if (!config.get().enableBilling) {
                createDialog({
                    actions: [
                        {
                            action: "close",
                            color: "primary",
                            text: "Okay",
                            variant: "elevated",
                        },
                    ],
                    text: `You have used ${this.list.itemCount}/${this.limits.itemsPerList} of your limit of items in a list
                    Please remove some items before adding more.`,
                    title: "Item limit reached",
                    variant: "warning",
                });
            } else if (this.billing.isPro) {
                createDialog({
                    actions: [
                        {
                            action: "close",
                            color: "primary",
                            text: "Okay",
                            variant: "elevated",
                        },
                        {
                            to: "/contact",
                            closeAfterAction: true,
                            color: "secondary",
                            text: "Contact",
                        },
                    ],
                    text: `You have used ${this.list.itemCount}/${this.limits.itemsPerList} of your limit of items in a list
                    Please remove some items, or contact support if you'd like this limit raised.`,
                    title: "Item limit reached",
                    variant: "warning",
                });
            } else {
                createDialog({
                    actions: [
                        {
                            action: "close",
                            color: "primary",
                            text: "Okay",
                            variant: "elevated",
                        },
                        {
                            to: "/dash/settings/billing",
                            closeAfterAction: true,
                            color: "secondary",
                            text: "Upgrade",
                        },
                    ],
                    text: `You have used ${this.list.itemCount}/${this.limits.itemsPerList} of your limit of items in a list
                    Please remove some items, or upgrade your plan.`,
                    title: "Item limit reached",
                    variant: "warning",
                });
            }
        },
        quickCreate(url) {
            if (this.itemLimitReached) {
                this.itemLimitReachedDialog();
                return;
            }
            this.quickCreateURL = url;
        },
        async updateList(data) {
            this.list.title = data.list.title;
            this.list.description = data.list.description;
            this.list.currency = data.list.currency;
            this.list.shortUrl = data.list.shortUrl;
            this.list.itemCount = data.list.itemCount;
            this.list.updatedAt = data.list.updatedAt;
            this.list.private = data.list.private;
            this.list.spoilSurprises = data.list.spoilSurprises;
        },
        addItem(data) {
            if (data.item.communityList) {
                this.communityItems.push(data.item);
            } else {
                this.list.items.push(data.item);
                this.list.itemCount = this.list.items.length;
            }
            this.showFulfilled = true;
            this.$nextTick(() => {
                setTimeout(() => {
                    const newItem = document.body.querySelector(
                        `[data-item-id="${data.item.id}"]`,
                    );
                    newItem.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                    });
                }, 500);
            });
        },
        editItem(data) {
            if (data.item.communityList) {
                this.communityItems = this.communityItems.map((item) => {
                    if (item.id === data.item.id) {
                        return data.item;
                    }
                    return item;
                });
            } else {
                this.list.items = this.list.items.map((item) => {
                    if (item.id === data.item.id) {
                        return data.item;
                    }
                    return item;
                });
            }
            this.$nextTick(() => {
                setTimeout(() => {
                    const newItem = document.body.querySelector(
                        `[data-item-id="${data.item.id}"]`,
                    );
                    newItem.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                    });
                }, 500);
            });
        },
        async removeItem(id) {
            if (this.communityItems.find((item) => item.id === id)) {
                this.communityItems = this.communityItems.filter(
                    (item) => item.id !== id,
                );
                return;
            } else {
                this.list.items = this.list.items.filter(
                    (item) => item.id !== id,
                );
                this.list.itemCount = this.list.items.length;
            }
        },
        fulfillItem(data) {
            const itemId = data.itemId || data.item?.id || data.item;
            this.list.items = this.list.items.map((item) => {
                if (item.id === itemId) {
                    item.fulfillment = data;
                }
                return item;
            });

            if (this.showFulfilled === true) {
                this.$nextTick(() => {
                    const el = document.body.querySelector(
                        `[data-item-id="${itemId}"]`,
                    );
                    el?.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                    });
                });
            }
        },
        unfulfillItem(itemId) {
            this.list.items = this.list.items.map((item) => {
                if (item.id === itemId) {
                    item.fulfillment = null;
                }
                return item;
            });

            this.$nextTick(() => {
                const el = document.body.querySelector(
                    `[data-item-id="${itemId}"]`,
                );
                el?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                });
            });
        },
        contributeItem(data) {
            this.list.items = this.list.items.map((item) =>
                item.id === data.itemId
                    ? {
                          ...item,
                          contributionTotal: data.contributionTotal,
                          contributionCount: data.contributionCount,
                          contributions: [
                              ...(item.contributions || []),
                              data.contribution,
                          ],
                      }
                    : item,
            );
        },
        async removeContribution({ itemId, contributionId }) {
            const confirmation = await this.createDialog({
                actions: [
                    { action: "close", text: "Cancel" },
                    { action: "close", color: "error", text: "Remove" },
                ],
                async: true,
                text: "Remove this contribution? The total will be updated for everyone.",
                title: "Remove contribution?",
                variant: "warning",
            });
            if (confirmation.action !== "Remove") return;

            const [, error] = await handleFetch(
                "/api/content/item/fulfillment",
                {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ fulfillmentId: contributionId }),
                },
            );
            if (error) {
                this.createDialog({
                    actions: [
                        { action: "close", color: "primary", text: "Okay" },
                    ],
                    text:
                        error.message ||
                        "Unable to remove this contribution.",
                    title: "Could not remove contribution",
                    variant: "warning",
                });
                return;
            }

            this.list.items = this.list.items.map((item) => {
                if (item.id !== itemId) return item;
                const contributions = (item.contributions || []).filter(
                    (contribution) => contribution.id !== contributionId,
                );
                return {
                    ...item,
                    contributions,
                    contributionCount: contributions.length,
                    contributionTotal: contributions.reduce(
                        (total, contribution) => total + contribution.amount,
                        0,
                    ),
                };
            });
        },
        async createAvoidSpoilersDialog(list) {
            if (
                !this.user &&
                this.previouslyLoggedInUserID &&
                list.author === this.previouslyLoggedInUserID
            ) {
                const dialogResponse = await this.createDialog({
                    actions: [
                        {
                            action: () => {
                                previouslyLoggedInUserIDStore.set(null);
                            },
                            closeAfterAction: true,
                            color: "error",
                            text: "Continue Anyway",
                            variant: "text",
                        },
                        {
                            action: async () => {
                                this.$router.push({
                                    path: "/dash/login",
                                    query: {
                                        redirect:
                                            window.location.pathname +
                                            window.location.search,
                                    },
                                });
                            },
                            closeAfterAction: true,
                            color: "primary",
                            text: "Log In",
                            variant: "elevated",
                        },
                    ],
                    async: true,
                    opaque: true,
                    persistent: true,
                    text: "It appears you may have created this list. Would you like to log in, to avoid spoilers?",
                    title: "Warning",
                    variant: "warning",
                });

                return dialogResponse.action === "Continue Anyway";
            }
            return true;
        },
        async getList({ listId, sort = "price" }) {
            this.loading = {
                ...this.loading,
                status: "Getting list",
                value: 0,
                bufferValue: 1,
            };
            const query = new URLSearchParams({ sort });
            if (typeof listId === "string" && listId) {
                query.set("listId", listId);
            }
            const [listData, listError] = await handleFetch(
                `/api/content/list?${query.toString()}`,
            );

            if (listError) {
                const error = new Error(
                    listError.message || "Failed to get list",
                );
                error.code = listError.status;
                throw error;
            }

            this.loading = {
                ...this.loading,
                status: "Getting community items",
                value: 1,
                bufferValue: 2,
            };

            this.loading = {
                ...this.loading,
                status: "Getting fulfillments",
                value: 2,
                bufferValue: 3,
            };

            this.loading = {
                ...this.loading,
                status: "Finishing up",
                value: 2,
                bufferValue: 3,
            };

            this.loading = {
                ...this.loading,
                status: "Getting community items",
                value: 3,
                bufferValue: 3,
            };

            return {
                list: listData.list,
                loadedAsAuthor: listData.loadedAsAuthor,
                fulfillments: listData.fulfillments,
                communityItems: listData.communityItems,
            };
        },
        async setList({ listData }) {
            try {
                this.list = listData.list;
                this.loadedAsAuthor = listData.loadedAsAuthor;
                this.fulfillments = listData.fulfillments;
                this.communityItems = listData.communityItems;
                window.document.title = `${this.list.title} - ReadyTo.Gift`;
                this.$nextTick(() => this.openPendingQuickAction());

                this.addToHistory({
                    author: this.list.author,
                    id: this.list.id,
                    subtitle: `By ${this.list.authorName}`,
                    title: this.list.title,
                });
            } catch (error) {
                if (error?.code === 404) {
                    this.newItem.notFound = true;
                    return;
                }
                console.error(error);
                this.createDialog({
                    actions: [
                        {
                            action: "close",
                            color: "primary",
                            text: "OK",
                        },
                    ],
                    text:
                        "An error occurred while trying to load this list. Please try again later. " +
                        error.message,
                    title: "Error",
                    variant: "error",
                });
            }
        },
        async loadList(listId) {
            try {
                const listData = await this.getList({
                    listId,
                    user: this.user,
                });
                if (listId !== this.$route.params.listId) return;
                if (listData?.list) {
                    const continueAnyway = await this.createAvoidSpoilersDialog(
                        listData.list,
                    );
                    if (!continueAnyway) {
                        return; // redirected to login
                    }
                }
                if (listId !== this.$route.params.listId) return;
                await this.setList({ listData });
                this.quickCreateURL = this.quickCreateURLParam;
            } catch (error) {
                if (listId !== this.$route.params.listId) return;
                if (error.code === 404) {
                    removeFromHistory(listId);
                    this.newItem.notFound = true;
                    return;
                }
            }
        },
    },
    watch: {
        showFulfilled(val) {
            localStorage.setItem("showFulfilled", val);
        },
        async "$route.params.listId"(listId) {
            if (!listId) return;
            this.list = false;
            this.communityItems = [];
            this.fulfillments = [];
            this.newItem.notFound = false;
            await this.loadList(listId);
        },
    },
    async created() {
        if (import.meta.env.SSR) return;
    },
    async mounted() {
        this.quickActionUnsubscribe = quickActionStore.subscribe((request) => {
            this.openPendingQuickAction(request);
        });

        const route = this.$route;
        const { listId } = route.params;
        if (!this.list) {
            await this.loadList(listId);
        }

        if (this.user) {
            const [listsData, listsError] =
                await handleFetch("/api/content/lists");

            if (!listsError && listsData?.lists) {
                const ownLists = listsData.lists.filter(
                    (list) => list.author === this.user.id,
                );
                const publicLists = ownLists.filter((list) => !list.private);
                const privateLists = ownLists.filter((list) => list.private);

                setListCount({
                    private: privateLists.length,
                    public: publicLists.length,
                });
            }
        }
        this.quickCreateURL = route.query.quickCreateURL || null;
    },
    beforeUnmount() {
        this.quickActionUnsubscribe?.();
    },
};
</script>

<style lang="scss" scoped>
main {
    .page-content {
        width: var(--section-width);
        margin: 0 auto;
        padding: 2rem 0;
    }

    .loader-outer {
        min-height: 70vh;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .loader-inner {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2rem;
    }
    .big-loader {
        margin-bottom: 1rem;
    }
    .loader-label {
        font-size: 1.5rem;
        color: rgb(var(--v-theme-primary-accent));
        font-weight: 500;
        text-align: center;
    }

    .list-header {
        padding: 1rem;
        h1 {
            word-break: break-word;
            white-space: pre-wrap;
        }

        .mobile-list-buttons {
            text-align: center;
        }
    }

    .filters {
        display: flex;
        justify-content: flex-end;
    }

    .items {
        margin-top: 1rem;
        .item-group {
            h3 {
                color: rgb(var(--v-theme-on-background));
                font-size: 2rem;
                margin-top: 2rem;
            }
            hr {
                margin: 0.5rem 0 1rem;
            }
            .item-group-items {
                display: flex;
                flex-direction: column;
                gap: 1rem;
            }
        }
    }

    .add-item-fab {
        position: sticky;
        bottom: calc(1.5rem + var(--v-layout-bottom) + env(safe-area-inset-bottom));
        right: 3rem;
        width: fit-content;
        margin-left: auto;
        padding-top: 1rem;
        
    }

    @media screen and (max-width: 768px) {
        .page-content {
            .list-header {
                h1 {
                    flex-direction: column;
                    align-items: start;
                }
            }
        }

        .add-item-fab {
            right: calc((100% - var(--section-width)) / 2);
        }
    }
}
</style>
