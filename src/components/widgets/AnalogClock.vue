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

            <!-- Antique Style -->
            <template v-else-if="settingsStore.analogClockStyle === 'Antique'">
                <!-- Static Dial: Railway Minute Track + Engraved Roman Numerals -->
                <svg class="antique-layer antique-dial" viewBox="0 0 200 200" aria-hidden="true">
                    <g class="antique-track">
                        <circle cx="100" cy="100" r="96.2" class="antique-ring" />
                        <circle cx="100" cy="100" r="92.2" class="antique-ring" />
                        <template v-for="i in 60" :key="'m-' + i">
                            <rect
                                v-if="(i - 1) % 5 === 0"
                                x="99.2"
                                y="3.8"
                                width="1.6"
                                height="4"
                                class="antique-hour-block"
                                :transform="`rotate(${(i - 1) * 6} 100 100)`"
                            />
                            <line
                                v-else
                                x1="100"
                                y1="3.8"
                                x2="100"
                                y2="7.8"
                                class="antique-minute-tick"
                                :transform="`rotate(${(i - 1) * 6} 100 100)`"
                            />
                        </template>
                    </g>

                    <g class="antique-numerals">
                        <g
                            v-for="num in antiqueNumerals"
                            :key="num.label"
                            :transform="`rotate(${num.angle} 100 100)`"
                        >
                            <g :transform="`translate(100 11.4) scale(${num.scaleX} 0.94) translate(${-num.totalWidth / 2} 0)`">
                                <path
                                    v-for="(glyph, idx) in num.glyphs"
                                    :key="idx"
                                    :d="glyph.d"
                                    :transform="`translate(${glyph.x} 0)`"
                                />
                            </g>
                        </g>
                    </g>
                </svg>

                <!-- Hour Hand (Antique Gothic Open Teardrop & Concave Diamond Spade) -->
                <svg class="antique-layer antique-hand antique-hour-hand" viewBox="0 0 200 200" aria-hidden="true">
                    <!-- Mid crossbar pin -->
                    <rect x="96.8" y="74.3" width="6.4" height="1.45" rx="0.7" fill="currentColor" />
                    <!-- Uniform-weight pierced teardrop loop & concave gothic diamond -->
                    <g fill="none" stroke="currentColor" stroke-width="1.95" stroke-linejoin="miter" stroke-miterlimit="6">
                        <path
                            d="M 100 95.7 C 96.5 95.3 95.3 92.8 95.5 89.4 C 95.7 85.1 97.6 79.9 100 75 C 102.4 79.9 104.3 85.1 104.5 89.4 C 104.7 92.8 103.5 95.3 100 95.7 Z"
                        />
                        <path
                            d="M 100 54.5 C 98.2 59.8 96 63.4 93.2 65.5 C 96 67.5 98.2 70.8 100 75 C 101.8 70.8 104 67.5 106.8 65.5 C 104 63.4 101.8 59.8 100 54.5 Z"
                        />
                    </g>
                    <!-- Slender needle tip matching the diamond stroke weight -->
                    <path fill="currentColor" d="M 100 39.5 L 100.98 55.2 L 99.02 55.2 Z" />
                </svg>

                <!-- Minute Hand (Antique Elongated Open Lance Loop & Concave Diamond) -->
                <svg class="antique-layer antique-hand antique-minute-hand" viewBox="0 0 200 200" aria-hidden="true">
                    <!-- Mid crossbar pin -->
                    <rect x="97.1" y="46.3" width="5.8" height="1.4" rx="0.7" fill="currentColor" />
                    <!-- Uniform-weight elongated lance loop & concave gothic diamond -->
                    <g fill="none" stroke="currentColor" stroke-width="1.95" stroke-linejoin="miter" stroke-miterlimit="6">
                        <path
                            d="M 100 95.7 C 97.6 95.3 96.6 92.8 96.7 89.4 C 96.9 81.8 98.6 58.9 100 47 C 101.4 58.9 103.1 81.8 103.3 89.4 C 103.4 92.8 102.4 95.3 100 95.7 Z"
                        />
                        <path
                            d="M 100 27 C 98.7 31.5 97.1 34.8 95 36.8 C 97.1 38.8 98.7 42.1 100 47 C 101.3 42.1 102.9 38.8 105 36.8 C 102.9 34.8 101.3 31.5 100 27 Z"
                        />
                    </g>
                    <!-- Slender needle tip matching the diamond stroke weight -->
                    <path fill="currentColor" d="M 100 11.5 L 100.98 27.8 L 99.02 27.8 Z" />
                </svg>

                <!-- Second Hand (Fine Antique Needle + Counterweight Bar, Stepping 1/sec) -->
                <svg class="antique-layer antique-hand antique-second-hand" viewBox="0 0 200 200" aria-hidden="true">
                    <path
                        d="
                            M 99.7 8.5
                            L 100.3 8.5
                            L 100.65 97.4
                            A 2.6 2.6 0 0 1 100.65 102.6
                            L 100.75 110.2
                            L 101.35 111
                            L 101.25 124.8
                            L 100 125.8
                            L 98.75 124.8
                            L 98.65 111
                            L 99.25 110.2
                            L 99.35 102.6
                            A 2.6 2.6 0 0 1 99.35 97.4
                            Z
                        "
                    />
                </svg>

                <!-- Center Boss -->
                <svg class="antique-layer antique-cap" viewBox="0 0 200 200" aria-hidden="true">
                    <circle cx="100" cy="100" r="3.6" class="antique-cap-outer" />
                </svg>
            </template>
        </div>
    </Widget>
</template>

<script>
import Widget from "./Widget.vue";
import { useSettingsStore } from "@/settings";

// Hand-crafted tall high-contrast engraved Roman numeral glyphs (height: 26 units)
const ROMAN_GLYPHS = {
    I: {
        width: 5.4,
        d: "M 0.05 0 L 5.35 0 L 5.35 0.85 C 4.1 0.95 3.9 1.55 3.9 2.7 L 3.9 23.3 C 3.9 24.45 4.1 25.05 5.35 25.15 L 5.35 26 L 0.05 26 L 0.05 25.15 C 1.3 25.05 1.5 24.45 1.5 23.3 L 1.5 2.7 C 1.5 1.55 1.3 0.95 0.05 0.85 Z",
    },
    V: {
        width: 12.6,
        d: "M 0 0 L 5.1 0 L 5.1 0.85 C 3.9 0.95 3.6 1.45 3.78 2.45 L 6.85 19.6 L 10.15 2.45 C 10.33 1.45 9.95 0.95 8.7 0.85 L 8.7 0 L 12.6 0 L 12.6 0.85 C 11.6 0.95 11.4 1.45 11.2 2.45 L 6.7 26 L 5.8 26 L 1.38 2.45 C 1.18 1.45 0.95 0.95 0 0.85 Z",
    },
    X: {
        width: 12.0,
        d: "M 0.1 0 L 5.0 0 L 5.0 0.85 C 3.95 0.95 3.55 1.4 3.75 2.2 L 10.55 23.8 C 10.8 24.6 11.15 25.05 11.9 25.15 L 11.9 26 L 7.0 26 L 7.0 25.15 C 8.05 25.05 8.45 24.6 8.25 23.8 L 1.45 2.2 C 1.2 1.4 0.85 0.95 0.1 0.85 Z M 7.7 0 L 11.5 0 L 11.5 0.85 C 10.55 0.95 10.15 1.4 9.92 2.2 L 3.12 23.8 C 2.9 24.6 3.3 25.05 4.3 25.15 L 4.3 26 L 0.5 26 L 0.5 25.15 C 1.45 25.05 1.85 24.6 2.08 23.8 L 8.88 2.2 C 9.1 1.4 8.7 0.95 7.7 0.85 Z",
    },
};

function buildAntiqueNumerals() {
    // Traditional horological watchmaker's four (IIII)
    const specs = [
        { label: "XII", angle: 0, scaleX: 0.94 },
        { label: "I", angle: 30, scaleX: 1 },
        { label: "II", angle: 60, scaleX: 1 },
        { label: "III", angle: 90, scaleX: 0.96 },
        { label: "IIII", angle: 120, scaleX: 0.9 },
        { label: "V", angle: 150, scaleX: 0.98 },
        { label: "VI", angle: 180, scaleX: 0.96 },
        { label: "VII", angle: 210, scaleX: 0.92 },
        { label: "VIII", angle: 240, scaleX: 0.86 },
        { label: "IX", angle: 270, scaleX: 0.96 },
        { label: "X", angle: 300, scaleX: 0.98 },
        { label: "XI", angle: 330, scaleX: 0.96 },
    ];

    return specs.map((spec) => {
        const chars = spec.label.split("");
        const glyphs = [];
        let cursor = 0;

        chars.forEach((ch, idx) => {
            const g = ROMAN_GLYPHS[ch];
            if (idx > 0) {
                const prev = chars[idx - 1];
                // Tight antique kerning so adjacent serifs kiss cleanly into a continuous rail
                if (prev === "I" && ch === "I") cursor -= 0.95;
                else if (prev === "V" && ch === "I") cursor -= 0.8;
                else if (prev === "X" && ch === "I") cursor -= 0.5;
                else if (prev === "I" && ch === "X") cursor -= 0.4;
            }
            glyphs.push({ d: g.d, x: cursor });
            cursor += g.width;
        });

        return {
            label: spec.label,
            angle: spec.angle,
            scaleX: spec.scaleX,
            totalWidth: cursor,
            glyphs,
        };
    });
}

const ANTIQUE_NUMERALS = buildAntiqueNumerals();

export default {
    name: "AnalogClock",
    components: {
        Widget,
    },
    setup() {
        const settingsStore = useSettingsStore();
        return { settingsStore, antiqueNumerals: ANTIQUE_NUMERALS };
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

/* Antique Styles */
.antique-layer {
    position: absolute;
    inset: 0;
    width: 100cqw;
    height: 100cqh;
    pointer-events: none;
    display: block;
}

.antique-track {
    opacity: 0.5;
}

.antique-ring {
    fill: none;
    stroke: var(--color-secondary-text);
    stroke-width: 0.55;
}

.antique-minute-tick {
    stroke: var(--color-secondary-text);
    stroke-width: 0.5;
}

.antique-hour-block {
    fill: var(--color-secondary-text);
}

.antique-numerals {
    fill: var(--color-secondary-text);
}

.antique-hand {
    transform-origin: center center;
}

.antique-hour-hand {
    color: var(--color-secondary-text);
    animation: spin-antique 43200s linear var(--hour-delay, 0s) infinite;
}

.antique-minute-hand {
    color: var(--color-tertiary-text);
    animation: spin-antique 3600s linear var(--minute-delay, 0s) infinite;
}

.antique-second-hand {
    fill: var(--color-primary-text);
    animation: spin-antique 60s steps(60, end) var(--second-delay, 0s) infinite;
}

.antique-cap-outer {
    fill: var(--color-primary-text);
}

@keyframes spin-antique {
    from {
        transform: rotate(0deg);
    }
    to {
        transform: rotate(360deg);
    }
}
</style>
