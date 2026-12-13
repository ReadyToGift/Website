<template>
    <div class="page-content">
        <PWAPrompt />
        <v-card color="surface" variant="flat" class="pa-0 mb-4">
            <v-card-item class="px-0">
                <template v-slot:title>
                    <h1 class="mb-0">
                        {{ savedOnly ? "Saved lists" : "Your lists" }}
                    </h1>
                </template>
                <template v-if="!savedOnly" v-slot:append>
                    <CreateList
                        ref="createListDialog"
                        @createList="createList"
                        :private="tab === 'private'"
                        :list-type="tab === 'wedding' ? 'wedding' : 'standard'"
                        :hide-activator="$vuetify.display.mobile"
                    />
                </template>
            </v-card-item>
            <v-card-text class="px-0" v-if="prefs.listSorting">
                <div class="sorting">
                    <v-btn-group
                        variant="flat"
                        color="primary-container"
                        border
                        class="border-outline border-opacity-100"
                        divided
                    >
                        <v-btn
                            ref="sortTypeButton"
                            class="border-outline border-opacity-100"
                        >
                            {{ prefs.listSorting.type.name }}
                            <v-menu
                                activator="parent"
                                location="bottom start"
                                transition="fade-transition"
                            >
                                <v-list
                                    bg-color="surface-container-low"
                                    border
                                    rounded="xl"
                                    :items="sorting.typeOptions"
                                    item-title="name"
                                    item-value="value"
                                    class="py-0 mt-2 border-outline border-opacity-100"
                                    return-object=""
                                    @update:selected="setSortType"
                                />
                            </v-menu>
                        </v-btn>
                        <v-btn
                            :icon="
                                newUserPrefs?.listSorting.order === 'asc'
                                    ? mdiSortAscending
                                    : mdiSortDescending
                            "
                            :aria-label="
                                newUserPrefs?.listSorting.order === 'asc'
                                    ? 'Sort descending'
                                    : 'Sort ascending'
                            "
                            @click="toggleSortDirection"
                        />
                    </v-btn-group>
                    <v-select
                        :items="sorting.typeOptions"
                        item-title="text"
                        item-value="value"
                        v-model="newUserPrefs.listSorting.type"
                        return-object
                        hide-details
                        :menu-props="{
                            activator: $refs.sortTypeButton,
                            closeOnClick: true,
                        }"
                        v-show="false"
                    />
                </div>
            </v-card-text>
        </v-card>
        <v-card variant="tonal" class="mb-4" v-if="quickCreateURL">
            <v-card-text>
                <p>Select or create a list to add the following item to:</p>
                <strong>URL:</strong> {{ quickCreateURL }}
            </v-card-text>
        </v-card>

        <v-sheet v-if="!savedOnly" elevation="0">
            <v-tabs
                color="primary"
                v-model="tab"
                :stacked="$vuetify.display.mobile"
                :align-tabs="$vuetify.display.mobile ? 'center' : 'left'"
            >
                <v-tab value="public" :prepend-icon="mdiEarth">
                    Public {{ $vuetify.display.mobile ? "" : "Lists" }}
                    <v-chip
                        rounded="pill"
                        variant="flat"
                        :color="
                            tab === 'public'
                                ? 'primary-container'
                                : 'surface-container'
                        "
                        :class="$vuetify.display.mobile ? 'mt-2 mb-2' : 'ml-2'"
                        :size="$vuetify.display.mobile ? 'x-small' : 'small'"
                    >
                        <template v-if="loading"> - </template>
                        <template v-else>
                            <template
                                v-if="
                                    limits.publicLists && limits.publicLists > 0
                                "
                            >
                                {{ userLists.quotaCount.public }}/{{
                                    limits.publicLists
                                }}
                            </template>
                            <template v-else>
                                {{ userLists.listCount.public }}
                            </template>
                        </template>
                    </v-chip>
                </v-tab>
                <v-tab value="private" :prepend-icon="mdiLock">
                    Private {{ $vuetify.display.mobile ? "" : "Lists" }}
                    <v-chip
                        rounded="pill"
                        variant="flat"
                        :color="
                            tab === 'private'
                                ? 'primary-container'
                                : 'surface-container'
                        "
                        :class="$vuetify.display.mobile ? 'mt-2 mb-2' : 'ml-2'"
                        :size="$vuetify.display.mobile ? 'x-small' : 'small'"
                    >
                        <template v-if="loading"> - </template>
                        <template v-else>
                            <template
                                v-if="
                                    limits.privateLists &&
                                    limits.privateLists > 0
                                "
                            >
                                {{ userLists.quotaCount.private }}/{{
                                    limits.privateLists
                                }}
                            </template>
                            <template v-else>
                                {{ userLists.listCount.private }}
                            </template>
                        </template>
                    </v-chip>
                </v-tab>
                <v-tab
                    value="wedding"
                    :prepend-icon="mdiHeart"
                    :disabled="!!quickCreateURL"
                >
                    Wedding {{ $vuetify.display.mobile ? "" : "Lists" }}
                    <v-chip
                        rounded="pill"
                        variant="tonal"
                        :class="$vuetify.display.mobile ? 'mt-2 mb-2' : 'ml-2'"
                        :size="$vuetify.display.mobile ? 'x-small' : 'small'"
                    >
                        {{ weddingLists.length }}
                    </v-chip>
                </v-tab>
            </v-tabs>

            <v-divider color="outline-variant" :opacity="0.55" />

            <v-tabs-window v-model="tab">
                <v-tabs-window-item value="public">
                    <template v-if="!loading">
                        <v-list>
                            <ListCard
                                v-for="list in publicLists"
                                :key="list.id"
                                :list="list"
                                :quickCreateURL="quickCreateURL"
                                :ownList="user && list.author === user.id"
                            />
                        </v-list>
                        <v-alert
                            v-if="publicLists.length === 0"
                            type="info"
                            border="start"
                            dense
                        >
                            There are no public lists available. Create a new
                            list and make it public to share it with others!
                        </v-alert>
                    </template>
                    <template v-else>
                        <v-skeleton-loader type="list-item-two-line" />
                        <v-skeleton-loader type="list-item-two-line" />
                        <v-skeleton-loader type="list-item-two-line" />
                    </template>
                </v-tabs-window-item>
                <v-tabs-window-item value="private">
                    <template v-if="!loading">
                        <v-list>
                            <ListCard
                                v-for="list in privateLists"
                                :key="list.id"
                                :list="list"
                                :quickCreateURL="quickCreateURL"
                                :ownList="user && list.author === user.id"
                            />
                        </v-list>
                        <v-alert
                            v-if="privateLists.length === 0"
                            type="info"
                            border="start"
                            dense
                        >
                            You have no private lists. Create one to keep it
                            hidden from others!
                        </v-alert>
                    </template>
                    <template v-else>
                        <v-skeleton-loader type="list-item-two-line" />
                        <v-skeleton-loader type="list-item-two-line" />
                        <v-skeleton-loader type="list-item-two-line" />
                    </template>
                </v-tabs-window-item>
                <v-tabs-window-item value="wedding">
                    <v-list>
                        <ListCard
                            v-for="list in weddingLists"
                            :key="list.id"
                            :list="list"
                            :own-list="true"
                        />
                    </v-list>
                    <v-alert v-if="!loading && !weddingLists.length" type="info" border="start" dense>
                        Create a wedding wishlist to get started.
                    </v-alert>
                </v-tabs-window-item>
            </v-tabs-window>
        </v-sheet>
        <template v-else-if="!loading">
            <v-list v-if="savedLists.length">
                <ListCard
                    v-for="list in savedLists"
                    :key="list.id"
                    :list="list"
                />
            </v-list>
            <v-alert v-else type="info" border="start" dense>
                You have no saved lists. Tap Save on a wishlist to find it here.
            </v-alert>
        </template>
        <template v-else>
            <v-skeleton-loader type="list-item-two-line" />
            <v-skeleton-loader type="list-item-two-line" />
            <v-skeleton-loader type="list-item-two-line" />
        </template>
    </div>
</template>

<script setup>
import {
    mdiEarth,
    mdiLock,
    mdiHeart,
    mdiSortAscending,
    mdiSortDescending,
} from "@mdi/js";
import { useStore } from "@nanostores/vue";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import CreateList from "@/components/dialogs/CreateList.vue";
import ListCard from "@/components/ListCard.vue";
import PWAPrompt from "@/components/PWAPrompt.vue";
import { user as userStore } from "@/stores/auth";
import { limits as limitsStore } from "@/stores/billing";
import { create as createDialog } from "@/stores/dialogs";
import { quickAction, selectedListType } from "@/stores/quickActions";
import { $prefs, updatePrefs as updateUserPrefs } from "@/stores/prefs";
import {
    setCount as setListsCount,
    userLists as userListsStore,
} from "@/stores/userLists";
import { handleFetch } from "@/utils/handleFetch";
import validation from "@/utils/validation";

const props = defineProps({
    savedOnly: Boolean,
});

const route = useRoute();
const router = useRouter();
const prefs = useStore($prefs);
const user = useStore(userStore);
const limits = useStore(limitsStore);
const userLists = useStore(userListsStore);
const pendingQuickAction = useStore(quickAction);

const newUserPrefs = ref($prefs.get());

const lists = ref([]);
const loading = ref(true);
const createListDialog = ref(null);
const quickCreateURL = computed(() => {
    if (props.savedOnly) return null;

    const { text, title, url } = route.query;
    if (typeof url === "string" && url) return url;

    return [text, title]
        .filter((value) => typeof value === "string")
        .join(" ")
        .match(validation.urlRegex)?.[0];
});

watch(pendingQuickAction, (request) => {
    if (request?.type !== "create-list" || props.savedOnly) return;

    quickAction.set(null);
    createListDialog.value?.openDialog();
});

const savedLists = computed(() =>
    lists.value.filter(
        (list) =>
            prefs.value.savedLists?.includes(list.id) &&
            !(list.type === "wedding" && list.author === user.value?.id),
    ),
);
const weddingLists = computed(() =>
    lists.value.filter(
        (list) => list.type === "wedding" && list.author === user.value?.id,
    ),
);
const sorting = ref({
    typeOptions: [
        { name: "Title", value: "title" },
        { name: "Last updated", value: "updatedAt" },
        { name: "Created", value: "createdAt" },
        { name: "Item Count", value: "itemCount" },
    ],
});
const tab = ref("public");
watch(
    [tab, () => props.savedOnly],
    ([selectedTab, savedOnly]) => {
        selectedListType.set(!savedOnly && selectedTab === "wedding" ? "wedding" : "standard");
    },
    { immediate: true },
);
onUnmounted(() => selectedListType.set("standard"));

const privateLists = computed(() => {
    return lists.value.filter(
        (list) =>
            list.type !== "wedding" &&
            list.private &&
            !prefs.value.savedLists?.includes(list.id),
    );
});

const publicLists = computed(() => {
    return lists.value.filter(
        (list) =>
            list.type !== "wedding" &&
            !list.private &&
            !prefs.value.savedLists?.includes(list.id),
    );
});

const createList = (data) => {
    const query = {};
    if (quickCreateURL.value) {
        query.quickCreateURL = quickCreateURL.value;
    }
    const urlSearchParams = new URLSearchParams(query).toString();
    const listPath =
        data.list.type === "wedding" && data.list.shortUrl
            ? `/wedding/${data.list.shortUrl}`
            : `/list/${data.list.id}`;
    if (urlSearchParams.length) {
        router.push(`${listPath}?${urlSearchParams}`);
        return;
    }
    router.push(listPath);
};

const getLists = async () => {
    if (!user.value) {
        createDialog({
            actions: [
                {
                    action: getLists,
                    closeAfterAction: true,
                    text: "Retry",
                },
            ],
            text: "User not logged in",
            title: "Failed to load lists",
        });
        return;
    }

    loading.value = true;

    const searchParams = new URLSearchParams({
        sort: prefs.value.listSorting
            ? prefs.value.listSorting.type.value
            : null,
        order: prefs.value.listSorting ? prefs.value.listSorting.order : null,
        savedLists: prefs.value.savedLists?.join(",") || "",
    });

    const [listsResponse, listsError] = await handleFetch(
        "/api/content/lists?" + searchParams.toString(),
        {
            method: "GET",
        },
    );

    if (listsError) {
        console.error({ listsError });
        createDialog({
            actions: [
                {
                    action: getLists,
                    closeAfterAction: true,
                    text: "Retry",
                },
            ],
            text: listsError.message || "An unknown error occurred.",
            title: "Failed to load lists",
        });
        loading.value = false;
        return;
    }

    lists.value = [
        ...new Map(listsResponse.lists.map((list) => [list.id, list])).values(),
    ];

    setListsCount({
        private: privateLists.value.length,
        public: publicLists.value.length,
        quotaPrivate: privateLists.value.filter(
            (list) => list.type === "standard",
        ).length,
        quotaPublic: publicLists.value.filter(
            (list) => list.type === "standard",
        ).length,
    });

    loading.value = false;
};

watch(
    () => prefs.value.savedLists,
    () => {
        if (user.value && !loading.value) getLists();
    },
);

const setSortType = async (event) => {
    newUserPrefs.value.listSorting.type = event[0];
    try {
        await updateUserPrefs(newUserPrefs.value);
        await getLists();
    } catch (error) {
        console.error({ error });
        alert("Failed to update user prefs");
    }
};

const toggleSortDirection = async () => {
    newUserPrefs.value.listSorting.order =
        newUserPrefs.value.listSorting.order === "asc" ? "desc" : "asc";
    try {
        await updateUserPrefs(newUserPrefs.value);
        await getLists();
    } catch (error) {
        console.error({ error });
        alert("Failed to update user prefs");
    }
};

onMounted(async () => {
    console.log("Mounted, loading lists...");
    try {
        await getLists();
    } catch (error) {
        console.error("Failed to load lists:", error);
    }
});
</script>

<style lang="scss" scoped>
main {
    .page-content {
        width: var(--section-width);
        margin: 0 auto;
        padding: 2rem 0;

        h1,
        h2 {
            word-break: break-word;
            white-space: pre-wrap;
        }

        @media screen and (max-width: 768px){
            .v-tab.v-tab.v-btn {
                height: auto;
            }

            .v-slide-group {
                height: max-content;
            }
        }
    }
}
</style>
