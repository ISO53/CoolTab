<template>
    <div ref="root" class="dropdown-button">
        <div class="split-button" :class="{open: isOpen}">
            <button class="action-segment" :disabled="disabled" @click="$emit('action')">
                <Icon v-if="icon" :name="icon" />
                <span>{{ action }}</span>
            </button>
            <button
                class="menu-segment"
                :disabled="disabled"
                :title="title"
                @click="toggle"
            >
                <Icon name="keyboard-arrow-down" class="arrow-logo" :class="{rotate: isOpen}" />
            </button>
        </div>

        <Teleport to="body">
            <ul v-if="isOpen" ref="menu" :class="['dropdown-menu', {flipped}]" :style="menuStyle">
                <li
                    v-for="item in items"
                    :key="item.id"
                    class="dropdown-menu-item"
                    :class="{danger: item.danger, disabled: item.disabled}"
                    :title="item.title"
                    @click="select(item)"
                >
                    <Icon :name="item.icon" />
                    <span>{{ item.label }}</span>
                </li>
            </ul>
        </Teleport>
    </div>
</template>

<script>
import {nextTick} from "vue";

export default {
    name: "DropdownButton",
    props: {
        action: {
            type: String,
            required: true,
        },
        icon: {
            type: String,
            default: "",
        },
        items: {
            type: Array,
            required: true,
        },
        title: {
            type: String,
            default: "",
        },
        disabled: {
            type: Boolean,
            default: false,
        },
    },
    emits: ["action", "select"],
    data() {
        return {
            isOpen: false,
            flipped: false,
            menuStyle: {},
        };
    },
    beforeUnmount() {
        this.removeListeners();
    },
    methods: {
        async toggle() {
            if (this.isOpen) {
                this.close();
                return;
            }
            // Width and left edge are known synchronously from the trigger;
            // applying them before the first paint avoids the menu flashing
            // at its natural width. position() only refines the vertical spot
            // (flip decision needs the rendered menu's height).
            const rect = this.$refs.root?.querySelector(".split-button")?.getBoundingClientRect();
            this.menuStyle = rect
                ? {top: `${rect.bottom + 2}px`, left: `${rect.left}px`, width: `${rect.width}px`}
                : {};
            this.flipped = false;
            this.isOpen = true;
            await nextTick();
            this.position();
            this.addListeners();
        },
        close() {
            if (!this.isOpen) return;
            this.isOpen = false;
            this.removeListeners();
        },
        select(item) {
            if (item.disabled) return;
            this.close();
            this.$emit("select", item);
        },
        position() {
            const trigger = this.$refs.root?.querySelector(".split-button");
            const menu = this.$refs.menu;
            if (!trigger || !menu) return;

            const rect = trigger.getBoundingClientRect();
            const menuHeight = menu.offsetHeight;

            // Same width as the trigger, right-aligned with it, flipping above
            // when there is no room below
            let top = rect.bottom + 2;
            if (top + menuHeight > window.innerHeight - 8) {
                top = rect.top - menuHeight - 2;
                this.flipped = true;
            } else {
                this.flipped = false;
            }
            let left = rect.left;
            const width = rect.width;
            if (left < 8) left = 8;
            if (left + width > window.innerWidth - 8) {
                left = window.innerWidth - 8 - width;
            }

            this.menuStyle = {top: `${top}px`, left: `${left}px`, width: `${width}px`};
        },
        onDocumentClick(event) {
            const root = this.$refs.root;
            const menu = this.$refs.menu;
            if (root?.contains(event.target) || menu?.contains(event.target)) return;
            this.close();
        },
        onKeydown(event) {
            if (event.key === "Escape") this.close();
        },
        addListeners() {
            document.addEventListener("click", this.onDocumentClick);
            document.addEventListener("keydown", this.onKeydown);
            // Closing on scroll keeps the menu anchored to its trigger
            window.addEventListener("scroll", this.close, true);
            window.addEventListener("resize", this.close);
        },
        removeListeners() {
            document.removeEventListener("click", this.onDocumentClick);
            document.removeEventListener("keydown", this.onKeydown);
            window.removeEventListener("scroll", this.close, true);
            window.removeEventListener("resize", this.close);
        },
    },
};
</script>

<style scoped>
.split-button {
    display: inline-flex;
    align-items: stretch;
    height: 32px;
}

.split-button:has(.action-segment:disabled) {
    opacity: 0.6;
}

.action-segment {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 0 12px 0 7px;
    border: 1px solid var(--color-border-line);
    background-color: var(--color-secondary-background);
    color: var(--color-secondary-text);
    border-radius: 12px 0 0 12px;
    font-family: Satoshi-Regular;
    font-size: 0.85rem;
    white-space: nowrap;
    cursor: pointer;
}

.action-segment svg {
    width: 1rem;
    height: 1rem;
}

/* Selector-style hover tint */
.action-segment:hover:not(:disabled) {
    background-color: color-mix(in srgb, var(--color-tertiary-text), transparent 80%);
}

/* While open the meeting corners tighten to 4px so button and menu read as
   one connected block (top corners when the menu flipped above) */
.split-button.open .action-segment {
    border-radius: 12px 0 0 4px;
}

.split-button.open.flipped .action-segment {
    border-radius: 4px 0 0 12px;
}

.action-segment:disabled {
    cursor: not-allowed;
}

.menu-segment {
    width: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    /* No left border: the action segment's right border acts as the divider */
    border-width: 1px 1px 1px 0;
    border-style: solid;
    border-color: var(--color-border-line);
    background-color: var(--color-secondary-background);
    color: var(--color-secondary-text);
    border-radius: 0 12px 12px 0;
    cursor: pointer;
}

.menu-segment:hover:not(:disabled),
.split-button.open .menu-segment {
    background-color: color-mix(in srgb, var(--color-tertiary-text), transparent 80%);
}

.split-button.open .menu-segment {
    border-radius: 0 12px 4px 0;
}

.split-button.open.flipped .menu-segment {
    border-radius: 0 4px 12px 0;
}

.menu-segment:disabled {
    cursor: not-allowed;
}

.menu-segment svg {
    width: 1rem;
    height: 1rem;
}

.menu-segment svg.rotate {
    transform: rotate(180deg);
}
</style>

<style>
/* The menu is teleported to <body>, so its styles are unscoped */
.dropdown-menu {
    position: fixed;
    list-style: none;
    padding: 4px;
    margin: 0;
    box-sizing: border-box;
    background-color: var(--color-secondary-background);
    border: 1px solid var(--color-border-line);
    border-radius: 4px 4px 12px 12px;
    z-index: 10002;
    user-select: none;
}

.dropdown-menu.flipped {
    border-radius: 12px 12px 4px 4px;
}

.dropdown-menu-item {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 32px;
    padding: 0 8px;
    border-radius: 8px;
    cursor: pointer;
    font-family: Satoshi-Regular;
    font-size: 0.85rem;
    color: var(--color-secondary-text);
    white-space: nowrap;
}

.dropdown-menu-item:hover:not(.disabled) {
    background-color: color-mix(in srgb, var(--color-tertiary-text), transparent 80%);
}

/* A disabled item explains itself through its title tooltip */
.dropdown-menu-item.disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.dropdown-menu-item svg {
    width: 1rem;
    height: 1rem;
    color: inherit;
}

.dropdown-menu-item.danger,
.dropdown-menu-item.danger svg {
    color: #ef4444;
}

.dropdown-menu-item.danger:hover {
    background-color: color-mix(in srgb, #ef4444, transparent 88%);
}
</style>
