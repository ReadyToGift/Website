<template>
    <div class="wedding-sections-manager">
        <WeddingSectionsEditor
            v-model:sections="sections"
            :saving="saving"
            :save-error="saveError"
            :max-sections="maxSections"
            @save="saveSections"
        >
            <template #management-actions>
                <WeddingHeaderActions
                    :list="list"
                    :billing-enabled="billingEnabled"
                    can-manage
                />
            </template>
        </WeddingSectionsEditor>
    </div>
</template>

<script setup>
import { ref } from "vue";
import WeddingHeaderActions from "@/components/wedding/WeddingHeaderActions.vue";
import WeddingSectionsEditor from "@/components/wedding/WeddingSectionsEditor.vue";
import { handleFetch } from "@/utils/handleFetch";

const props = defineProps({
    billingEnabled: {
        default: false,
        type: Boolean,
    },
    list: {
        required: true,
        type: Object,
    },
    maxSections: {
        required: true,
        type: Number,
    },
});

const cloneSections = (value) => JSON.parse(JSON.stringify(value || []));
const sections = ref(cloneSections(props.list.weddingSections));
const saving = ref(false);
const saveError = ref("");

const saveSections = async (updatedSections) => {
    saving.value = true;
    saveError.value = "";
    try {
        const [, error] = await handleFetch("/api/content/list", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                listId: props.list.id,
                updateData: { weddingSections: updatedSections },
            }),
        });
        if (error) {
            saveError.value = error.message || "Could not save sections.";
        } else {
            window.location.reload();
        }
    } catch {
        saveError.value = "Could not save sections. Please try again.";
    } finally {
        saving.value = false;
    }
};
</script>

<style scoped>
.wedding-sections-manager {
    margin: 1rem 0;
    display: flex;
    justify-content: center;
}
</style>
