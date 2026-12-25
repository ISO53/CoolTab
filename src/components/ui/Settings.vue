<template>
	<div class="settings">
		<h2 class="page-title">Settings</h2>

		<section v-for="(group, groupIndex) in groups" :key="groupIndex" class="settings-group">
			<div v-for="row in group" :key="row.title" class="setting-row">
				<div class="setting-info">
					<h3>
						{{ row.title }}
						<button v-if="row.type === 'stocks'" class="help-btn" @click="showStockGuide = true" title="Show Search Guide">
							<Icon name="help-outline" />
						</button>
					</h3>
					<p v-if="row.description">{{ row.description }}</p>
				</div>

				<div class="setting-control">
					<FileChooser v-if="row.type === 'file'" />
					<StockSearch v-else-if="row.type === 'stocks'" :model-value="settingsStore.stock.tickers" :on-select="(tickers) => row.set(settingsStore, tickers)" />
					<LocationSearch v-else-if="row.type === 'location'" :model-value="row.get(settingsStore)" :on-select="(loc) => row.set(settingsStore, loc)" />
					<Toggle v-else-if="row.type === 'toggle'" :model-value="row.get(settingsStore)" :on-select="(value) => row.set(settingsStore, value)" />
					<DropdownSelect v-else-if="row.type === 'dropdown'" :model-value="row.get(settingsStore)" :values="row.values" :on-select="(value) => row.set(settingsStore, value)" />
					<NumberPicker v-else-if="row.type === 'counter'" :model-value="row.get(settingsStore)" :min="row.min" :max="row.max" :step="row.step" :on-select="(value) => row.set(settingsStore, value)" />
				</div>
			</div>
		</section>
	</div>

	<StockGuidePopup :show="showStockGuide" @close="showStockGuide = false" />
</template>

<script>
import FileChooser from "./FileChooser.vue";
import DropdownSelect from "./DropdownSelect.vue";
import StockSearch from "./StockSearch.vue";
import LocationSearch from "./LocationSearch.vue";
import StockGuidePopup from "./StockGuidePopup.vue";
import NumberPicker from "./NumberPicker.vue";
import Toggle from "./Toggle.vue";
import {useSettingsStore} from "@/settings";
import {rotateDailyWallpaper} from "@/utils/dailyWallpaper";

// The settings page as data: groups of rows rendered by the template above.
// get/set decouple the row's control (booleans for toggles) from the store's
// stored shape; set may carry side effects (e.g. wallpaper re-rotation).
const SETTINGS_GROUPS = [
	[
		{
			title: "Background Image",
			description: "Set a custom image as the new wallpaper.",
			type: "file",
		},
		{
			title: "Daily Wallpapers",
			description: "Pick a new curated wallpaper from Unsplash every day. Turn this off to set your own image.",
			type: "toggle",
			get: (s) => s.dailyWallpapers,
			set: (s, value) => {
				s.setDailyWallpapers(value);
				// Enabling picks today's wallpaper right away instead of waiting
				// for the next tab.
				if (value) rotateDailyWallpaper({force: true});
			},
		},
		{
			title: "Wallpaper Colors",
			description: "Each daily wallpaper recolors the app from its vibrant colors, or your palette colors stays fixed and wallpaper will match your colors.",
			type: "dropdown",
			values: ["Follow wallpaper", "Keep my palette"],
			get: (s) => s.wallpaperColors,
			set: (s, value) => {
				s.setWallpaperColors(value);
				// Switching modes changes which cell (if any) constrains the
				// pick, so re-run the rotation for immediate feedback.
				if (s.dailyWallpapers) rotateDailyWallpaper({force: true});
			},
		},
		{
			title: "Image Size",
			description: "How the wallpaper fills the screen.",
			type: "dropdown",
			values: ["Auto", "Cover", "Contain"],
			get: (s) => s.backgroundSize,
			set: (s, value) => s.setBackgroundSize(value),
		},
		{
			title: "Widget Background",
			description: "Surface behind the widgets.",
			type: "dropdown",
			values: [{label: "Opaque", value: "Color"}, {label: "Transparent"}, {label: "Blur"}, {label: "Glass"}],
			get: (s) => s.widgetBackground,
			set: (s, value) => s.setWidgetBackground(value),
		},
	],
	[
		{
			title: "Search Engine",
			description: "Engine used by the search bar.",
			type: "dropdown",
			values: ["Google", "Bing", "DuckDuckGo", "Yahoo", "Brave", "Ecosia", "Yandex", "Startpage", "Swisscows"],
			get: (s) => s.searchEngine,
			set: (s, value) => s.setSearchEngine(value),
		},
		{
			title: "Open Result In New Tab",
			description: "Open search results and quick links in a new tab. Turn off to stay in the current tab.",
			type: "toggle",
			get: (s) => s.openSearchResultIn,
			set: (s, value) => s.setOpenSearchResultIn(value),
		},
		{
			title: "Search Suggestions",
			description: "Show smart suggestions on the search dialog while typing.",
			type: "toggle",
			get: (s) => s.searchSuggestions,
			set: (s, value) => s.setSearchSuggestions(value),
		},
	],
	[
		{
			title: "Analog Clock Style",
			description: "Choose between minimal, classic, or antique clock styles.",
			type: "dropdown",
			values: ["Minimal", "Classic", "Antique"],
			get: (s) => s.analogClockStyle,
			set: (s, value) => s.setAnalogClockStyle(value),
		},
		{
			title: "Stocks",
			description: "Pick the tickers shown by the stock widget.",
			type: "stocks",
			set: (s, tickers) => s.setStock({...s.stock, tickers}),
		},
			{
				title: "Quick Links Orientation",
				description: "Lay the quick links out vertically or horizontally.",
				type: "dropdown",
				values: [
					{label: "Vertical", value: "Vertical", icon: "square-axis-dashed-vertical"},
					{label: "Horizontal", value: "Horizontal", icon: "square-axis-dashed-horizontal"},
				],
				get: (s) => s.quickLinks.orientation,
				set: (s, value) => {
					// Re-selecting the current orientation must not flip the
					// dimensions: the swap is only valid on an actual change.
					if (value === s.quickLinks.orientation) return;
					s.setQuickLinks({...s.quickLinks, orientation: value});
					// The QuickLinks widget flips its grid with the orientation,
					// so its width and height swap too.
					const widgets = s.widgets.map((w) => {
						if (w.name !== "QuickLinks") return w;
						return {...w, resize: value.toLowerCase(), width: w.height, height: w.width};
					});
					s.setWidgets(widgets);
				},
			},
			{
				title: "Quick Links Grayscale",
				description: "Show quick link favicons in grayscale until hovered. Turn off to keep their original colors.",
				type: "toggle",
				get: (s) => s.quickLinks.grayscale,
				set: (s, value) => s.setQuickLinks({...s.quickLinks, grayscale: value}),
			},
		{
			title: "Widget Area Columns",
			description: "Width of the widget grid; widgets snap to these columns.",
			type: "counter",
			min: 10,
			max: 80,
			step: 1,
			get: (s) => s.widgetAreaColumns,
			set: (s, value) => s.setWidgetAreaColumns(value),
		},
		{
			title: "Max Todo Tasks",
			description: "Maximum number of tasks shown in the todo list.",
			type: "counter",
			min: 5,
			max: 100,
			step: 1,
			get: (s) => s.todoMaxTasks,
			set: (s, value) => s.setTodoMaxTasks(value),
		},
	],
	[
		{
			title: "Weather Location",
			description: "Detect your location automatically or pick a city for the weather widgets.",
			type: "location",
			get: (s) => s.weatherLocation,
			set: (s, loc) => s.setWeatherLocation(loc),
		},
	],
	[
		{
			title: "Time Format",
			description: "Use 12-hour or 24-hour time.",
			type: "dropdown",
			values: ["24h", "12h"],
			get: (s) => s.timeFormat,
			set: (s, value) => s.setTimeFormat(value),
		},
		{
			title: "Temperature Unit",
			description: "Unit for temperatures in the weather widgets.",
			type: "dropdown",
			values: ["Celsius", "Fahrenheit"],
			get: (s) => s.temperatureUnit,
			set: (s, value) => s.setTemperatureUnit(value),
		},
		{
			title: "Rain Unit",
			description: "Unit for precipitation amounts.",
			type: "dropdown",
			values: ["mm", "inch"],
			get: (s) => s.rainUnit,
			set: (s, value) => s.setRainUnit(value),
		},
		{
			title: "Wind Unit",
			description: "Unit for wind speed.",
			type: "dropdown",
			values: ["kmh", "mph"],
			get: (s) => s.windUnit,
			set: (s, value) => s.setWindUnit(value),
		},
	],
];

export default {
	name: "Settings",
	components: {
		FileChooser,
		DropdownSelect,
		StockSearch,
		LocationSearch,
		StockGuidePopup,
		NumberPicker,
		Toggle,
	},
	data() {
		return {
			settingsStore: useSettingsStore(),
			groups: SETTINGS_GROUPS,
			showStockGuide: false,
		};
	},
};
</script>

<style scoped>
.settings {
	display: flex;
	flex-direction: column;
	gap: 20px;
}

.settings-group {
	display: flex;
	flex-direction: column;
	background-color: var(--color-secondary-background);
	border: 1px solid var(--color-border-line);
	border-radius: 12px;
	padding: 0 16px;
}

.setting-row {
	display: grid;
	grid-template-columns: 1fr 180px;
	gap: 16px;
	align-items: center;
	padding: 12px 0;
}

.setting-row + .setting-row {
	/* Bleed past the group's 16px side padding so the divider is full width */
	margin: 0 -16px;
	padding: 12px 16px;
	border-top: 1px solid var(--color-border-line);
}

.setting-info h3 {
	display: flex;
	align-items: center;
	gap: 6px;
	margin: 0;
	font-size: 1rem;
	font-weight: bold;
	color: var(--color-primary-text);
}

.setting-info p {
	margin: 2px 0 0 0;
	font-size: 0.9rem;
	color: var(--color-tertiary-text);
}

.setting-control {
	display: flex;
	justify-content: flex-end;
}

.help-btn {
	background: transparent;
	border: none;
	cursor: pointer;
	display: flex;
	align-items: center;
	color: var(--color-tertiary-text);
	transition: color 200ms ease;
}

.help-btn:hover {
	color: var(--color-secondary-text);
}

.help-btn svg {
	width: 1.2rem;
	height: 1.2rem;
}
</style>
