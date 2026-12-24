const isDev = import.meta.env.DEV;

export const COOLTAB_API_BASE = "https://cool-tab-api.vercel.app";
export const YAHOO_QUERY1_BASE = isDev ? "/yahoo-query1" : "https://query1.finance.yahoo.com";
export const YAHOO_QUERY2_BASE = isDev ? "/yahoo-query2" : "https://query2.finance.yahoo.com";

/**
 * Builds a CoolTab weather endpoint URL, appending manual coordinate/city
 * query params when a custom weatherLocation is selected.
 * @param {string} endpoint - e.g. "current-weather", "hourly-weather", "weekly-weather"
 * @param {{name?: string, lat?: number, lon?: number}|null} weatherLocation
 * @returns {string}
 */
export function buildWeatherUrl(endpoint, weatherLocation) {
    const url = new URL(`/api/${endpoint}`, COOLTAB_API_BASE);
    if (
        weatherLocation &&
        Number.isFinite(weatherLocation.lat) &&
        Number.isFinite(weatherLocation.lon)
    ) {
        url.searchParams.set("lat", String(weatherLocation.lat));
        url.searchParams.set("lon", String(weatherLocation.lon));
        if (weatherLocation.name) {
            url.searchParams.set("city", weatherLocation.name);
        }
    }
    return url.toString();
}

/**
 * Searches cities via CoolTab's location search endpoint.
 * @param {string} query
 * @param {AbortSignal} [signal]
 * @returns {Promise<Array<{id: number, name: string, region: string, country: string, lat: number, lon: number}>>}
 */
export async function searchLocations(query, signal) {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];

    const url = new URL("/api/search-location", COOLTAB_API_BASE);
    url.searchParams.set("q", trimmed);

    const res = await fetch(url.toString(), { signal });
    if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
}

export async function fetchYahoo(url) {
    if (!isDev && typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({ type: 'FETCH_YAHOO', url }, (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else if (response?.error) {
                    reject(new Error(response.error));
                } else if (response) {
                    resolve(response.data);
                } else {
                    reject(new Error("No response from background script"));
                }
            });
        });
    } else {
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
    }
}
