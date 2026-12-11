<template>
    <v-card
        class="wishlist-card item"
        :data-fulfilled="
            !item.communityList &&
            !!item.fulfillment &&
            (!wishlistOwner || list.spoilSurprises)
        "
        variant="flat"
        color="surface-container-low"
        :data-item-id="item.id"
    >
        <div class="item-header">
            <h2>{{ item.title }}</h2>
            <v-btn-group base-color="primary" divided rounded="pill">
                <FulfillItem
                    v-if="
                        !item.communityList &&
                        (!wishlistOwner || list.spoilSurprises)
                    "
                    :item="item"
                    :currency="currency"
                    :instant="
                        wishlistOwner &&
                        list.spoilSurprises &&
                        !!item.fulfillment
                    "
                    @fulfillItem="$emit('fulfillItem', $event)"
                    @contributeItem="$emit('contributeItem', $event)"
                    @unfulfillItem="$emit('unfulfillItem', item.id)"
                />
                <v-menu
                    v-if="
                        item.allowContributions &&
                        item.contributions?.length &&
                        (!wishlistOwner || list.spoilSurprises)
                    "
                >
                    <template #activator="{ props }">
                        <v-btn
                            v-bind="props"
                            :icon="mdiChevronDown"
                            variant="outlined"
                            size="small"
                            :aria-label="`Show contributions for ${item.title}`"
                        />
                    </template>
                    <v-list density="compact">
                        <v-list-item
                            v-for="contribution in sortedContributions"
                            :key="contribution.id"
                            :title="`${contribution.name}: ${currencyFormatter(currency).format(contribution.amount)}`"
                            :subtitle="formatContributionDate(contribution.createdAt)"
                        >
                            <template #prepend>
                                <v-avatar
                                    :image="getAvatar(contribution.name)"
                                    size="34"
                                    class="contribution-avatar"
                                />
                            </template>
                            <template #append>
                                <v-btn
                                    :icon="mdiClose"
                                    variant="text"
                                    size="small"
                                    :aria-label="`Remove contribution from ${contribution.name}`"
                                    @click.stop="
                                        $emit('removeContribution', {
                                            itemId: item.id,
                                            contributionId: contribution.id,
                                        })
                                    "
                                />
                            </template>
                        </v-list-item>
                    </v-list>
                </v-menu>
                <template v-if="websiteUrl">
                    <v-btn
                        :append-icon="mdiOpenInNew"
                        :href="websiteUrl"
                        target="_blank"
                        v-if="!$vuetify.display.mobile || !wishlistOwner"
                        variant="outlined"
                        size="small"
                    >
                        Open Website
                    </v-btn>
                    <v-btn
                        :icon="mdiOpenInNew"
                        :href="websiteUrl"
                        target="_blank"
                        v-else
                        variant="outlined"
                        size="small"
                    />
                </template>
                <ModifyItem
                    variant="outlined"
                    :item="item"
                    :list="list"
                    :currency="currency"
                    @editItem="$emit('editItem', $event)"
                    :wishlistOwner="wishlistOwner"
                    v-if="
                        (wishlistOwner && !item.communityList) ||
                        (user && item.contributorId === user.id)
                    "
                />
                <ReportContent
                    v-if="
                        item.communityList &&
                        !(user && item.contributorId === user.id)
                    "
                    :item="item"
                    :list="list"
                    variant="outlined"
                />
                <MoveItem
                    variant="outlined"
                    :item="item"
                    :list="list"
                    v-if="wishlistOwner && !item.communityList"
                    @itemLimitReached="$emit('itemLimitReached')"
                    @removeItem="$emit('removeItem', $event)"
                />
                <DeleteItem
                    variant="outlined"
                    :item="item"
                    @removeItem="$emit('removeItem', $event)"
                    v-if="
                        (wishlistOwner && !item.communityList) ||
                        (user && item.contributorId === user.id)
                    "
                />
            </v-btn-group>
        </div>
        <div class="item-content">
            <vue-markdown
                v-if="item.description"
                :source="item.description"
                :options="{ html: false, breaks: true, linkify: true }"
                class="item-description user-item-markdown"
            />
            <div class="item-image" v-if="imageURL">
                <v-img
                    :src="imageURL"
                    alt=""
                    height="200"
                    width="auto"
                    max-width="300"
                    position="center right"
                    v-if="!$vuetify.display.mobile"
                />
                <img
                    :src="imageURL"
                    alt=""
                    width="300"
                    height="200"
                    loading="lazy"
                    v-else
                >
            </div>
        </div>
        <template
            v-slot:actions
            v-if="
                item.fulfillment ||
                item.price ||
                item.allowContributions ||
                item.priority !== 'none' ||
                websiteUrl ||
                item.communityList
            "
        >
            <div class="item-actions">
                <div class="item-footer">
                    <div class="chips">
                        <v-chip
                            :prepend-icon="mdiGift"
                            v-if="
                                item.fulfillment?.name &&
                                (!wishlistOwner || list.spoilSurprises)
                            "
                            color="primary"
                            variant="elevated"
                            rounded
                        >
                            <span>
                                Fulfilled by {{ item.fulfillment.name }}
                            </span>
                        </v-chip>
                        <v-chip
                            v-if="
                                (item.price && item.displayPrice) ||
                                (item.contributionCount &&
                                    (!wishlistOwner || list.spoilSurprises))
                            "
                            color="primary"
                            variant="elevated"
                            rounded
                        >
                            <template v-if="item.contributionCount">
                                {{
                                    currencyFormatter(currency).format(
                                        item.contributionTotal || 0,
                                    )
                                }}<template
                                    v-if="item.price > 0 && item.displayPrice"
                                >/{{
                                    currencyFormatter(currency).format(
                                        item.price,
                                    )
                                }} contributed</template>
                                <template v-else> contributed</template>
                            </template>
                            <template v-else>
                                {{
                                    currencyFormatter(currency).format(
                                        item.price,
                                    )
                                }}
                            </template>
                        </v-chip>
                        <v-chip
                            v-if="item.priority !== 'none' && item.priority"
                            :prepend-icon="convertPriority(item.priority).icon"
                            color="primary"
                            variant="elevated"
                            rounded
                        >
                            {{ convertPriority(item.priority).text }}
                        </v-chip>
                        <v-chip
                            :prepend-icon="mdiWeb"
                            v-if="websiteUrl"
                            :href="websiteUrl"
                            target="_blank"
                            rounded
                        >
                            {{ websiteHostname }}
                        </v-chip>
                    </div>
                    <v-chip
                        :prepend-avatar="`/api/avatar/${item.contributorId}`"
                        variant="tonal"
                        color="primary"
                        rounded
                        v-if="item.communityList"
                    >
                        <template v-if="user && item.contributorId === user.id">
                            You contributed this item
                        </template>
                        <template v-else>
                            Gifted by {{ item.contributorName }}
                        </template>
                    </v-chip>
                </div>
                <div
                    v-if="
                        item.allowContributions &&
                        item.price > 0 &&
                        (!wishlistOwner || list.spoilSurprises)
                    "
                    class="contribution-progress"
                    :aria-label="contributionProgressLabel"
                >
                    <v-progress-linear
                        :model-value="contributionProgress"
                        :color="isOverfunded ? 'success' : 'primary'"
                        height="6"
                        rounded
                    />
                    <span>{{ contributionProgressLabel }}</span>
                </div>
            </div>
        </template>
    </v-card>
</template>

<script>
import {
    mdiChevronDown,
    mdiClose,
    mdiGift,
    mdiOpenInNew,
    mdiWeb,
} from "@mdi/js";
import { useStore } from "@nanostores/vue";
import VueMarkdown from "vue-markdown-render";
import {
    VBtn,
    VBtnGroup,
    VAvatar,
    VCard,
    VChip,
    VImg,
    VList,
    VListItem,
    VMenu,
    VProgressLinear,
} from "vuetify/components";
import DeleteItem from "@/components/dialogs/DeleteItem.vue";
import FulfillItem from "@/components/dialogs/FulfillItem.vue";
import MoveItem from "@/components/dialogs/MoveItem.vue";
import ReportContent from "@/components/dialogs/ReportContent.vue";
import { user as userStore } from "@/stores/auth";
import { config as configStore } from "@/stores/config";
import { formatter as currencyFormatter } from "@/stores/currency";
import { $prefs } from "@/stores/prefs";
import { convertPriority } from "@/utils";
import validation from "@/utils/validation";
import ModifyItem from "./dialogs/ModifyItem.vue";

export default {
    props: {
        currency: {
            type: String,
            required: true,
        },
        item: {
            type: Object,
            required: true,
        },
        list: {
            type: Object,
            required: true,
        },
        wishlistOwner: {
            type: Boolean,
            default: false,
        },
    },
    components: {
        DeleteItem,
        FulfillItem,
        ModifyItem,
        MoveItem,
        ReportContent,
        VueMarkdown,
        VBtn,
        VCard,
        VBtnGroup,
        VAvatar,
        VChip,
        VImg,
        VList,
        VListItem,
        VMenu,
        VProgressLinear,
    },
    data() {
        return {
            config: useStore(configStore),
            convertPriority,
            currencyFormatter,
            mdiChevronDown,
            mdiClose,
            mdiGift,
            mdiOpenInNew,
            mdiWeb,
            user: useStore(userStore),
            prefs: useStore($prefs),
        };
    },
    computed: {
        contributionProgress() {
            if (!this.item.price || this.item.price <= 0) return 0;
            return Math.min(
                100,
                ((this.item.contributionTotal || 0) / this.item.price) * 100,
            );
        },
        isOverfunded() {
            return (this.item.contributionTotal || 0) > (this.item.price || 0);
        },
        contributionProgressLabel() {
            if (this.isOverfunded) {
                const surplus =
                    this.item.contributionTotal - this.item.price;
                const amount = currencyFormatter(this.currency).format(surplus);
                return `${amount} over target`;
            }
            return `${Math.round(this.contributionProgress)}%`;
        },
        sortedContributions() {
            return [...(this.item.contributions || [])].sort(
                (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
            );
        },
        imageURL() {
            const { imageBaseUrl } = this.config;
            if (this.item.imageID && imageBaseUrl) {
                return `${imageBaseUrl}/${this.item.imageID}`;
            } else if (this.item.image) {
                return this.item.image;
            } else {
                return null;
            }
        },
        websiteUrl() {
            if (typeof this.item.url !== "string") return null;
            const candidate = this.item.url.match(validation.urlRegex)?.[0];
            if (!candidate) return null;

            try {
                const url = new URL(
                    candidate.startsWith("www.")
                        ? `https://${candidate}`
                        : candidate,
                );
                return ["http:", "https:"].includes(url.protocol)
                    ? url.href
                    : null;
            } catch {
                return null;
            }
        },
        websiteHostname() {
            if (!this.websiteUrl) return "";
            return new URL(this.websiteUrl).hostname
                .replace(/^www\./, "")
                .toLowerCase();
        },
    },
    methods: {
        getAvatar(name) {
            const query = new URLSearchParams({ name: name || "" });
            return `/api/avatar/contribution?${query.toString()}`;
        },
        formatContributionDate(value) {
            if (!value) return "";
            return new Intl.DateTimeFormat(undefined, {
                dateStyle: "medium",
            }).format(new Date(value));
        },
    },
};
</script>

<style lang="scss" scoped>
.item {
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;

    .item-header {
        display: grid;
        grid-template-columns: 1fr max-content;
        gap: 1rem;
        justify-content: space-between;
        h2 {
            color: rgb(var(--v-theme-primary-accent));
            font-size: 1.8rem;
            margin: 0;
            align-self: center;
            word-break: break-word;
            white-space: pre-wrap;
            word-wrap: normal;
        }

        .v-btn-group {
            justify-self: end;
            align-self: center;
        }
    }


    .item-content {
        display: grid;
        grid-template-columns: 1fr max-content;
        gap: 1rem;
        justify-content: space-between;
        .item-description {
            min-width: 0;

            :deep(ul) {
                padding-left: 1.5rem;
            }
        }
        .item-image {
            .v-img {
                margin-left: auto;
            }
            > img {
                max-width: 100%;
                max-height: 100%;
                margin-left: auto;
            }
        }
    }


    .item-actions {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        width: 100%;
    }

    .contribution-progress {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        width: 100%;

        :deep(.v-progress-linear) {
            flex: 1;
            min-width: 0;
            border-radius: 999px;
        }

        span {
            min-width: 2.5rem;
            color: rgba(var(--v-theme-on-surface), 0.7);
            font-size: 0.75rem;
            text-align: end;
        }
    }

    .contribution-avatar {
        flex: none;
    }

    .item-footer {
        display: flex;
        flex-direction: row;
        justify-content: space-between;
        gap: 0.5rem 1rem;
        flex-wrap: wrap;
        align-items: center;
        width: 100%;

        .chips {
            margin-top: auto;
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
        }
    }

    &[data-fulfilled="true"] {
        opacity: 0.5;
    }

    @media screen and (max-width: 768px) {
        .item-header {
            grid-template-columns: 1fr;
            gap: 0.5rem;
            .v-btn-group {
                justify-self: flex-start;
            }
        }
        .item-content {
            display: flex;
            flex-direction: column;
            margin-top: 1rem;

            .item-image {
                img {
                    max-height: 100%;
                    width: 100%;
                    object-fit: contain;
                    object-position: left center;
                    
                }
            }
        }
    }
}
</style>
