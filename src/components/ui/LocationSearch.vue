<template>
    <div class="search-wrapper">
        <div :class="['dropdown-select', {open: isOpen}]" v-click-outside="closeDropdown">
            <button
                v-if="!isOpen"
                ref="triggerButton"
                type="button"
                class="trigger-button"
                :aria-expanded="false"
                @click.stop="openDropdown"
            >
                <Icon :name="triggerIcon" class="option-icon" aria-hidden="true" />
                <span class="trigger-label">{{ triggerLabel }}</span>
                <Icon name="keyboard-arrow-down" class="arrow-logo" aria-hidden="true" />
            </button>

            <!-- Open: one panel replacing the trigger; the searchbar is its first
                 row, sitting exactly where the trigger was -->
            <div v-else class="dropdown-options" @click.stop>
                <div class="search-row">
                    <input
                        ref="searchInput"
                        class="form-input"
                        type="text"
                        v-model="inputValue"
                        placeholder="Search city..."
                        aria-label="Search city"
                        autocomplete="off"
                        autocorrect="off"
                        autocapitalize="none"
                        spellcheck="false"
                        enterkeyhint="search"
                        @input="debouncedSearch"
                        @keydown="onInputKeydown"
                    />
                    <button
                        type="button"
                        class="collapse-button"
                        aria-label="Close location search"
                        @click.stop="closeDropdown(true)"
                    >
                        <Icon name="keyboard-arrow-down" class="arrow-logo" aria-hidden="true" />
                    </button>
                </div>

                <ul class="options-list" aria-label="Weather location options">
                    <template v-if="trimmedInput.length === 1">
                        <li class="dropdown-option status-option">
                            <p class="loading">Type at least 2 letters...</p>
                        </li>
                    </template>
                    <template v-else-if="trimmedInput.length >= 2 && isSearching">
                        <li class="dropdown-option status-option">
                            <p class="loading">Searching...</p>
                        </li>
                    </template>
                    <template v-else-if="trimmedInput.length >= 2 && searchError">
                        <li class="dropdown-option status-option" role="status" aria-live="polite">
                            <p class="loading">Couldn't load cities.</p>
                        </li>
                    </template>
                    <template v-else-if="trimmedInput.length >= 2 && searchResults.length">
                        <li
                            v-for="(result, index) in searchResults"
                            :key="result.id ?? `${result.lat},${result.lon},${index}`"
                        >
                            <button
                                type="button"
                                :class="['dropdown-option', 'option-button', {active: index === activeIndex}]"
                                :aria-current="isSameLocation(result, modelValue) ? 'true' : undefined"
                                @click="selectLocation(result)"
                                @mouseenter="activeIndex = index"
                            >
                                <Icon name="map-pin" class="option-icon" aria-hidden="true" />
                                <div class="result-info">
                                    <p class="city-name">{{ result.name }}</p>
                                    <p v-if="formatMeta(result)" class="city-meta">{{ formatMeta(result) }}</p>
                                </div>
                                <Icon
                                    v-if="isSameLocation(result, modelValue)"
                                    name="check"
                                    class="check-logo"
                                    aria-hidden="true"
                                />
                            </button>
                        </li>
                    </template>
                    <template v-else-if="trimmedInput.length >= 2">
                        <li class="dropdown-option status-option" role="status" aria-live="polite">
                            <p class="loading">No results found.</p>
                        </li>
                    </template>
                    <template v-else>
                        <li>
                            <button
                                type="button"
                                :class="['dropdown-option', 'option-button', {active: activeIndex === 0}]"
                                :aria-current="modelValue === null ? 'true' : undefined"
                                @click="selectLocation(null)"
                                @mouseenter="activeIndex = 0"
                            >
                                <Icon name="locate-fixed" class="option-icon" aria-hidden="true" />
                                <div class="result-info">
                                    <p class="city-name">Automatic</p>
                                </div>
                                <Icon
                                    v-if="modelValue === null"
                                    name="check"
                                    class="check-logo"
                                    aria-hidden="true"
                                />
                            </button>
                        </li>
                        <li v-if="modelValue">
                            <button
                                type="button"
                                :class="['dropdown-option', 'option-button', {active: activeIndex === 1}]"
                                aria-current="true"
                                @click="selectLocation(modelValue)"
                                @mouseenter="activeIndex = 1"
                            >
                                <Icon name="map-pin" class="option-icon" aria-hidden="true" />
                                <div class="result-info">
                                    <p class="city-name">{{ modelValue.name }}</p>
                                    <p v-if="formatMeta(modelValue)" class="city-meta">{{ formatMeta(modelValue) }}</p>
                                </div>
                                <Icon name="check" class="check-logo" aria-hidden="true" />
                            </button>
                        </li>
                    </template>
                </ul>
            </div>
        </div>
    </div>
</template>

<script>
import {searchLocations} from "@/utils/api";

export default {
    name: "LocationSearch",
    props: {
        modelValue: {
            type: Object,
            default: null,
        },
        onSelect: {
            type: Function,
        },
    },
    emits: ["update:modelValue"],
    data() {
        return {
            isOpen: false,
            inputValue: "",
            searchResults: [],
            isSearching: false,
            searchError: false,
            searchTimeout: null,
            abortController: null,
            activeIndex: -1,
        };
    },
    computed: {
        trimmedInput() {
            return this.inputValue.trim();
        },
        triggerLabel() {
            return this.modelValue?.name || "Automatic";
        },
        triggerIcon() {
            return this.modelValue ? "map-pin" : "locate-fixed";
        },
        selectableOptions() {
            if (this.trimmedInput.length >= 2) {
                return this.isSearching || this.searchError ? [] : this.searchResults;
            }
            if (this.trimmedInput.length === 1) {
                return [];
            }
            return this.modelValue ? [null, this.modelValue] : [null];
        },
    },
    beforeUnmount() {
        this.cancelPendingSearch();
    },
    methods: {
        openDropdown() {
            this.isOpen = true;
            this.activeIndex = -1;
            this.$nextTick(() => this.$refs.searchInput?.focus());
        },
        closeDropdown(restoreFocus = false) {
            if (!this.isOpen) return;
            this.isOpen = false;
            this.inputValue = "";
            this.searchResults = [];
            this.isSearching = false;
            this.searchError = false;
            this.activeIndex = -1;
            this.cancelPendingSearch();
            if (restoreFocus) {
                this.$nextTick(() => this.$refs.triggerButton?.focus());
            }
        },
        cancelPendingSearch() {
            if (this.searchTimeout) {
                clearTimeout(this.searchTimeout);
                this.searchTimeout = null;
            }
            if (this.abortController) {
                this.abortController.abort();
                this.abortController = null;
            }
        },
        debouncedSearch() {
            this.cancelPendingSearch();
            this.searchError = false;
            this.activeIndex = -1;

            if (this.trimmedInput.length < 2) {
                this.searchResults = [];
                this.isSearching = false;
                return;
            }

            this.isSearching = true;
            this.searchTimeout = setTimeout(this.performSearch, 300);
        },
        async performSearch() {
            const query = this.trimmedInput;
            if (query.length < 2) {
                this.isSearching = false;
                return;
            }

            const controller = new AbortController();
            this.abortController = controller;

            try {
                const results = await searchLocations(query, controller.signal);
                if (this.abortController !== controller) return;
                this.searchResults = results;
                this.searchError = false;
                this.activeIndex = results.length ? 0 : -1;
            } catch (error) {
                if (error?.name === "AbortError") return;
                console.error("Location search error:", error);
                this.searchResults = [];
                this.searchError = true;
            } finally {
                if (this.abortController === controller) {
                    this.isSearching = false;
                    this.abortController = null;
                }
            }
        },
        onInputKeydown(event) {
            if (event.key === "Escape") {
                event.preventDefault();
                this.closeDropdown(true);
                return;
            }

            const options = this.selectableOptions;
            if (!options.length) return;

            if (event.key === "ArrowDown") {
                event.preventDefault();
                this.activeIndex = (this.activeIndex + 1) % options.length;
            } else if (event.key === "ArrowUp") {
                event.preventDefault();
                this.activeIndex = this.activeIndex <= 0 ? options.length - 1 : this.activeIndex - 1;
            } else if (event.key === "Enter") {
                if (event.isComposing) return;
                event.preventDefault();
                const idx = this.activeIndex >= 0 ? this.activeIndex : 0;
                this.selectLocation(options[idx]);
            }
        },
        selectLocation(location) {
            const value = location
                ? {
                      id: location.id ?? null,
                      name: location.name,
                      region: location.region || "",
                      country: location.country || "",
                      lat: Number(location.lat),
                      lon: Number(location.lon),
                  }
                : null;
            this.$emit("update:modelValue", value);
            if (this.onSelect) this.onSelect(value);
            this.closeDropdown(true);
        },
        isSameLocation(a, b) {
            if (!a || !b) return false;
            return a.name === b.name && Number(a.lat) === Number(b.lat) && Number(a.lon) === Number(b.lon);
        },
        formatMeta(loc) {
            if (!loc) return "";
            const parts = [];
            if (loc.region && loc.region.toLowerCase() !== (loc.name || "").toLowerCase()) {
                parts.push(loc.region);
            }
            if (loc.country) {
                parts.push(loc.country);
            }
            return parts.join(", ");
        },
    },
};
</script>

<style scoped>
.search-wrapper {
    width: fit-content;
}

.dropdown-select {
    position: relative;
    display: flex;
    align-items: center;
    background-color: var(--color-secondary-background);
    width: 180px;
    height: 40px;
    border-radius: 12px;
    border: 1px solid var(--color-border-line);
    user-select: none;
    font-size: 1rem;
    font-family: Satoshi-Regular;
}

/* While open the panel replaces the trigger visually; hide its chrome so
   nothing peeks out around the panel's rounded corners */
.dropdown-select.open {
    background-color: transparent;
    border-color: transparent;
}

.trigger-button {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    height: 100%;
    padding: 0 10px 0 12px;
    background: transparent;
    border: none;
    border-radius: 12px;
    color: var(--color-secondary-text);
    font: inherit;
    text-align: left;
    cursor: pointer;
}

.trigger-button:focus-visible {
    outline: 2px solid var(--color-primary-text);
    outline-offset: 2px;
}

.trigger-label {
    flex: 1;
    min-width: 0;
    margin: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.arrow-logo {
    width: 1.2rem;
    height: 1.2rem;
    flex-shrink: 0;
    color: var(--color-secondary-text);
}

.option-icon {
    width: 1.2rem;
    height: 1.2rem;
    flex-shrink: 0;
    color: var(--color-secondary-text);
}

/* Panel overlays the trigger; top -1px aligns the panel's outer top edge
   with the trigger's, so nothing shifts upward on open. left/width mirror
   the dropdown's outer-box alignment so the panel equals the trigger's width. */
.dropdown-options {
    position: absolute;
    top: -1px;
    left: -1px;
    width: calc(100% + 2px);
    padding: 0 4px 4px;
    background-color: var(--color-secondary-background);
    border: 1px solid var(--color-border-line);
    border-radius: 12px;
    cursor: default;
    user-select: none;
    z-index: 5;
}

.search-row {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 40px;
    padding: 0 2px 0 8px;
    margin-bottom: 4px;
    color: var(--color-secondary-text);
}

.collapse-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: var(--color-secondary-text);
    cursor: pointer;
    flex-shrink: 0;
}

.collapse-button:focus-visible {
    outline: 2px solid var(--color-primary-text);
    outline-offset: 1px;
}

.search-row .arrow-logo {
    transform: rotate(180deg);
}

.form-input {
    flex: 1;
    min-width: 0;
    height: 100%;
    background-color: transparent;
    border: none;
    outline: none;
    font-family: Satoshi-Regular;
    font-size: 1rem;
    color: var(--color-secondary-text);
}

.form-input::placeholder {
    color: var(--color-tertiary-text);
}

.options-list {
    list-style: none;
    margin: 0;
    padding: 0;
    max-height: 210px;
    overflow-y: auto;
    overflow-x: hidden;
}

.dropdown-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    min-height: 36px;
    padding: 4px 4px 4px 8px;
    border-radius: 8px;
    color: var(--color-secondary-text);
}

.option-button {
    border: none;
    background: transparent;
    font: inherit;
    text-align: left;
    cursor: pointer;
}

.option-button:hover,
.option-button.active {
    background-color: color-mix(in srgb, var(--color-tertiary-text), transparent 80%);
}

.option-button:focus-visible {
    outline: 2px solid var(--color-primary-text);
    outline-offset: -2px;
}

.status-option {
    cursor: default;
}

.result-info {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    overflow: hidden;
}

.city-name {
    margin: 0;
    font-family: Satoshi-Bold;
    font-size: 0.9rem;
    color: var(--color-primary-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.city-meta {
    margin: 1px 0 0 0;
    font-size: 0.75rem;
    color: var(--color-tertiary-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.check-logo {
    width: 1.2rem;
    height: 1.2rem;
    flex-shrink: 0;
    margin-right: 4px;
    color: var(--color-primary-text);
}

.loading {
    margin: 0;
    padding: 4px 0;
    font-size: 0.9rem;
    color: var(--color-tertiary-text);
}
</style>
