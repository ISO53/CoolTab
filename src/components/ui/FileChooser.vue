<template>
    <div class="file-chooser">
        <input id="file-input" type="file" accept="image/*" @change="handleFileChange" hidden />

        <label for="file-input">
            <p class="file-text" v-if="!settingsStore.backgroundImageFileName">Choose Image</p>
            <p class="filename" v-if="settingsStore.backgroundImageFileName">
                {{ settingsStore.backgroundImageFileName }}
            </p>

            <Icon v-if="settingsStore.backgroundImage === null" class="image-plus-logo" name="image-plus" />

            <Icon v-if="settingsStore.backgroundImage !== null" class="trash-logo" name="delete" @click.prevent="trash" />
        </label>
    </div>
</template>

<script>
import {useSettingsStore} from "@/settings";

export default {
    name: "FileChooser",
    setup() {
        const settingsStore = useSettingsStore();
        return {settingsStore};
    },
    methods: {
        async handleFileChange(event) {
            const file = event.target.files[0];
            if (file?.type.startsWith("image/")) {
                try {
                    await this.settingsStore.setBackgroundImage(file);
                    this.settingsStore.setBackgroundImageFileName(file.name);
                } catch (error) {
                    console.error("Failed to process image:", error);
                }
            }
        },

        trash() {
            this.settingsStore.setBackgroundImage(null);
            this.settingsStore.setBackgroundImageFileName(null);
        },
    },
};
</script>

<style scoped>
label {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    background-color: var(--color-secondary-background);
    color: var(--color-secondary-text);
	width: 180px;
	height: 40px;
	padding: 0 10px 0 12px;
	border-radius: 12px;
    cursor: pointer;
    text-align: left;
	border: 1px solid var(--color-border-line);
    transition: color 200ms ease;
    user-select: none;
	font-size: 1rem;
	font-family: Satoshi-Regular;
}

label:hover {
    color: var(--color-primary-text);
}

/* ImagePlus reads heavier than Trash2 at this size (its r=2 circle fills in);
   thin it to match */
.image-plus-logo {
    width: 1.2rem;
    height: 1.2rem;
    flex-shrink: 0;
    stroke-width: 1.75px;
}

label:hover .image-plus-logo {
    color: var(--color-primary-text);
}

.filename {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.trash-logo {
    width: 1.2rem;
    height: 1.2rem;
    flex-shrink: 0;
}

.trash-logo:hover {
    color: red;
}

.file-text {
    display: flex;
    align-items: center;
}
</style>
