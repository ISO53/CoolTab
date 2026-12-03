<template>
    <button class="toggle" :class="{on: modelValue}" role="switch" :aria-checked="modelValue" @click="toggle">
        <span class="knob"></span>
    </button>
</template>

<script>
export default {
    name: "Toggle",
    props: {
        modelValue: {
            type: Boolean,
            default: false,
        },
        onSelect: {
            type: Function,
        },
    },
    methods: {
        toggle() {
            this.$emit("update:modelValue", !this.modelValue);
            if (this.onSelect) this.onSelect(!this.modelValue);
        },
    },
};
</script>

<style scoped>
.toggle {
    position: relative;
    width: 52px;
    height: 28px;
    padding: 0;
    border-radius: 14px;
    background-color: var(--color-secondary-background);
    border: 1px solid var(--color-border-line);
    cursor: pointer;
}

.knob {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background-color: var(--color-tertiary-background);
    /* Compositor-friendly: animating transform skips layout and paint */
    transition: transform 150ms ease;
}

.toggle.on {
    background-color: var(--color-tertiary-background);
    border-color: var(--color-tertiary-background);
}

.toggle.on .knob {
    transform: translateX(24px);
    background-color: var(--color-secondary-text);
}
</style>
