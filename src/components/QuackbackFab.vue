<template>
    <VBtn
        :icon="mdiHelpCircleOutline"
        aria-label="Help & feedback"
        title="Help & feedback"
        color="primary"
        variant="tonal"
        size="large"
        elevation="3"
        rounded="circle"
        class="quackback-fab"
        @click="toggleQuackback"
    />
</template>

<script setup>
import { mdiHelpCircleOutline } from "@mdi/js";
import { useStore } from "@nanostores/vue";
import { computed, onUnmounted, shallowRef, watch } from "vue";
import { VBtn } from "vuetify/components";
import { user as userStore } from "@/stores/auth";

const props = defineProps({
    instanceUrl: { type: String, required: true },
    ssoEnabled: Boolean,
});

const user = useStore(userStore);
const widget = shallowRef(null);
const verifiedUserId = computed(() =>
    user.value?.emailVerified ? user.value.id : null,
);
let unmounted = false;

watch(
    [widget, verifiedUserId],
    async ([sdk, userId], [, previousUserId], onCleanup) => {
        if (!sdk || !props.ssoEnabled) return;
        if (previousUserId && previousUserId !== userId) sdk.logout();
        if (!userId) return;

        const request = new AbortController();
        onCleanup(() => request.abort());
        try {
            const response = await fetch("/api/quackback/token", {
                method: "POST",
                signal: request.signal,
            });
            if (!response.ok) return;

            const { ssoToken } = await response.json();
            if (!request.signal.aborted) sdk.identify({ ssoToken });
        } catch (error) {
            if (!request.signal.aborted)
                console.error("Failed to identify Quackback user:", error);
        }
    },
    { flush: "sync" },
);

onUnmounted(() => {
    unmounted = true;
    widget.value?.destroy();
});

const toggleQuackback = async () => {
    const instanceUrl = props.instanceUrl;
    try {
        const { Quackback } = await import("@quackback/widget");
        if (unmounted) return;

        if (!widget.value) {
            Quackback.init({
                instanceUrl,
                launcher: false,
                placement: "right",
                tracking: false,
            });
            widget.value = Quackback;
        }

        if (widget.value.isOpen()) {
            widget.value.close();
        } else {
            widget.value.open({ view: "home" });
        }
    } catch (error) {
        console.error("Failed to toggle Quackback:", error);
        if (!unmounted) window.location.assign(instanceUrl);
    }
};
</script>

<style scoped>
.quackback-fab {
    background-color: rgb(var(--v-theme-surface));
}
</style>
