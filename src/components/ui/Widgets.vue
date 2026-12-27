<template>
	<div class="widgets">
		<h2 class="page-title">Widgets</h2>

		<section v-for="(group, groupIndex) in widgetGroups" :key="groupIndex" class="widgets-group">
			<div v-for="row in group" :key="row.name" class="widget-row">
				<div class="widget-info">
					<h3>{{ row.title }}</h3>
					<p v-if="row.description">{{ row.description }}</p>
				</div>

				<div class="widget-control">
					<Toggle
						:model-value="isWidgetSelected(row.name)"
						:on-select="(value) => setWidgetSelected(row.name, value)"
					/>
				</div>
			</div>
		</section>
	</div>
</template>

<script>
import Toggle from "./Toggle.vue";
import {useSettingsStore} from "@/settings";

// Related widgets grouped into cards, matching the Settings tab layout.
const WIDGET_GROUPS = [
	[
		{
			name: "SearchBar",
			title: "Search Bar",
			description: "Search the web or jump directly to recent sites and history.",
		},
		{
			name: "QuickLinks",
			title: "Quick Links",
			description: "Quick-access shortcut tiles for your most visited websites.",
		},
		{
			name: "TodoList",
			title: "Todo List",
			description: "Keep track of your daily tasks right on your new tab.",
		},
	],
	[
		{
			name: "AnalogClock",
			title: "Analog Clock",
			description: "Classic round clock face with Minimal, Classic and Antique styles.",
		},
		{
			name: "DigitalClock",
			title: "Digital Clock",
			description: "Large digital clock; hover to reveal seconds.",
		},
		{
			name: "Calendar",
			title: "Calendar",
			description: "Compact today card; hover to see the full date.",
		},
		{
			name: "MonthlyCalendar",
			title: "Monthly Calendar",
			description: "Full-month calendar grid with previous and next month navigation.",
		},
	],
	[
		{
			name: "DailyWeatherForecast",
			title: "Daily Weather Forecast",
			description: "Current temperature with a live sunrise and sunset sun arc.",
		},
		{
			name: "HourlyWeatherForecast",
			title: "Hourly Weather Forecast",
			description: "Interactive graph of upcoming temperature, rain, and wind.",
		},
		{
			name: "WeeklyWeatherForecast",
			title: "Weekly Weather Forecast",
			description: "Current conditions paired with a 7-day weather outlook.",
		},
	],
	[
		{
			name: "Stock",
			title: "Stock",
			description: "Compact live ticker card cycling through your selected stocks.",
		},
		{
			name: "LargeStock",
			title: "Large Stock",
			description: "Interactive stock chart with 1D to MAX timeframes and hover prices.",
		},
	],
	[
		{
			name: "Location",
			title: "Location",
			description: "Displays your city, coordinates, IP address, and a 3D dotted globe.",
		},
	],
];

export default {
	name: "Widgets",
	components: {
		Toggle,
	},
	setup() {
		const settingsStore = useSettingsStore();
		return {settingsStore};
	},
	computed: {
		widgetMap() {
			return new Map(this.settingsStore.widgets.map((w) => [w.name, w]));
		},
		widgetGroups() {
			const known = new Set();
			const groups = WIDGET_GROUPS.map((group) =>
				group.filter((row) => {
					if (!this.widgetMap.has(row.name)) return false;
					known.add(row.name);
					return true;
				}),
			).filter((group) => group.length > 0);

			// Fallback so any newly added store widget still appears automatically
			const extra = this.settingsStore.widgets
				.filter((w) => !known.has(w.name))
				.map((w) => ({
					name: w.name,
					title: w.name.replace(/([A-Z])/g, " $1").trim(),
					description: "",
				}));
			if (extra.length) groups.push(extra);

			return groups;
		},
	},
	methods: {
		isWidgetSelected(name) {
			return Boolean(this.widgetMap.get(name)?.selected);
		},
		setWidgetSelected(name, isSelected) {
			const widget = this.widgetMap.get(name);
			if (!widget) return;
			widget.selected = isSelected;
			this.settingsStore.setWidgets(this.settingsStore.widgets);
		},
	},
};
</script>

<style scoped>
.widgets {
	display: flex;
	flex-direction: column;
	gap: 20px;
}

.widgets-group {
	display: flex;
	flex-direction: column;
	background-color: var(--color-secondary-background);
	border: 1px solid var(--color-border-line);
	border-radius: 12px;
	padding: 0 16px;
}

.widget-row {
	display: grid;
	grid-template-columns: 1fr auto;
	gap: 16px;
	align-items: center;
	padding: 12px 0;
}

.widget-row + .widget-row {
	/* Bleed past the group's 16px side padding so the divider is full width */
	margin: 0 -16px;
	padding: 12px 16px;
	border-top: 1px solid var(--color-border-line);
}

.widget-info h3 {
	margin: 0;
	font-size: 1rem;
	font-weight: bold;
	color: var(--color-primary-text);
}

.widget-info p {
	margin: 2px 0 0 0;
	font-size: 0.9rem;
	color: var(--color-tertiary-text);
}

.widget-control {
	display: flex;
	justify-content: flex-end;
}
</style>
