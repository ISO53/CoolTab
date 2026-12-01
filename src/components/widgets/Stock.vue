<template>
    <Widget>
        <div class="stock">
            <svg class="graph" width="200" height="200" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                <defs>
                    <linearGradient id="live-gradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="var(--color-tertiary-text)" stop-opacity="1" />
                        <stop offset="100%" stop-color="var(--color-tertiary-text)" stop-opacity="0" />
                    </linearGradient>
                </defs>

                <path
                    v-if="pathData && settingsStore.widgetBackground !== 'Transparent'"
                    :d="pathData + ' L 100 100 L 0 100 Z'"
                    fill="url(#live-gradient)"
                    stroke="none"
                    class="live-fill"
                />

                <path
                    v-if="pathData"
                    :d="pathData"
                    stroke="var(--color-secondary-text)"
                    stroke-width="2"
                    fill="none"
                    class="live-line"
                />
            </svg>

            <div class="stock-info">
                <div v-if="currentData">
                    <h1 class="ticker">{{ currentTickerDisplay }}</h1>
                    <h1 class="diff">
                        {{ diffPercentDisplay }}
                    </h1>
                </div>
                <h1 v-if="currentData" class="price">{{ formattedPrice }}</h1>

                <div v-else class="loading-container">
                    <h1 class="ticker">{{ currentTickerDisplay }}</h1>
                    <p class="loading-text">Loading data...</p>
                </div>

                <p class="last-updated">
                    {{ lastUpdatedDisplay }}
                </p>
            </div>
        </div>
    </Widget>
</template>

<script>
import Widget from "./Widget.vue";
import {useSettingsStore} from "@/settings";
import {getStockChart, diffPercent} from "@/utils/stockCache";

export default {
    name: "Stock",
    components: {
        Widget,
    },
    setup() {
        const settingsStore = useSettingsStore();
        return {settingsStore};
    },
    data() {
        return {
            selected: 0,
            stockDataCache: {},
            lastUpdated: null,
            intervalId: null,
            fetchIntervalId: null,
            formatters: {},
        };
    },
    computed: {
        currentTicker() {
            const tickers = this.settingsStore.stock.tickers;
            if (!tickers?.length) return null;
            return tickers[this.selected % tickers.length];
        },
        currentData() {
            if (!this.currentTicker) return null;
            return this.stockDataCache[this.currentTicker];
        },
        currentTickerDisplay() {
            return this.currentData?.meta?.symbol || this.currentTicker || "---";
        },
        diffPercentDisplay() {
            if (!this.currentData) return "0.00%";
            const diff = this.currentData.diffPercent;
            return `${diff > 0 ? "+" : ""}${diff.toFixed(2)}%`;
        },
        formattedPrice() {
            if (!this.currentData) return "$0.00";
            return this.getFormatter(this.currentData.meta.currency).format(
                this.currentData.meta.regularMarketPrice,
            );
        },
        pathData() {
            const targetPoints = 40;
            if (!this.currentData?.prices?.length) {
                let d = "";
                for (let i = 0; i < targetPoints; i++) {
                    const x = (i / (targetPoints - 1)) * 100;
                    d += `${i === 0 ? "M " : " L "}${x} 45`;
                }
                return d;
            }

            const prices = this.currentData.prices;
            const max = Math.max(...prices);
            const min = Math.min(...prices);
            const range = max - min || 1;

            let d = "";
            for (let i = 0; i < prices.length; i++) {
                const x = (i / (prices.length - 1)) * 100;
                // Map prices to y range [20, 70] to leave space for text at the top and price at the bottom
                const y = 70 - ((prices[i] - min) / range) * 50;
                d += `${i === 0 ? "M " : " L "}${x} ${y}`;
            }
            return d;
        },
        lastUpdatedDisplay() {
            if (!this.lastUpdated) return "";
            return this.lastUpdated.toLocaleTimeString(undefined, {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: this.settingsStore.timeFormat === "12h",
            });
        }
    },
    watch: {
        "settingsStore.stock.tickers"() {
            this.fetchAllStockInfo();
        },
    },
    mounted() {
        this.fetchAllStockInfo();
        this.fetchIntervalId = setInterval(this.fetchAllStockInfo, 60000); // Fetch every minute
        this.intervalId = setInterval(this.setSelected, 8000); // Cycle every 8 seconds
        document.addEventListener("visibilitychange", this.handleVisibilityChange);
    },
    unmounted() {
        if (this.intervalId) clearInterval(this.intervalId);
        if (this.fetchIntervalId) clearInterval(this.fetchIntervalId);
        document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    },
    methods: {
        // NumberFormat construction is expensive; cache one per currency
        getFormatter(currency) {
            const code = currency || "USD";
            if (!this.formatters[code]) {
                this.formatters[code] = new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: code,
                });
            }
            return this.formatters[code];
        },
        async fetchAllStockInfo() {
            if (document.hidden) return;
            const tickers = this.settingsStore.stock.tickers;
            if (!tickers?.length) return;

            const results = await Promise.all(
                tickers.map((ticker) => getStockChart(ticker, {range: "1d", interval: "1m"}, 40)),
            );

            const nextCache = {...this.stockDataCache};
            for (let i = 0; i < tickers.length; i++) {
                const data = results[i];
                if (!data) continue;
                nextCache[tickers[i]] = {
                    meta: data.meta,
                    prices: data.prices,
                    diffPercent: diffPercent(data, {range: "1d", useRangeBase: false}),
                };
            }
            this.stockDataCache = nextCache;
            this.lastUpdated = new Date();
        },
        setSelected() {
            const tickers = this.settingsStore.stock.tickers;
            if (tickers && tickers.length > 0) {
                this.selected = (this.selected + 1) % tickers.length;
            }
        },
        handleVisibilityChange() {
            // Back foreground: resume right away so stale prices refresh fast
            if (document.visibilityState === "visible") {
                this.fetchAllStockInfo();
            }
        },
    },
};
</script>

<style scoped>
.stock {
    position: relative;
    width: 100%;
    height: 100%;
    aspect-ratio: 1 / 1;
    font-family: Satoshi-Medium;
    overflow: hidden;
    container-type: size;
}

.stock:hover .last-updated {
    opacity: 1;
}

.graph {
    position: absolute;
    width: 100%;
    height: 100%;
    z-index: 2;
    bottom: 0;
    left: 0;
}

.live-line {
    transition: d 500ms ease;
}

.live-fill {
    transition: d 500ms ease;
}

.stock-info {
    width: 100%;
    height: 100%;
    position: absolute;
    padding: 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    z-index: 3;
    pointer-events: none;
}

.ticker {
    font-size: 12cqw;
    line-height: 12cqw;
    margin: 0;
    font-family: Satoshi-Black;
}

.diff {
    font-size: 9cqw;
    line-height: 9cqw;
    margin: 0;
    font-family: Satoshi-Light;
}

.price {
    font-size: 16cqw;
    line-height: 16cqw;
    margin: 0;
    font-family: Satoshi-Medium;
}

.last-updated {
    position: absolute;
    top: 10px;
    right: 10px;
    font-size: 7cqw;
    line-height: 7cqw;
    margin: 0;
    font-family: Satoshi-Light;
    opacity: 0;
    transition: opacity 200ms ease;
}

.loading-container {
    display: flex;
    flex-direction: column;
    justify-content: center;
    height: 100%;
}

.loading-text {
    font-size: 8cqw;
    color: var(--color-tertiary-text);
    margin: 5px 0 0 0;
}
</style>
