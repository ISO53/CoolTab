<template>
	<div style="display: flex; flex-direction: column; gap: 10px">
		<h2 class="page-title">Theme</h2>

		<div class="setting">
			<h2>Theme</h2>
			<DropdownSelect
				:model-value="settingsStore.theme"
				:values="[
					{ label: 'Light', icon: 'light-mode' },
					{ label: 'Dark', icon: 'dark-mode' },
				]"
				:on-select="setTheme"
			/>
		</div>

		<ThemePreview :preview-palette="previewPalette" />

		<div class="color-palette">
			<ColorPalette
				:theme="settingsStore.theme"
				@select="setColors"
				@hover="previewColors"
				@leave="restoreColors"
			/>
		</div>
	</div>
</template>

<script>
import ColorPalette from "./ColorPalette.vue";
import DropdownSelect from "./DropdownSelect.vue";
import ThemePreview from "./ThemePreview.vue";
import { useSettingsStore } from "@/settings";
import { rotateDailyWallpaper } from "@/utils/dailyWallpaper";

export default {
	name: "Theme",
	components: {
		ColorPalette,
		DropdownSelect,
		ThemePreview,
	},
	data() {
		return {
			settingsStore: useSettingsStore(),
			hue: 0,
			saturation: 50,
			previewPalette: null,
		};
	},
	methods: {
		setTheme(theme) {
			this.settingsStore.setTheme(theme);
		},
		setColors(colors) {
			const dailyActive = this.settingsStore.dailyWallpapers === "Enabled";
			const prevTheme = this.settingsStore.colorPalette?.theme;
			const prevFamily = this.settingsStore.colors?.name;

			this.settingsStore.setColorPalette({ color: colors.name, theme: this.settingsStore.theme });
			this.settingsStore.setColors(colors);

			if (dailyActive) {
				// A manual palette pick takes color control back from the
				// rotation: "Follow wallpaper" switches to "Keep my palette".
				if (this.settingsStore.wallpaperColors === "Follow wallpaper") {
					this.settingsStore.setWallpaperColors("Keep my palette");
				}
				// Theme/family change means a new pool cell — re-pick now.
				if (prevTheme !== this.settingsStore.theme || prevFamily !== colors.name) {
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

.setting > .dropdown-select {
	justify-self: end;
}
</style>
