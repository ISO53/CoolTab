import { useSettingsStore } from "@/settings";
import { getPaletteColors } from "@/utils/colorPaletteData";

const API_URL = "https://cool-tab-api.vercel.app/api";
const CACHE_KEY = "daily-wallpaper-cache";

/** Local calendar date string (YYYY-MM-DD) — the rotation clock. */
function localDate() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Builds the display URL from the photo's raw base (ixid intact). Width is
 * bucketed to 320px steps so the URL is stable across sessions — the CDN
 * serves each variant with a one-year browser cache.
 */
function buildDisplayUrl(rawUrl) {
    const screenWidth = window.screen.width * (window.devicePixelRatio || 1);
    const width = Math.min(Math.max(Math.round(screenWidth / 320) * 320, 1280), 3840);
    return `${rawUrl}&w=${width}&q=80&fm=jpg&fit=max`;
}

function getCurrentCell(settingsStore) {
    const theme = settingsStore.colorPalette?.theme === "Light" ? "Light" : "Dark";
    // "Keep my palette" restricts the cell to the user's chosen family;
    // "Follow wallpaper" accepts any family in the user's theme.
    const family =
        settingsStore.wallpaperColors === "Keep my palette"
            ? settingsStore.colors?.name || null
            : null;
    return { theme, family, key: `${theme}:${family || "any"}` };
}

function applyWallpaper(settingsStore, wallpaper, theme) {
    if (settingsStore.wallpaperColors === "Follow wallpaper" && wallpaper.palette) {
        const palette = getPaletteColors(wallpaper.palette, theme);
        if (palette) {
            settingsStore.setColorPalette({ color: wallpaper.palette, theme });
            settingsStore.setColors(palette);
        }
    }
    if (settingsStore.dailyWallpaper?.id !== wallpaper.id) {
        settingsStore.setDailyWallpaper(wallpaper);
    }
}

/**
 * Runs one rotation if it is due. Safe to call on every tab open: it exits
 * early when today's wallpaper is already applied, and a Web Lock keeps
 * simultaneously restored tabs and rapid palette switches from racing.
 * @param {Object} [options]
 * @param {Boolean} [options.force] Rotate even if today is already applied
 *   (used right after enabling the feature, or after a palette/theme change).
 */
export async function rotateDailyWallpaper({ force = false } = {}) {
    const settingsStore = useSettingsStore();
    if (settingsStore.dailyWallpapers !== "Enabled") return;

    const today = localDate();
    if (!force && settingsStore.dailyWallpaper?.date === today) return;

    try {
        await navigator.locks.request("daily-wallpaper", () => rotate(settingsStore, today, force));
    } catch (e) {
        console.error("Daily wallpaper rotation failed:", e);
    }
}

async function rotate(settingsStore, today, force) {
    if (settingsStore.dailyWallpapers !== "Enabled") return;

    // Another tab may have already rotated while we waited on the lock.
    const stored = JSON.parse(localStorage.getItem("daily-wallpaper"));;
    if (!force && stored?.date === today) {
        const theme = settingsStore.colorPalette?.theme === "Light" ? "Light" : "Dark";
        applyWallpaper(settingsStore, stored, theme);
        return;
    }

    const cell = getCurrentCell(settingsStore);
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));;
    const cache = cached?.date === today && cached.picks ? cached : { date: today, picks: {} };

    // Keep one wallpaper per (theme, palette) cell for the entire day.
    if (cache.picks[cell.key]) {
        applyWallpaper(settingsStore, cache.picks[cell.key], cell.theme);
        return;
    }

    const params = new URLSearchParams({ theme: cell.theme });
    if (cell.family) params.set("palette", cell.family);

    const response = await fetch(`${API_URL}/wallpaper-pool?${params.toString()}`);
    if (!response.ok) return; // server hiccup: keep yesterday's wallpaper
    const data = await response.json();
    const candidates = Array.isArray(data.wallpapers) ? data.wallpapers : [];

    if (candidates.length === 0) {
        // Starved cell — the palette filter left nothing to show. Keep
        // yesterday's (which matches by construction) and tell the server
        // so pool sizing can be tuned from the request logs.
        reportFallback(cell.theme, cell.family, "empty");
        return;
    }

    // Exclude the currently applied photo so a new day is actually fresh.
    const currentId = force ? null : (stored?.id ?? settingsStore.dailyWallpaper?.id);
    const fresh = currentId ? candidates.filter((photo) => photo.id !== currentId) : candidates;
    if (fresh.length === 0) {
        reportFallback(cell.theme, cell.family, "excluded");
        return;
    }

    const photo = fresh[Math.floor(Math.random() * fresh.length)];
    const wallpaper = {
        id: photo.id,
        url: buildDisplayUrl(photo.url),
        color: photo.color,
        description: photo.description,
        palette: photo.palette,
        credit: photo.credit,
        download_location: photo.download_location,
        date: today,
    };

    cache.picks[cell.key] = wallpaper;
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));

    if (getCurrentCell(settingsStore).key === cell.key) {
        applyWallpaper(settingsStore, wallpaper, cell.theme);
    }

    // Mandatory Unsplash download tracking, routed through our proxy so the
    // access key stays server-side. Fire-and-forget.
    if (photo.download_location) {
        fetch(`${API_URL}/track-wallpaper-download`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({url: photo.download_location}),
        }).catch(() => {});
    }
}

/** Fire-and-forget analytics ping the admin dashboard aggregates per cell. */
function reportFallback(theme, family, reason) {
    const params = new URLSearchParams({
        theme,
        palette: family || "any",
        reason,
    });
    fetch(`${API_URL}/wallpaper-fallback?${params.toString()}`, {method: "POST"}).catch(() => {});
}
