<template>
    <div class="file-chooser" :class="{locked}" :title="locked ? 'Turn off Daily Wallpapers to set your own image.' : null">
        <input id="file-input" type="file" accept="image/*" :disabled="locked" @change="handleFileChange" hidden />

        <label for="file-input">
            <p class="filename">
                {{ text }}
            </p>

            <Icon v-if="locked || !settingsStore.wallpaper" class="image-plus-logo" name="image-plus" />

            <Icon v-else class="trash-logo" name="delete" @click.prevent="trash" />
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
    computed: {
        // Daily wallpapers own the background: the user's own image can only be set while they are off
        locked() {
            return this.settingsStore.dailyWallpapers;
        },
        text() {
            if (this.locked) return "Daily wallpaper";
            if (this.settingsStore.wallpaper?.kind === "daily") return "Unsplash photo";
            return this.settingsStore.backgroundImageFileName || "Choose Image";
        },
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

/* Locked while daily wallpapers are on; the tooltip sits on the wrapper so it still shows */
.file-chooser.locked {
    cursor: not-allowed;
}

.file-chooser.locked label {
    pointer-events: none;
    opacity: 0.5;
}
</style>
