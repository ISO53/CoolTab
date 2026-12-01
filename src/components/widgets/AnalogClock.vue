<template>
    <Widget style="border-radius: 50%">
        <div
            :key="settingsStore.analogClockStyle + '-' + syncKey"
            class="clock"
            :class="settingsStore.analogClockStyle.toLowerCase()"
            :style="clockDelayStyle"
        >
            <!-- Minimal Style -->
            <template v-if="settingsStore.analogClockStyle === 'Minimal'">
                <div class="hand hour-hand"></div>
                <div class="hand minute-hand"></div>
                <div class="dot second-hand"></div>
            </template>

            <!-- Classic Style -->
            <template v-else-if="settingsStore.analogClockStyle === 'Classic'">
                <div class="ticks">
                    <div v-for="i in 12" :key="i" class="tick" :style="{ transform: `rotate(${i * 30}deg)` }"></div>
                </div>
                <div class="classic-hand hour-hand"></div>
                <div class="classic-hand minute-hand"></div>
                <div class="classic-hand second-hand"></div>
                <div class="center-dot"></div>
            </template>
        </div>
    </Widget>
</template>

<script>
import Widget from "./Widget.vue";
import { useSettingsStore } from "@/settings";

export default {
    name: "AnalogClock",
    components: {
        Widget,
    },
    setup() {
        const settingsStore = useSettingsStore();
        return { settingsStore };
    },
    data() {
        return {
            syncKey: 0,
        };
    },
    computed: {
        clockDelayStyle() {
            // Recompute fresh wall-clock offsets whenever the style changes or the tab wakes up
            void this.settingsStore.analogClockStyle;
            void this.syncKey;

            const now = new Date();
            const secOffset = now.getSeconds() + now.getMilliseconds() / 1000;
            const minOffset = now.getMinutes() * 60 + secOffset;
            const hourOffset = (now.getHours() % 12) * 3600 + minOffset;

            return {
                "--second-delay": `-${secOffset.toFixed(3)}s`,
                "--minute-delay": `-${minOffset.toFixed(3)}s`,
                "--hour-delay": `-${hourOffset.toFixed(3)}s`,
            };
        },
    },
    mounted() {
        document.addEventListener("visibilitychange", this.handleVisibilityChange);
    },
    beforeUnmount() {
        document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    },
    methods: {
        handleVisibilityChange() {
            if (document.visibilityState === "visible") {
                this.syncKey += 1;
            }
        },
    },
};
</script>

<style scoped>
.clock {
    position: relative;
    width: 100%;
    height: 100%;
    aspect-ratio: 1 / 1;
    display: flex;
    justify-content: center;
    align-items: center;
    container-type: size;
}

/* Minimal Styles */
.second-hand {
    position: absolute;
    width: 50%;
    height: 10px;
    display: flex;
    justify-content: flex-start;
    align-items: center;
}

.minimal .second-hand {
    animation: spin-minimal-second 60s linear var(--second-delay, 0s) infinite;
}

.minimal .second-hand::after {
    content: "";
    width: 3cqw;
    height: 3cqw;
    border-radius: 50%;
    background-color: var(--color-primary-text);
    transform: translateX(1.5cqw);
}

.minute-hand {
    position: absolute;
    width: 45%;
    height: 3cqw;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    background-color: var(--color-tertiary-text);
    border-radius: 1.5cqw;
}

.minimal .minute-hand {
    animation: spin-minimal-minute 3600s linear var(--minute-delay, 0s) infinite;
}

.hour-hand {
    position: absolute;
    width: 35%;
    height: 6cqw;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    background-color: var(--color-secondary-text);
    border-radius: 3cqw;
}

.minimal .hour-hand {
    animation: spin-minimal-hour 43200s linear var(--hour-delay, 0s) infinite;
}

/* Classic Styles */
.tick {
    position: absolute;
    width: 100%;
    height: 100%;
    top: 0;
    left: 0;
}

.tick::after {
    content: "";
    position: absolute;
    top: 5%;
    left: 50%;
    width: 2px;
    height: 3%;
    background-color: var(--color-tertiary-text);
    transform: translateX(-50%);
    opacity: 0.5;
}

.classic-hand {
    position: absolute;
    background-color: var(--color-primary-text);
    transform-origin: left center;
    left: 50%;
    top: 50%;
    border-radius: 0;
    /* Sharp rectangles */
}

.classic .hour-hand {
    width: 25%;
    height: 1.5%;
    background-color: var(--color-secondary-text);
    animation: spin-classic 43200s linear var(--hour-delay, 0s) infinite;
}

.classic .minute-hand {
    width: 38%;
    height: 1%;
    background-color: var(--color-tertiary-text);
    animation: spin-classic 3600s linear var(--minute-delay, 0s) infinite;
}

.classic .second-hand {
    width: 42%;
    height: 0.5%;
    background-color: var(--color-primary-text);
    animation: spin-classic 60s linear var(--second-delay, 0s) infinite;
}

.center-dot {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 4cqw;
    height: 4cqw;
    background-color: var(--color-primary-text);
    border-radius: 50%;
    z-index: 10;
    transform: translate(-50%, -50%);
    border: 1px solid rgba(0, 0, 0, 0.2);
}

@keyframes spin-minimal-second {
    from {
        transform: rotate(90deg) translateX(-50%);
    }
    to {
        transform: rotate(450deg) translateX(-50%);
    }
}

@keyframes spin-minimal-minute {
    from {
        transform: rotate(90deg) translateX(-50%) translateX(1.5cqw);
    }
    to {
        transform: rotate(450deg) translateX(-50%) translateX(1.5cqw);
    }
}

@keyframes spin-minimal-hour {
    from {
        transform: rotate(90deg) translateX(-50%) translateX(3cqw);
    }
    to {
        transform: rotate(450deg) translateX(-50%) translateX(3cqw);
    }
}

@keyframes spin-classic {
    from {
        transform: translateY(-50%) rotate(-90deg);
    }
    to {
        transform: translateY(-50%) rotate(270deg);
    }
}
</style>
