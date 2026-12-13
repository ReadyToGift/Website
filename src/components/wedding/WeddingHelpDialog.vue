<template>
    <v-btn
        class="wedding-help-button"
        :class="{ 'is-standalone': !canManage }"
        :prepend-icon="mdiHelpCircleOutline"
        rounded="0"
        :variant="canManage ? 'text' : 'outlined'"
        @click="open = true"
    >
        How to use
    </v-btn>

    <v-dialog v-model="open" max-width="680">
        <v-card
            :title="canManage ? 'Tips for the list owner' : 'Tips for guests'"
        >
            <v-card-text class="wedding-help-content">
                <template v-if="canManage">
                    <v-alert type="info" variant="tonal" class="mb-4">
                        {{ publicationMessage }}
                    </v-alert>
                    <ul>
                        <li>
                            Edit the list to update its details and wedding
                            settings.
                        </li>
                        <li>
                            Add or reorder page sections, then choose
                            <strong>Save sections</strong>
                            to save your page changes.
                        </li>
                        <li>
                            Add gifts in the registry. Enable contributions on
                            an item when you want guests to share its cost.
                        </li>
                        <li v-if="published && expiringSoon">
                            Share the list link with guests. Publication expires
                            soon; renew it before {{ expiryDateLabel }}.
                        </li>
                        <li v-else-if="published">
                            Share the list link with guests. Publication ends
                            {{ expiryDateLabel }}.
                        </li>
                        <li v-else-if="expired">
                            Publication expired {{ expiryDateLabel }}. Use the
                            renewal control above to publish it again.
                        </li>
                        <li v-else>
                            Use the publish control above when you are ready to
                            share the list with guests.
                        </li>
                    </ul>
                </template>
                <ul v-else>
                    <li>
                        Browse the registry and open a gift's website for more
                        details.
                    </li>
                    <li>
                        Choose <strong>Fulfill</strong> to let others know you
                        are taking care of a gift, or
                        <strong>Contribute</strong>
                        to record an amount toward a shared gift.
                    </li>
                    <li>
                        Contributions are recorded on the list; arrange payment
                        with the group separately.
                    </li>
                </ul>
            </v-card-text>
            <v-card-actions>
                <v-spacer />
                <v-btn @click="open = false">Close</v-btn>
            </v-card-actions>
        </v-card>
    </v-dialog>
</template>

<script setup>
import { mdiHelpCircleOutline } from "@mdi/js";
import { computed, ref } from "vue";

const props = defineProps({
    canManage: {
        default: false,
        type: Boolean,
    },
    published: {
        default: false,
        type: Boolean,
    },
    publicExpiry: {
        default: null,
        type: [Date, Number, String],
    },
});

const open = ref(false);
const expiry = computed(() =>
    props.publicExpiry ? new Date(props.publicExpiry) : null,
);
const expiryDateLabel = computed(() =>
    expiry.value && !Number.isNaN(expiry.value.getTime())
        ? expiry.value.toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
          })
        : "soon",
);
const expired = computed(
    () => expiry.value && expiry.value.getTime() <= Date.now(),
);
const expiringSoon = computed(
    () =>
        expiry.value &&
        expiry.value.getTime() > Date.now() &&
        expiry.value.getTime() - Date.now() <= 30 * 24 * 60 * 60 * 1000,
);
const publicationMessage = computed(() => {
    if (props.published && expiringSoon.value)
        return `Your list is published and expires soon, on ${expiryDateLabel.value}.`;
    if (props.published)
        return `Your list is published until ${expiryDateLabel.value}.`;
    if (expired.value)
        return `Your publication expired on ${expiryDateLabel.value}.`;
    return "Your list is a draft and only you can view it.";
});
</script>

<style scoped>
.wedding-help-button.is-standalone {
    min-height: 3rem;
    padding-inline: 1rem;
}
</style>

<style scoped>
.wedding-help-button {
    color: var(--wedding-accent, #083c62);
    font-size: 0.95rem;
    letter-spacing: normal;
    min-height: 3rem;
    text-transform: none;
}

.wedding-help-button.is-standalone {
    background: var(--wedding-paper, #fff);
    border: 1px solid var(--wedding-accent, #083c62);
    color: var(--wedding-accent, #083c62);
}

.wedding-help-button.is-standalone:hover,
.wedding-help-button.is-standalone:focus-visible {
    background: var(--wedding-accent-light, #e1eef7);
}

.wedding-help-content ul {
    display: grid;
    gap: 0.65rem;
    padding-left: 1.25rem;
}
</style>
