<template>
    <div class="search-wrapper">
        <div :class="['dropdown-select', {open: isOpen}]" @click.stop="toggleDropdown" v-click-outside="closeDropdown">
            <template v-if="!isOpen">
                <p class="trigger-label">{{ modelValue.length }} stocks selected.</p>
                <Icon name="keyboard-arrow-down" class="arrow-logo" />
            </template>

            <!-- Open: one panel replacing the trigger; the searchbar is its first
                 row, sitting exactly where the trigger was -->
            <div v-else class="dropdown-options" @click.stop>
                <div class="search-row">
                    <input
                        ref="searchInput"
                        class="form-input"
                        type="text"
                        v-model="inputValue"
                        @input="debouncedSearch"
                        placeholder="Search ticker..."
                    />
                    <Icon name="keyboard-arrow-down" class="arrow-logo" @click.stop="toggleDropdown" />
                </div>

                <ul class="options-list">
                    <template v-if="inputValue && isSearching">
                        <li class="dropdown-option"><p class="loading">Searching...</p></li>
                    </template>
                    <template v-else-if="inputValue && searchResults.length">
                        <li
                            v-for="(result, index) in searchResults"
                            :key="'res-' + index"
                            class="dropdown-option search-result"
                            @click="addValue(result.symbol)"
                        >
                            <div class="result-info">
                                <p class="symbol">{{ result.symbol }}</p>
                                <p class="shortname">{{ result.shortname || result.longname || result.typeDisp }}</p>
                            </div>
                            <Icon v-if="modelValue.includes(result.symbol)" name="check" class="check-logo" />
                            <span v-else class="exchange">{{ result.exchDisp }}</span>
                        </li>
                    </template>
                    <template v-else-if="inputValue">
                        <li class="dropdown-option"><p class="loading">No results found.</p></li>
                    </template>
                    <template v-else>
                        <li v-for="(value, index) in modelValue" :key="'sel-' + index" class="dropdown-option">
                            <p class="ticker">{{ value }}</p>
                            <button @click="removeValue(index)" class="delete-button">
                                <Icon name="close" />
                            </button>
                        </li>
                        <li v-if="!modelValue.length" class="dropdown-option">
                            <p class="loading">No stocks selected.</p>
                        </li>
                    </template>
                </ul>
            </div>
        </div>
    </div>
</template>

<script>
import {YAHOO_QUERY2_BASE, fetchYahoo} from "@/utils/api";

export default {
    name: "StockSearch",
    props: {
        modelValue: {
            type: Array,
            default: () => [],
        },
        onSelect: {
            type: Function,
        },
    },
    data() {
        return {
            isOpen: false,
            inputValue: "",
            searchResults: [],
            isSearching: false,
            searchTimeout: null,
        };
    },
    methods: {
        toggleDropdown() {
            this.isOpen = !this.isOpen;
            if (this.isOpen) {
                this.$nextTick(() => this.$refs.searchInput?.focus());
            } else {
                this.inputValue = "";
                this.searchResults = [];
            }
        },
        closeDropdown() {
            this.isOpen = false;
            this.inputValue = "";
            this.searchResults = [];
        },
        debouncedSearch() {
            if (this.searchTimeout) clearTimeout(this.searchTimeout);

            if (!this.inputValue.trim()) {
                this.searchResults = [];
                this.isSearching = false;
                return;
            }

            this.isSearching = true;
            this.searchTimeout = setTimeout(this.performSearch, 500);
        },
        async performSearch() {
            try {
                const data = await fetchYahoo(
                    `${YAHOO_QUERY2_BASE}/v1/finance/search?q=${encodeURIComponent(this.inputValue.trim())}`,
                );
                this.searchResults = data.quotes || [];
            } catch (error) {
                console.error("Yahoo Finance search error:", error);
                this.searchResults = [];
            } finally {
                this.isSearching = false;
            }
        },
        addValue(symbol) {
            if (symbol && !this.modelValue.includes(symbol)) {
                const updatedValues = [...this.modelValue, symbol];
                this.$emit("update:modelValue", updatedValues);
                this.inputValue = "";
                this.searchResults = [];
                if (this.onSelect) this.onSelect(updatedValues);
            } else {
                this.inputValue = "";
                this.searchResults = [];
            }
        },
        removeValue(index) {
            const updatedValues = [...this.modelValue];
            updatedValues.splice(index, 1);
            this.$emit("update:modelValue", updatedValues);
            if (this.onSelect) this.onSelect(updatedValues);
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
    gap: 8px;
    background-color: var(--color-secondary-background);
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

/* While open the panel replaces the trigger visually; hide its chrome so
   nothing peeks out around the panel's rounded corners */
.dropdown-select.open {
    background-color: transparent;
    border-color: transparent;
}

.trigger-label {
    flex: 1;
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
    padding: 0 6px 0 4px;
    margin-bottom: 4px;
    color: var(--color-secondary-text);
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
    min-height: 36px;
    padding: 4px 4px 4px 8px;
    border-radius: 8px;
    color: var(--color-secondary-text);
}

.dropdown-option:hover {
    background-color: color-mix(in srgb, var(--color-tertiary-text), transparent 80%);
}

.search-result {
    cursor: pointer;
}

.result-info {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    overflow: hidden;
}

.symbol {
    margin: 0;
    font-family: Satoshi-Bold;
    font-size: 0.9rem;
    color: var(--color-primary-text);
}

.shortname {
    margin: 1px 0 0 0;
    font-size: 0.75rem;
    color: var(--color-tertiary-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.exchange {
    flex-shrink: 0;
    margin-right: 4px;
    font-size: 0.75rem;
    color: var(--color-tertiary-text);
}

.check-logo {
    width: 1.2rem;
    height: 1.2rem;
    flex-shrink: 0;
    margin-right: 4px;
    color: var(--color-primary-text);
}

.ticker {
    flex: 1;
    margin: 0;
    font-size: 1rem;
}

.delete-button {
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    padding: 0;
    border: none;
    border-radius: 50%;
    background-color: transparent;
    color: var(--color-tertiary-text);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
}

.delete-button svg {
    width: 1.2rem;
    height: 1.2rem;
}

.delete-button:hover {
    color: var(--color-primary-text);
}

.loading {
    margin: 0;
    padding: 4px 0;
    font-size: 0.9rem;
    color: var(--color-tertiary-text);
}
</style>
