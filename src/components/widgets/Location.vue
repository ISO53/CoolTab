<template>
    <Widget>
        <div class="location-widget" ref="widgetWrap">
            <!-- Location Info -->
            <div class="location-info">
                <p class="city-info">{{ city }}</p>
                <p>{{ lat }}° {{ lon }}°</p>
                <p>{{ Number(lat) >= 0 ? "Northern" : "Southern" }} Hemisphere</p>
                <p>IPv4: {{ ip }}</p>
            </div>

            <!-- Static 2D Canvas 3D Globe -->
            <canvas ref="globeCanvas" class="globe-canvas"></canvas>
            <div v-if="hasCoords && markerPos.visible" class="location-marker" :style="markerStyle"></div>
        </div>
    </Widget>
</template>

<script>
import Widget from "./Widget.vue";
import { useSettingsStore } from "@/settings";
import { renderGlobe, parseColorRgb } from "@/utils/globeRenderer";

export default {
    name: "Location",
    components: {
        Widget,
    },
    setup() {
        const settingsStore = useSettingsStore();
        return { settingsStore };
    },
    data() {
        return {
            resizeObserver: null,
            resizeTimeout: null,
            lastWidth: 0,
            lastHeight: 0,
            markerPos: { x: 0.55, y: 0.70, visible: false },
        };
    },
    computed: {
        ip() {
            return this.settingsStore.location?.ip;
        },
        city() {
            return this.settingsStore.location?.city;
        },
        lat() {
            return this.settingsStore.location?.lat;
        },
        lon() {
            return this.settingsStore.location?.lon;
        },
        hasCoords() {
            return this.lat !== null && this.lat !== undefined && this.lon !== null && this.lon !== undefined;
        },
        globeRgb() {
            return parseColorRgb(this.settingsStore.colors.color_secondary_text);
        },
        isDark() {
            return (this.settingsStore.colorPalette?.theme || "Dark").toLowerCase() !== "light";
        },
        markerStyle() {
            return {
                left: `${(this.markerPos.x * 100).toFixed(2)}%`,
                top: `${(this.markerPos.y * 100).toFixed(2)}%`,
            };
        },
    },
    watch: {
        globeRgb() {
            this.drawGlobe();
        },
        isDark() {
            this.drawGlobe();
        },
        lat() {
            this.drawGlobe();
        },
        lon() {
            this.drawGlobe();
        },
    },
    mounted() {
        // ResizeObserver fires immediately on attach with the laid-out size,
        // avoiding a duplicate initial draw and forced offsetWidth reflows.
        this.setupResizeObserver();
        this.fetchIP();
    },
    beforeUnmount() {
        if (this.resizeTimeout) {
            clearTimeout(this.resizeTimeout);
            this.resizeTimeout = null;
        }
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }
    },
    methods: {
        drawGlobe() {
            const canvas = this.$refs.globeCanvas;
            if (!canvas || this.lastWidth <= 0 || this.lastHeight <= 0) return;

            this.markerPos = renderGlobe(canvas, {
                width: this.lastWidth,
                height: this.lastHeight,
                dpr: window.devicePixelRatio || 1,
                lat: this.lat,
                lon: this.lon,
                rgb: this.globeRgb,
                isDark: this.isDark,
            });
        },

        setupResizeObserver() {
            const wrap = this.$refs.widgetWrap;
            if (!wrap) return;

            this.resizeObserver = new ResizeObserver((entries) => {
                const entry = entries[entries.length - 1];
                if (!entry) return;

                const width = Math.round(entry.contentRect.width);
                const height = Math.round(entry.contentRect.height);
                if (width <= 0 || height <= 0) return;
                if (width === this.lastWidth && height === this.lastHeight) return;

                const isFirstDraw = this.lastWidth === 0;
                this.lastWidth = width;
                this.lastHeight = height;

                if (isFirstDraw) {
                    this.drawGlobe();
                } else {
                    if (this.resizeTimeout) clearTimeout(this.resizeTimeout);
                    this.resizeTimeout = setTimeout(() => {
                        this.drawGlobe();
                    }, 120);
                }
            });
            this.resizeObserver.observe(wrap);
        },

        async fetchIP() {
            const cacheTime = 12 * 60 * 60 * 1000; // 12 hours
            const now = new Date();
            const lastUpdated = this.settingsStore.location?.lastUpdated;

            if (lastUpdated && now - lastUpdated < cacheTime) {
                return;
            }

            try {
                const res = await fetch("https://cool-tab-api.vercel.app/api/get-location");
                const data = await res.json();
                this.settingsStore.setLocation({
                    ...data,
                    lastUpdated: now,
                });
            } catch (e) {
                console.error("Failed to fetch location info:", e);
            }
        },
    },
};
</script>

<style scoped>
.location-widget {
    position: relative;
    width: 100%;
    height: 100%;
    aspect-ratio: 1 / 1;
    font-family: Satoshi-Medium;
    overflow: hidden;
    container-type: size;
}

.location-info {
    position: absolute;
    top: 0;
    left: 0;
    padding: 10px;
    z-index: 3;
    font-family: Satoshi-Light;
    font-size: 6cqw;
    line-height: 6cqw;
}

.city-info {
    font-size: 12cqw;
    line-height: 12cqw;
    font-family: Satoshi-Black;
}

.globe-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0.82;
    z-index: 1;
    pointer-events: none;
}

.location-marker {
    position: absolute;
    width: 3cqw;
    height: 3cqw;
    background-color: var(--color-primary-text);
    border-radius: 50%;
    transform: translate(-50%, -50%);
    pointer-events: none;
    z-index: 2;
    box-shadow:
        0 0 0 2cqw color-mix(in srgb, var(--color-primary-text), transparent 78%),
        0 0 6px color-mix(in srgb, var(--color-primary-text), transparent 45%);
}

.location-marker::after {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: 11cqw;
    height: 11cqw;
    background-color: inherit;
    border-radius: 50%;
    transform: translate3d(-50%, -50%, 0) scale(0.28);
    opacity: 0;
    pointer-events: none;
}

/* Only animate the pulse ring on hover so idle GPU usage stays at 0% */
.location-widget:hover .location-marker::after {
    will-change: transform, opacity;
    animation: pulse 1.8s cubic-bezier(0.2, 0.7, 0.3, 1) infinite;
}

@keyframes pulse {
    0% {
        transform: translate3d(-50%, -50%, 0) scale(0.28);
        opacity: 0.7;
    }
    100% {
        transform: translate3d(-50%, -50%, 0) scale(1);
        opacity: 0;
    }
}
</style>
