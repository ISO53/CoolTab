<template>
	<div :class="['dropdown-select', { open: isOpen }]" @click="toggleDropdown" v-click-outside="closeDropdown">
		<div class="dropdown-value">
			<Icon v-if="selectedIcon" :name="selectedIcon" />
			{{ selectedLabel }}
		</div>
		<Icon name="keyboard-arrow-down" class="arrow-logo" :class="{ rotate: isOpen }" />

		<ul v-if="isOpen" class="dropdown-options" :style="{ top: optionsTop }">
			<li v-for="(option, index) in values" :key="index"
				:class="['dropdown-option', { selected: optionValue(option) === modelValue }]" @click.stop="
					selectValue(option);
				closeDropdown();
				">
				<Icon v-if="optionIcon(option)" :name="optionIcon(option)" />
				<span class="option-label">{{ optionLabel(option) }}</span>
				<Icon v-if="optionValue(option) === modelValue" name="check" class="check-logo" />
			</li>
		</ul>
	</div>
</template>

<script>
// Geometry mirrored by the CSS below; keep them in sync.
const TRIGGER_HEIGHT = 40; // .dropdown-select height
const TRIGGER_BORDER = 1; // .dropdown-select border
const OPTION_HEIGHT = 36; // .dropdown-option height
const PANEL_CHROME = 5; // .dropdown-options border + padding above the first row

export default {
	name: "DropdownSelect",
	props: {
		modelValue: {
			type: String,
			default: "Google",
		},
		values: {
			type: Array,
			required: true,
		},
		onSelect: {
			type: Function,
		},
	},
	data() {
		return {
			isOpen: false,
		};
	},
	computed: {
		selectedLabel() {
			const option = this.values.find((option) => this.optionValue(option) === this.modelValue);
			if (option) return this.optionLabel(option);
			return this.modelValue || "Select an Option";
		},
		selectedIcon() {
			const option = this.values.find((option) => this.optionValue(option) === this.modelValue);
			return option ? this.optionIcon(option) : null;
		},
		// Opens the panel shifted so the selected option sits centered on the trigger
		optionsTop() {
			const index = Math.max(
				this.values.findIndex((option) => this.optionValue(option) === this.modelValue),
				0,
			);
			return `${TRIGGER_HEIGHT / 2 - TRIGGER_BORDER - PANEL_CHROME - OPTION_HEIGHT / 2 - index * OPTION_HEIGHT}px`;
		},
	},
	methods: {
		// Options may be plain strings or {label, icon, value} objects; value
		// decouples the stored identity from the displayed label
		optionLabel(option) {
			return typeof option === "object" ? option.label : option;
		},
		optionValue(option) {
			return typeof option === "object" && option.value !== undefined ? option.value : this.optionLabel(option);
		},
		optionIcon(option) {
			return typeof option === "object" ? option.icon : null;
		},
		toggleDropdown() {
			this.isOpen = !this.isOpen;
		},
		closeDropdown() {
			this.isOpen = false;
		},
		selectValue(option) {
			this.$emit("update:modelValue", this.optionValue(option));
			if (this.onSelect) this.onSelect(this.optionValue(option));
		},
	},
};
</script>

<style scoped>
.dropdown-select {
	position: relative;
	display: flex;
	align-items: center;
	gap: 8px;
	background-color: var(--color-secondary-background);
	color: var(--color-secondary-text);
	width: 180px;
	height: 40px;
	padding: 0 10px 0 12px;
	border-radius: 12px;
	border: 1px solid var(--color-border-line);
	cursor: pointer;
	user-select: none;
	font-size: 1rem;
	font-family: Satoshi-Regular;
}

.dropdown-value {
	display: flex;
	align-items: center;
	gap: 8px;
	flex: 1;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

/* While open the panel replaces the trigger visually; hide its chrome so
   nothing peeks out around the panel's rounded corners. */
.dropdown-select.open {
	background-color: transparent;
	border-color: transparent;
}

.dropdown-value svg {
	width: 1.2rem;
	height: 1.2rem;
	flex-shrink: 0;
}

.arrow-logo {
	width: 1.2rem;
	height: 1.2rem;
	flex-shrink: 0;
}

.rotate {
	transform: rotate(180deg);
}

.dropdown-options {
	position: absolute;
	left: -1px;
	width: calc(100% + 2px);
	padding: 4px;
	list-style: none;
	margin: 0;
	background-color: var(--color-secondary-background);
	border: 1px solid var(--color-border-line);
	border-radius: 12px;
	cursor: pointer;
	user-select: none;
	z-index: 5;
}

.dropdown-option {
	display: flex;
	align-items: center;
	gap: 8px;
	height: 36px;
	padding: 0 8px;
	border-radius: 8px;
	color: var(--color-secondary-text);
	white-space: nowrap;
}

.dropdown-option svg {
	width: 1.2rem;
	height: 1.2rem;
	flex-shrink: 0;
}

.dropdown-option:hover {
	background-color: color-mix(in srgb, var(--color-tertiary-text), transparent 80%);
}

.option-label {
	flex: 1;
	overflow: hidden;
	text-overflow: ellipsis;
}

.check-logo {
	color: var(--color-primary-text);
}
</style>
