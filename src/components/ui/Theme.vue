<template>
	<div style="display: flex; flex-direction: column; gap: 10px">
		<h2 class="page-title">Theme</h2>

		<div class="setting">
			<h2>Theme</h2>
			<div class="theme-tabs">
				<button :class="['theme-tab', { selected: theme === 'Light' }]" @click="setTheme('Light')">
					<Icon name="light-mode" />
					Light
				</button>
				<button :class="['theme-tab', { selected: theme === 'Dark' }]" @click="setTheme('Dark')">
					<Icon name="dark-mode" />
					Dark
				</button>
			</div>
		</div>

		<div class="palette-info">
			<Icon name="info" />
			<h2 v-if="this.theme === 'Dark'">Dark themes are best suited for dark colored wallpapers.</h2>
			<h2 v-else>Light themes are best suited for light colored wallpapers.</h2>
		</div>

		<ThemePreview :preview-palette="previewPalette" />

		<div class="color-palette">
			<ColorPalette
				:theme="theme"
				@select="setColors"
				@hover="previewColors"
				@leave="restoreColors"
			/>
		</div>
	</div>
</template>

<script>
import ColorPalette from "./ColorPalette.vue";
import ThemePreview from "./ThemePreview.vue";
import { useSettingsStore } from "@/settings";
import { rotateDailyWallpaper } from "@/utils/dailyWallpaper";

export default {
	name: "Theme",
	components: {
		ColorPalette,
		ThemePreview,
	},
	data() {
		return {
			settingsStore: useSettingsStore(),
			hue: 0,
			saturation: 50,
			theme: "Dark",
			previewPalette: null,
		};
	},
	methods: {
		setTheme(theme) {
			this.theme = theme;
		},
		setColors(colors) {
			const dailyActive = this.settingsStore.dailyWallpapers === "Enabled";
			const prevTheme = this.settingsStore.colorPalette?.theme;
			const prevFamily = this.settingsStore.colors?.name;

			this.settingsStore.setColorPalette({ color: colors.name, theme: this.theme });
			this.settingsStore.setColors(colors);

			if (dailyActive) {
				// A manual palette pick takes color control back from the
				// rotation: "Follow wallpaper" switches to "Keep my palette".
				if (this.settingsStore.wallpaperColors === "Follow wallpaper") {
					this.settingsStore.setWallpaperColors("Keep my palette");
				}
				// Theme/family change means a new pool cell — re-pick now.
				if (prevTheme !== this.theme || prevFamily !== colors.name) {
					rotateDailyWallpaper({ force: true });
				}
			}
		},
		previewColors(palette) {
			this.previewPalette = palette;
		},
		restoreColors() {
			this.previewPalette = null;
		},
	},
};
</script>

<style scoped>
.setting {
	display: grid;
	grid-template-columns: 40% 60%;
	align-items: center;
	min-height: 50px;
	height: auto;
}

.setting > h2 {
	text-wrap: nowrap;
	font-size: 1rem;
	font-weight: bold;
	margin: 0;
}

.palette-info {
	display: flex;
	flex-direction: row;
	align-items: center;
	gap: 5px;
}

.palette-info > svg {
	width: 1.2rem;
	height: 1.2rem;
	color: var(--color-tertiary-text);
}

.palette-info > h2 {
	font-family: Satoshi-Light;
	color: var(--color-tertiary-text);
	font-size: 1rem;
	margin: 0;
	font-weight: normal;
}

.theme-tabs {
	display: flex;
	gap: 4px;
	background-color: var(--color-secondary-background);
	width: 180px;
	height: 40px;
	padding: 4px;
	border-radius: 12px;
	border: 1px solid var(--color-border-line);
	user-select: none;
}

.theme-tab {
	flex: 1;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 6px;
	background-color: transparent;
	border: none;
	border-radius: 8px;
	cursor: pointer;
	color: var(--color-secondary-text);
	font-family: Satoshi-Regular;
	font-size: 1rem;
}

.theme-tab svg {
	width: 1.2rem;
	height: 1.2rem;
}

.theme-tab:hover {
	background-color: color-mix(in srgb, var(--color-tertiary-text), transparent 80%);
}

.theme-tab.selected {
	background-color: color-mix(in srgb, var(--color-tertiary-background), transparent 50%);
	color: var(--color-primary-text);
}
</style>
