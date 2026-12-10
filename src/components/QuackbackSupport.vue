<template>
    <slot :open="open" :toggle="toggleQuackback" :close="closeQuackback" />
</template>

<script setup>
import { useStore } from "@nanostores/vue";
import { computed, onUnmounted, ref, shallowRef, watch } from "vue";
import { user as userStore } from "@/stores/auth";

const props = defineProps({
    instanceUrl: { type: String, default: null },
    ssoEnabled: Boolean,
});
const open = ref(false);

const user = useStore(userStore);
const widget = shallowRef(null);
const verifiedUserId = computed(() =>
    user.value?.emailVerified ? user.value.id : null,
);
let unmounted = false;
let pendingOpen;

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

const closeQuackback = () => {
    pendingOpen = undefined;
    if (widget.value?.isOpen()) widget.value.close();
};

const toggleQuackback = async () => {
    const instanceUrl = props.instanceUrl;
    if (!instanceUrl) return;
    if (widget.value?.isOpen() || pendingOpen) {
        closeQuackback();
        return;
    }

    const request = Symbol();
    pendingOpen = request;
    try {
        const { Quackback } = await import("@quackback/widget");
        if (unmounted || pendingOpen !== request) return;

        if (!widget.value) {
            Quackback.init({
                instanceUrl,
                launcher: false,
                placement: "right",
                tracking: false,
            });
            Quackback.on("open", () => (open.value = true));
            Quackback.on("close", () => (open.value = false));
            widget.value = Quackback;
        }

        widget.value.open({ view: "home" });
    } catch (error) {
        if (!unmounted && pendingOpen === request) {
            console.error("Failed to open Quackback:", error);
            window.location.assign(instanceUrl);
        }
    } finally {
        if (pendingOpen === request) pendingOpen = undefined;
    }
};
</script>
