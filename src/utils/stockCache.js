import {fetchYahoo, YAHOO_QUERY1_BASE} from "./api";

/**
 * In-memory cache of Yahoo Finance chart data, shared by the Stock and
 * LargeStock widgets so both never fetch the same ticker+range twice per tab.
 *
 * Entry: { at: timestamp, data: parsedChart } — one entry per ticker:range.
 * A pending Promise is stored while a request is in flight so concurrent
 * callers await the same request instead of duplicating it.
 */

const CACHE_TTL_MS = 60_000; // Cache live charts for one minute

const cache = new Map();
const pending = new Map();

/**
 * Parses a Yahoo chart API response into the compact shape the widgets use.
 * Leading/trailing nulls are filled with the previous valid price.
 */
/**
 * Parses a Yahoo chart API response into the compact shape the widgets use.
 * Leading/trailing nulls are filled with the previous valid price.
 * @param {Object} result one entry of the Yahoo chart response's result array
 * @param {Number} [targetPoints=99] point count to downsample to; the small
 *     Stock widget renders 40, LargeStock renders 99 (one less than that
 *     divides evenly by the 7 x-axis label intervals)
 */
function parseChart(result, targetPoints = 99) {
    const meta = result.meta;
    let rawPrices = result.indicators?.quote[0]?.close || [];
    const rawTimestamps = result.timestamp || [];

    let lastValid = rawPrices.find((p) => p !== null) ?? meta.regularMarketPrice;
    rawPrices = rawPrices.map((p) => {
        if (p === null || p === undefined) return lastValid;
        lastValid = p;
        return p;
    });

    const prices = [];
    const timestamps = [];
    if (rawPrices.length > 0) {
        for (let i = 0; i < targetPoints; i++) {
            const index = Math.floor((i * (rawPrices.length - 1)) / (targetPoints - 1));
            prices.push(rawPrices[index]);
            timestamps.push(rawTimestamps[index] ?? null);
        }
    }

    return {meta, prices, timestamps};
}

/**
 * Fetches chart data for a ticker+range, deduplicating concurrent requests
 * and serving recent results from the in-memory cache.
 *
 * @param {String} ticker e.g. "AAPL" or "ASELS.IS"
 * @param {Object} rangeConfig {range: "1d", interval: "1m"} style config
 * @param {Number} [targetPoints=99] downsample point count (40 for Stock, 99 for LargeStock)
 * @returns {Promise<{meta: Object, prices: Number[], timestamps: Array}|null>}
 */
export async function getStockChart(ticker, rangeConfig, targetPoints = 99) {
    const key = `${ticker}:${rangeConfig.range}:${targetPoints}`;
    const now = Date.now();

    const cached = cache.get(key);
    if (cached && now - cached.at < CACHE_TTL_MS) {
        return cached.data;
    }

    const inFlight = pending.get(key);
    if (inFlight) return inFlight;

    const request = (async () => {
        try {
            const data = await fetchYahoo(
                `${YAHOO_QUERY1_BASE}/v8/finance/chart/${encodeURIComponent(ticker)}?range=${rangeConfig.range}&interval=${rangeConfig.interval}`,
            );

            if (data?.chart?.result?.length > 0) {
                const parsed = parseChart(data.chart.result[0], targetPoints);
                cache.set(key, {at: Date.now(), data: parsed});
                return parsed;
            }
            return null;
        } catch (e) {
            console.error("Error fetching live stock for", ticker, e);
            return null;
        } finally {
            pending.delete(key);
        }
    })();

    pending.set(key, request);
    return request;
}

/**
 * Computes the percent difference against the range-appropriate base price.
 * Shared by both stock widgets so the math stays identical between them.
 */
export function diffPercent(data, {range, useRangeBase}) {
    const currentPrice = data?.meta?.regularMarketPrice;
    if (!currentPrice) return 0;

    let base;
    if (useRangeBase && range !== "1d") {
        base = data.prices[0] ?? currentPrice;
    } else {
        base = data.meta.chartPreviousClose || data.meta.previousClose || currentPrice;
    }
    return base ? ((currentPrice - base) / base) * 100 : 0;
}
