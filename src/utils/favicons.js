import {getItem, setItem} from "./db";

// Session cache of favicon resolutions, hostname -> Promise<String|null>.
// A resolved null means "no favicon could be resolved".
// Any blob: URLs stored here are owned by this session cache and freed on tab close.
const faviconCache = new Map();

// Returns the extension's MV3 /_favicon/ endpoint base URL on Chromium 104+
// when the "favicon" permission is declared in the manifest; null on Firefox
// and dev/website builds, which fall through to IndexedDB and the CoolTab API.
function getBrowserFaviconBase() {
    try {
        if (
            typeof chrome !== "undefined" &&
            chrome.runtime?.getManifest?.().permissions?.includes("favicon") &&
            typeof chrome.runtime?.getURL === "function"
        ) {
            return chrome.runtime.getURL("/_favicon/");
        }
    } catch {
        // Ignore unavailable runtime APIs
    }
    return null;
}

// A failed load means the endpoint is unavailable (wrong build, missing
// permission); a missing icon would still resolve to the browser's default.
function probeImage(src) {
    return new Promise((resolve) => {
        const image = new Image();
        image.onload = () => resolve(true);
        image.onerror = () => resolve(false);
        image.src = src;
    });
}

// Probe the browser's /_favicon/ endpoint once per session rather than on every URL.
let browserFaviconAvailable = null;

function isBrowserFaviconAvailable(sampleSrc) {
    if (browserFaviconAvailable === null) {
        browserFaviconAvailable = probeImage(sampleSrc);
    }
    return browserFaviconAvailable;
}

/**
 * Resolves a favicon for a page URL from a single place: the browser's own
 * favicon database when available, otherwise the shared IndexedDB cache and
 * finally the CoolTab API.
 *
 * @param {String} url full page URL
 * @returns {Promise<String|null>} src usable in an <img> (chrome-extension://
 *     or blob: URL), or null when nothing could be resolved
 */
export function getFavicon(url) {
    let hostname;
    try {
        hostname = new URL(url).hostname;
    } catch {
        return Promise.resolve(null);
    }
    if (!hostname) return Promise.resolve(null);

    if (faviconCache.has(hostname)) return faviconCache.get(hostname);

    const promise = resolveFavicon(url, hostname).catch(() => null);
    faviconCache.set(hostname, promise);
    return promise;
}

async function resolveFavicon(url, hostname) {
    // 1. Browser favicon database. Top sites are visited URLs, so their icons
    //    live in the local profile; nothing leaves the machine.
    const faviconBase = getBrowserFaviconBase();
    if (faviconBase) {
        const faviconUrl = new URL(faviconBase);
        faviconUrl.searchParams.set("pageUrl", url);
        faviconUrl.searchParams.set("size", "64");
        const src = faviconUrl.toString();
        if (await isBrowserFaviconAvailable(src)) {
            return src;
        }
    }

    // 2. Blob cached by a previous API fetch.
    let blob = await getItem(`favicon-${hostname}`);
    if (!blob) {
        // 3. CoolTab API, cached for future loads.
        const response = await fetch(`https://cool-tab-api.vercel.app/api/favicon?hostname=${hostname}`);
        if (!response.ok) return null;
        blob = await response.blob();
        await setItem(`favicon-${hostname}`, blob);
    }
    return blob instanceof Blob ? URL.createObjectURL(blob) : null;
}
