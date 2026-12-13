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
const userId = computed(() => user.value?.id ?? null);
let unmounted = false;
let pendingOpen;
let identityRequest;
let identityAbort;

const identifyUser = () => {
    identityAbort?.abort();
    if (!widget.value || !props.ssoEnabled) return;

    const sdk = widget.value;
    const request = new AbortController();
    identityAbort = request;
    identityRequest = (async () => {
        try {
            const response = await fetch("/api/quackback/token", {
                method: "POST",
                credentials: "same-origin",
                signal: request.signal,
            });
            if (response.status === 401) return;
            if (!response.ok) {
                console.error("Failed to identify Quackback user:", response.status);
                return;
            }

            const { ssoToken } = await response.json();
            if (!request.signal.aborted) sdk.identify({ ssoToken });
        } catch (error) {
            if (!request.signal.aborted)
                console.error("Failed to identify Quackback user:", error);
        }
    })();
    return identityRequest;
};

watch(userId, (currentId, previousId) => {
    if (!widget.value) return;
    if (previousId && previousId !== currentId) widget.value.logout();
    identifyUser();
});

onUnmounted(() => {
    unmounted = true;
    identityAbort?.abort();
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
            Quackback.on("identify", ({ success, error }) => {
                if (!success)
                    console.error("Quackback rejected user identification:", error);
            });
            widget.value = Quackback;
        }

        identifyUser();
        let pendingIdentity;
        do {
            pendingIdentity = identityRequest;
            await pendingIdentity;
        } while (pendingIdentity !== identityRequest);
        if (unmounted || pendingOpen !== request) return;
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
