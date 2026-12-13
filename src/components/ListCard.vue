<template>
    <v-card
        :to="
            props.header ||
            props.type === 'selectable' ||
            props.list.type === 'wedding'
                ? undefined
                : listPath
        "
        :href="
            !props.header &&
            props.type !== 'selectable' &&
            props.list.type === 'wedding'
                ? listPath
                : undefined
        "
        variant="flat"
        :color="props.selected ? 'primary-container' : 'surface-container-low'"
        :class="['wishlist-card', 'list-card', 'mb-4', props.type]"
    >
        <template v-slot:title>
            <div class="title-container">
                <div class="title">
                    <component
                        :is="props.header ? 'h1' : 'h3'"
                        v-if="props.list.title"
                    >
                        <span class="list-visibility" v-if="ownList">
                            <v-icon
                                v-if="!props.list.private"
                                :icon="mdiEarth"
                                size="24"
                                class="me-2"
                                :title="'This list is public'"
                            />
                            <v-icon
                                v-else
                                :icon="mdiLock"
                                size="24"
                                class="me-2"
                                :title="'This list is private'"
                            />
                        </span>
                        {{ props.list.title }}
                    </component>
                </div>
                <div
                    v-if="
                        props.header &&
                        $vuetify.display.mobile &&
                        props.ownList &&
                        props.type !== 'selectable'
                    "
                    class="title-actions"
                >
                    <v-speed-dial location="bottom center" @click.stop>
                        <template v-slot:activator="{ props: activatorProps }">
                            <v-fab
                                v-bind="activatorProps"
                                size="small"
                                variant="tonal"
                                color="rgb(var(--v-theme-on-surface))"
                                :icon="mdiDotsVertical"
                            />
                        </template>

                        <div key="edit">
                            <EditList
                                :list="props.list"
                                @updateList="(data) => emit('updateList', data)"
                            />
                        </div>

                        <div key="delete">
                            <DeleteList :list="props.list" />
                        </div>
                    </v-speed-dial>
                </div>
            </div>
        </template>
        <template v-slot:subtitle>
            <div class="chips-row mt-4">
                <div class="chips">
                    <v-chip
                        v-if="!props.ownList && props.type !== 'selectable'"
                        :prepend-avatar="`/api/avatar/${list.author}`"
                        variant="flat"
                        color="primary-container"
                        rounded
                    >
                        {{ list.authorName }}
                    </v-chip>
                    <v-chip
                        v-if="list.type === 'wedding' && ownList"
                        variant="outlined"
                        rounded
                    >
                        {{ isListPublic(list) ? "Published" : "Draft" }}
                    </v-chip>
                    <v-chip
                        :prepend-icon="mdiFileDocumentMultiple"
                        variant="flat"
                        color="surface-container-high"
                        rounded
                        class="list-limit-chip on-surface-variant"
                        v-if="list.itemCount !== null"
                    >
                        {{
                            ownList &&
                            list.type !== "wedding" &&
                            limits.itemsPerList > 0
                                ? `${list.itemCount}/${limits.itemsPerList}`
                                : `${list.itemCount}`
                        }}
                        items
                        <div
                            class="progress"
                            v-if="
                                config.enableBilling && list.type !== 'wedding'
                            "
                        >
                            <v-progress-linear
                                :max="limits.itemsPerList"
                                :model-value="list.itemCount"
                                height="2"
                                :buffer-value="limits.itemsPerList"
                                color="primary"
                                v-if="ownList"
                            />
                        </div>
                    </v-chip>
                    <v-chip
                        :prepend-icon="mdiUpdate"
                        variant="flat"
                        color="surface-container-high"
                        class="on-surface-variant"
                        rounded
                    >
                        {{ new Date(list.updatedAt).toLocaleString() }}
                    </v-chip>
                    <v-chip
                        :prepend-icon="mdiInvoiceList"
                        variant="flat"
                        color="surface-container-high"
                        class="on-surface-variant"
                        rounded
                        v-if="
                            prefs.showTotalPrice &&
                            list.items &&
                            list.items.length > 0
                        "
                    >
                        {{
                            currencyFormatter(props.list.currency).format(
                                list.items.reduce(
                                    (sum, item) => sum + (item.price || 0),
                                    0,
                                ) +
                                    (!ownList ||
                                    (ownList && list.spoilSurprises)
                                        ? communityItems.reduce(
                                              (sum, item) =>
                                                  sum + (item.price || 0),
                                              0,
                                          )
                                        : 0),
                            )
                        }}
                    </v-chip>
                </div>
            </div>
        </template>

        <template v-if="props.header && !$vuetify.display.mobile" v-slot:append>
            <ListManagementButtons
                :list="props.list"
                :currency="list.currency"
                :wishlistOwner="ownList"
                :itemLimitReached="itemLimitReached"
                @itemLimitReached="emit('itemLimitReached')"
                @quickCreate="(data) => emit('quickCreate', data)"
                @newItem="(data) => emit('newItem', data)"
                @updateList="(data) => emit('updateList', data)"
            />
        </template>

        <v-card-text
            v-if="
                props.header &&
                (props.list.description || $vuetify.display.mobile || !user)
            "
        >
            <VueMarkdown
                v-if="props.list.description"
                :source="props.list.description"
                :options="{ html: false, breaks: true, linkify: true }"
                class="description user-item-markdown mb-4"
            />
            <div v-if="$vuetify.display.mobile" class="mobile-list-buttons">
                <ListManagementButtons
                    :list="props.list"
                    :currency="list.currency"
                    :wishlistOwner="ownList"
                    :itemLimitReached="itemLimitReached"
                    @itemLimitReached="emit('itemLimitReached')"
                    @quickCreate="(data) => emit('quickCreate', data)"
                    @newItem="(data) => emit('newItem', data)"
                    @updateList="(data) => emit('updateList', data)"
                />
            </div>
            <v-alert
                v-if="!user"
                type="info"
                elevation="2"
                :icon="mdiAlert"
                :class="['m-4', 'mb-8', $vuetify.display.mobile ? 'mt-4' : '']"
                color="primary"
            >
                <a style="color: inherit; font-weight: bold;" href="/dash/login"
                    >Log in</a
                >
                to add your own items, to avoid the list creator receiving
                duplicate gifts, and to manage your wish lists!
            </v-alert>
        </v-card-text>
    </v-card>
</template>

<script setup>
import {
    mdiAlert,
    mdiDotsVertical,
    mdiEarth,
    mdiFileDocumentMultiple,
    mdiInvoiceList,
    mdiLock,
    mdiUpdate,
} from "@mdi/js";
import { useStore } from "@nanostores/vue";
import { computed } from "vue";
import {
    VAlert,
    VCard,
    VCardText,
    VChip,
    VFab,
    VIcon,
    VProgressLinear,
    VSpeedDial,
} from "vuetify/components";
import ListManagementButtons from "@/components/dialogs/ListManagementButtons.vue";
import { user as userStore } from "@/stores/auth";
import { limits as limitsStore } from "@/stores/billing";
import { config as configStore } from "@/stores/config";
import { formatter as currencyFormatter } from "@/stores/currency";
import { $prefs } from "@/stores/prefs";
import { isListPublic } from "@/utils/weddingPublication";
import DeleteList from "./dialogs/DeleteList.vue";
import EditList from "./dialogs/EditList.vue";

const prefs = useStore($prefs);
const user = useStore(userStore);
const limits = useStore(limitsStore);

const listPath = computed(() => {
    const path =
        props.list.type === "wedding" && props.list.shortUrl
            ? `/wedding/${props.list.shortUrl}`
            : `/list/${props.list.id}`;

    return (
        path +
        (props.quickCreateURL && props.ownList
            ? `?quickCreateURL=${props.quickCreateURL}`
            : "")
    );
});

import VueMarkdown from "vue-markdown-render";

const config = useStore(configStore);

const emit = defineEmits(["newItem", "updateList", "quickCreate"]);

const props = defineProps({
    buttonProps: {
        default: () => ({}),
        type: Object,
    },
    communityItems: {
        default: () => [],
        type: Array,
    },
    header: {
        default: false,
        type: Boolean,
    },
    list: {
        required: true,
        type: Object,
    },
    itemLimitReached: {
        default: false,
        type: Boolean,
    },
    ownList: {
        default: false,
        type: Boolean,
    },
    quickCreateURL: {
        default: null,
        type: [String, Boolean],
    },
    selected: {
        default: false,
        type: Boolean,
    },
    type: {
        default: "default",
        type: String,
    },
});
</script>

<style lang="scss" scoped>
.list-card {
    > :deep(.v-card-item) {
        padding: 1rem;
    }

    &.selectable {
        cursor: pointer;
    }
    .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
}

.list-limit-chip {
    position: relative;
    .progress {
        position: absolute;
        bottom: 0;
        left: 0;
        width: 100%;
        height: max-content;

        .v-progress-linear {
            width: 100%;
        }
    }
}


:deep(.v-card-title) {
    .title-container {
        display: grid;
        grid-template-columns: 1fr max-content;
        align-items: center;
        gap: 1rem;

        .title-actions {
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
    
        h1 {
            overflow-wrap: anywhere;
            font-size: clamp(1.5rem, 2.4vw, 1.875rem);
            line-height: 1.25;

            @media screen and (max-width: 768px){
                font-size: 1.5rem;
            }
        }

        h3 {
            word-break: break-word;
            white-space: pre-wrap;
            word-wrap: normal;
        }
    }
}
:deep(.v-card-subtitle) {
    --v-card-subtitle-opacity: 1;
    display: flex;
    align-items: center;
    gap: 0.25rem;
    .avatar {
        display: block;
        border-radius: 50%;
        box-sizing: border-box;
    }
    word-break: break-word;
    white-space: pre-wrap;
}

.mobile-list-buttons {
    text-align: center;
}
</style>
