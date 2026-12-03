<template>
    <div id="Buttons" class="buttons" :class="{revealed: isRevealed}">
        <button @click="toggleEditArea" class="button" title="Edit layout">
            <Icon name="edit" />
        </button>

        <button @click="toggleSidebar" class="button" title="Open settings">
            <Icon name="settings" />
        </button>
    </div>
</template>

<script>
import {useSettingsStore} from "@/settings";

export default {
    name: "Buttons",
    setup() {
        const settingsStore = useSettingsStore();
        return {settingsStore};
    },
    data() {
        return {
            isRevealed: false,
        };
    },
    mounted() {
        // Startup animation
        setTimeout(() => {
            this.isRevealed = true;
            setTimeout(() => {
                this.isRevealed = false;
            }, 1000); // Stay visible for 1s
        }, 500); // Wait a bit before showing

        this.windowHeight = window.innerHeight;
        window.addEventListener("resize", this.onResize, {passive: true});
        window.addEventListener("mousemove", this.checkProximity, {passive: true});
    },
    beforeUnmount() {
        window.removeEventListener("resize", this.onResize);
        window.removeEventListener("mousemove", this.checkProximity);
    },
    methods: {
        onResize() {
            this.windowHeight = window.innerHeight;
        },
        checkProximity(event) {
            const thresholdX = 150; // Width of detection area
            const thresholdY = 250; // Height of detection area (from bottom)
            const inZone = event.clientX < thresholdX && event.clientY > this.windowHeight - thresholdY;

            // Same zone as last event: nothing to update, no reactivity churn
            if (inZone === this.isRevealed) return;

            this.isRevealed = inZone;
        },
        toggleEditArea() {
            this.$emit("toggle-edit");
        },
        toggleSidebar() {
            this.$emit("toggle-sidebar");
        },
    },
};
</script>

<style scoped>
.buttons {
    aspect-ratio: 1/1;
    height: 30%;
    position: absolute;
    left: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    align-items: start;
    justify-content: end;
    flex-wrap: wrap-reverse;
    overflow: hidden;
    padding: 5px;
    gap: 10px;
    pointer-events: none;
}

.buttons.revealed .button {
    transform: translateX(0);
    opacity: 1;
}

/* Stagger delays */
.buttons .button:nth-child(1) {
    transition-delay: 0ms;
}
.buttons .button:nth-child(2) {
    transition-delay: 25ms;
}
.buttons .button:nth-child(3) {
    transition-delay: 50ms;
}

.button {
    margin: 0;
    border-radius: 50px;
    width: 40px;
    height: 40px;
    background-color: transparent;
    border: none;
    cursor: pointer;
    user-select: none;
    pointer-events: auto;

    /* Hidden state */
    transform: translateX(-100%);
    opacity: 0;
    transition: transform 200ms ease, opacity 200ms ease;
}

.button svg {
    width: 1.8rem;
    height: 1.8rem;
    color: var(--color-secondary-text);
    margin: 0;
}
</style>
