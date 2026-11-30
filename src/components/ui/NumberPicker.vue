<template>
    <div class="number-picker">
        <button class="btn" :class="{disabled: modelValue === min}" @click="updateNumber('-')">
            <Icon name="minus" />
        </button>
        <h1>{{ modelValue }}</h1>
        <button class="btn" :class="{disabled: modelValue === max}" @click="updateNumber('+')">
            <Icon name="plus" />
        </button>
    </div>
</template>

<script>
export default {
    name: "NumberPicker",
    props: {
        modelValue: {
            type: Number,
            default: 10,
        },
        min: {
            type: Number,
            required: false,
        },
        max: {
            type: Number,
            required: false,
        },
        step: {
            type: Number,
            required: true,
        },
        onSelect: {
            type: Function,
        },
    },
    methods: {
        updateNumber(val) {
            let number = 0;
            if (val === "+") {
                number = this.modelValue + this.step <= this.max ? this.modelValue + this.step : this.modelValue;
            } else {
                number = this.modelValue - this.step >= this.min ? this.modelValue - this.step : this.modelValue;
            }
            this.$emit("update:modelValue", number);
            if (this.onSelect) this.onSelect(number);
        },
    },
};
</script>

<style scoped>
.number-picker {
    display: flex;
    align-items: center;
    background-color: var(--color-secondary-background);
    color: var(--color-secondary-text);
    width: 130px;
    height: 40px;
    border-radius: 12px;
    border: 1px solid var(--color-border-line);
    overflow: hidden;
    user-select: none;
    font-family: Satoshi-Regular;
}

/* Square end caps; the number's side borders draw the two dividers */
.btn {
    height: 100%;
    aspect-ratio: 1;
    flex-shrink: 0;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 0;
    background-color: transparent;
    border: none;
    outline: none;
    color: var(--color-secondary-text);
    cursor: pointer;
}

.btn svg {
    width: 1rem;
    height: 1rem;
}

.btn:hover {
    background-color: color-mix(in srgb, var(--color-tertiary-text), transparent 80%);
}

.disabled {
    opacity: 0.5;
    pointer-events: none;
}

.number-picker h1 {
    flex: 1;
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    margin: 0;
    font-size: 1rem;
    font-weight: normal;
    border-left: 1px solid var(--color-border-line);
    border-right: 1px solid var(--color-border-line);
}
</style>
