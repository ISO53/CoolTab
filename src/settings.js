import {defineStore} from "pinia";
import pkg from "../package.json";
import {getItem, setItem, removeItem} from "./utils/db";
import {normalizeUrl, frecencyRank} from "./utils/omnibox";
import {notifyWallpaperDownload} from "./utils/dailyWallpaper";
import {getPaletteColors} from "./utils/colorPaletteData";

export const useSettingsStore = defineStore("settings", {
    state: () => ({
        wallpaper: getStoredWallpaper(),
        backgroundImageFileName: localStorage.getItem("background-image-file-name") || null,
        backgroundSize: localStorage.getItem("background-size") || "Cover",
        searchEngine: localStorage.getItem("search-engine") || "Google",
        openSearchResultIn: getBooleanSetting("open-search-result-in", true),
        searchSuggestions: getBooleanSetting("search-suggestions", true),
        searchHistory: getSearchHistory(),
        currentWeatherInfo: getCurrentWeatherInfo(),
        stock: getStock(),
        quickLinks: getQuickLinks(),
        widgets: getWidgets(),
        widgetAreaColumns: parseInt(localStorage.getItem("widget-area-columns")) || 29,
        weeklyWeatherInfo: getWeeklyWeatherInfo(),
        hourlyWeatherInfo: getHourlyWeatherInfo(),
        widgetBackground: localStorage.getItem("widget-background") || "Blur",
        colors: getColors(),
        colorPalette: getColorPalette(),
        theme: localStorage.getItem("theme") || getColorPalette().theme,
        currentVersion: pkg?.version ? pkg.version : "0.0.0",
        savedVersion: getSavedVersion(),
        releaseNotes: null,
        showUpdatePopup: false,
        showFeedbackPopup: false,
        userStyles: getUserStyles(),
        todoItems: getTodoItems(),
        todoMaxTasks: parseInt(localStorage.getItem("todo-max-tasks")) || 25,
        analogClockStyle: localStorage.getItem("analog-clock-style") || "Classic",
        largeStockRange: localStorage.getItem("large-stock-range") || "1D",
        dailyWallpapers: getBooleanSetting("daily-wallpapers", !localStorage.getItem("background-image-file-name")),
        wallpaperColors: localStorage.getItem("wallpaper-colors") || "Keep my palette",
		location: getLocation(),
		weatherLocation: getWeatherLocation(),
		onboarding: localStorage.getItem("onboarding") || "Enabled",
		timeFormat: localStorage.getItem("time-format") || getDefaultTimeFormat(),
		temperatureUnit: localStorage.getItem("temperature-unit") || "Celsius",
		rainUnit: localStorage.getItem("rain-unit") || "mm",
		windUnit: localStorage.getItem("wind-unit") || "kmh",
    }),
    actions: {
        async setBackgroundImage(image, saveToDb = true) {
            // Setting a background manually is a takeover: it turns the daily
            // rotation off (the daily wallpaper never flows through here —
            // it renders straight from its CDN URL per Unsplash guidelines).
            let blob = null;
            if (image instanceof Blob) {
                blob = await processImage(image);
            } else if (typeof image === "string" && image.trim() !== "") {
                try {
                    const response = await fetch(image);
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    blob = await processImage(await response.blob());
                } catch (e) {
                    // A wallpaper that can't be fetched or decoded leaves the current one in place
                    console.error("Failed to fetch remote background image:", e);
                    return;
                }
            }

            this.setDailyWallpapers(false);
            if (blob) {
                this.setWallpaper({kind: "upload", url: URL.createObjectURL(blob)});
                if (saveToDb) {
                    await setItem("background-image", blob);
                }
            } else {
                this.setWallpaper(null);
                if (saveToDb) {
                    await removeItem("background-image");
                }
            }
        },
        async loadWallpaper() {
            try {
                const stored = await getItem("background-image");
                // An uploaded image is only stored while it is the wallpaper. Older
                // versions kept it under a daily photo as the fallback for when the
                // rotation is turned off, so drop the one that is no longer showing
                if (this.dailyWallpapers && this.wallpaper) {
                    if (stored !== undefined) {
                        await removeItem("background-image");
                        this.setBackgroundImageFileName(null);
                    }
                    return;
                }
                if (stored instanceof Blob) {
                    this.setWallpaper({kind: "upload", url: URL.createObjectURL(stored)});
                } else if (typeof stored === "string" && stored.trim() !== "") {
                    this.setWallpaper({kind: "upload", url: stored});
                }
            } catch (e) {
                console.error("Failed to load background image:", e);
            }
        },
        setBackgroundSize(size) {
            this.backgroundSize = size;
            storeInLocalStorage("background-size", size);
        },
        setBackgroundImageFileName(fileName) {
            this.backgroundImageFileName = fileName;
            storeInLocalStorage("background-image-file-name", fileName);
        },
        setSearchEngine(engine) {
            this.searchEngine = engine;
            storeInLocalStorage("search-engine", engine);
        },
        setOpenSearchResultIn(value) {
            this.openSearchResultIn = value;
            storeInLocalStorage("open-search-result-in", value);
        },
        setSearchSuggestions(value) {
            this.searchSuggestions = value;
            storeInLocalStorage("search-suggestions", value);
        },
        setSearchHistory(items) {
            this.searchHistory = items;
            storeInLocalStorage("search-history", JSON.stringify(items));
        },
        clearSearchHistory() {
            this.setSearchHistory([]);
        },
        /**
         * Removes a single history entry, matched the same way
         * recordSearchPick dedupes: URL entries by normalized URL,
         * search entries by case-insensitive text.
         * @param {{type: String, text: String, url: String|null}} entry
         */
        removeSearchHistoryEntry(entry) {
            const list = this.searchHistory.filter((e) => {
                if (entry.type === "url") {
                    return !(e.type === "url" && normalizeUrl(e.url) === normalizeUrl(entry.url));
                }
                return !(e.type === "search" && e.text.toLowerCase() === entry.text.toLowerCase());
            });
            this.setSearchHistory(list);
        },
        /**
         * Boosts (or creates) a history entry after the user submitted or
         * picked it, so the suggestion list self-tunes per user. Short inputs
         * and recording while suggestions are disabled are skipped.
         * @param {{type: String, text: String, url: String|null}} entry
         */
        recordSearchPick(entry) {
            if (!this.searchSuggestions) return;

            const text = entry.text?.trim();
            if (!text || text.length < 3) return;

            const list = [...this.searchHistory];
            const now = Date.now();
            const index = list.findIndex((e) =>
                entry.type === "url"
                    ? e.type === "url" && normalizeUrl(e.url) === normalizeUrl(entry.url)
                    : e.type === "search" && e.text.toLowerCase() === text.toLowerCase()
            );

            if (index !== -1) {
                list[index].score = (list[index].score || 1) * 0.7 + 1;
                list[index].lastUsed = now;
                list[index].text = text;
                if (entry.url) list[index].url = entry.url;
            } else {
                list.push({type: entry.type, text: text, url: entry.url || null, score: 1, lastUsed: now});
            }

            // Evict lowest-ranked (decayed) entries past the cap
            const max_search_history = 200;
            if (list.length > max_search_history) {
                list.sort((a, b) => frecencyRank(a) - frecencyRank(b));
                list.splice(0, list.length - max_search_history);
            }

            this.setSearchHistory(list);
        },
        setCurrentWeatherInfo(weather) {
            if (weather?.lastUpdated && typeof weather.lastUpdated === "string") {
                weather.lastUpdated = new Date(weather.lastUpdated);
            }
            this.currentWeatherInfo = weather;
            storeInLocalStorage("weather-info", JSON.stringify(weather));
        },
        setStock(stockInfo) {
            if (stockInfo?.lastUpdated && typeof stockInfo.lastUpdated === "string") {
                stockInfo.lastUpdated = new Date(stockInfo.lastUpdated);
            }
            this.stock = stockInfo;
            storeInLocalStorage("stock", JSON.stringify(stockInfo));
        },
        setQuickLinks(links) {
            this.quickLinks = links;
            storeInLocalStorage("quick-links", JSON.stringify(links));
        },
        setWidgets(widgets) {
            this.widgets = widgets;
            storeInLocalStorage("widgets", JSON.stringify(widgets));
        },
        setWidgetAreaColumns(columns) {
            this.widgetAreaColumns = columns;
            storeInLocalStorage("widget-area-columns", columns);
        },
        setWeeklyWeatherInfo(weather) {
            if (weather?.lastUpdated && typeof weather.lastUpdated === "string") {
                weather.lastUpdated = new Date(weather.lastUpdated);
            }
            this.weeklyWeatherInfo = weather;
            storeInLocalStorage("weekly-weather-info", JSON.stringify(weather));
        },
        setHourlyWeatherInfo(weather) {
            if (weather?.lastUpdated && typeof weather.lastUpdated === "string") {
                weather.lastUpdated = new Date(weather.lastUpdated);
            }
            this.hourlyWeatherInfo = weather;
            storeInLocalStorage("hourly-weather-info", JSON.stringify(weather));
        },
        setWidgetBackground(background) {
            this.widgetBackground = background;
            storeInLocalStorage("widget-background", background);
        },
        setColors(colors) {
            this.colors = colors;

            // update css variables
            const r = document.querySelector(":root");
            for (const key in colors) {
                if (Object.hasOwn(colors, key)) {
                    r.style.setProperty(`--${key.replaceAll("_", "-")}`, colors[key]);
                }
            }

            storeInLocalStorage("colors", JSON.stringify(colors));
        },
        setColorPalette(palette) {
            this.colorPalette = palette;
            storeInLocalStorage("color-palette", JSON.stringify(palette));
        },
        setTheme(theme) {
            this.theme = theme;
            storeInLocalStorage("theme", theme);
        },
        dismissUpdatePopup() {
            this.setSavedVersion(this.currentVersion);
            this.showUpdatePopup = false;
        },
        dismissFeedbackPopup() {
            const state = getFeedbackPromptState();
            state.dismissed = true;
            storeInLocalStorage("feedback-prompt", JSON.stringify(state));
            this.showFeedbackPopup = false;
        },
        checkVersionOnStart() {
            // Compare savedVersion and currentVersion; if current > saved, show popup
            try {
                const cur = this.currentVersion || "0.0.0";
                const saved = this.savedVersion || "0.0.0";
                if (compareVersions(cur, saved) === 1) {
                    // updated
                    this.showUpdatePopup = true;
                }
            } catch {
                // ignore errors; don't block startup
            }
        },
        checkFeedbackPromptOnStart() {
            // Track distinct local calendar days of CoolTab use; prompt once after 20 active days
            try {
                const state = getFeedbackPromptState();
                if (state.dismissed) return;

                const today = getLocalDateKey();
                if (state.lastDay !== today) {
                    state.days += 1;
                    state.lastDay = today;
                    storeInLocalStorage("feedback-prompt", JSON.stringify(state));
                }

                if (state.days < 20 || this.showUpdatePopup || this.onboarding === "Enabled") {
                    return;
                }

                if (state.impressions >= 5) {
                    state.dismissed = true;
                    storeInLocalStorage("feedback-prompt", JSON.stringify(state));
                    return;
                }

                state.impressions += 1;
                storeInLocalStorage("feedback-prompt", JSON.stringify(state));
                this.showFeedbackPopup = true;
            } catch {
                // ignore errors; don't block startup
            }
        },
        async createStyle(name) {
            // Capture a preview screenshot of the current design using snapdom
            const {captureCurrentDesign} = await import("@/utils/stylePreview");
            const previewBlob = await captureCurrentDesign();

            const style = {
                id: Date.now().toString(),
                name: name,
                createdAt: new Date().toISOString(),
                settings: this.getStyleSnapshot(),
            };

            if (previewBlob) {
                style.hasPreview = true;
                await setItem(`style-preview-${style.id}`, previewBlob);
            }

            // An uploaded image gets its own copy for this style; an Unsplash photo
            // stays a URL in the snapshot. Awaited on purpose: a style must never be
            // saved without the image it depends on
            if (this.wallpaper?.url?.startsWith("blob:")) {
                const blob = await (await fetch(this.wallpaper.url)).blob();
                await setItem(`style-image-${style.id}`, blob);
            }

            // ensure userStyles array exists
            if (!Array.isArray(this.userStyles)) this.userStyles = [];
            this.userStyles.push(style);
            storeInLocalStorage("user-styles", JSON.stringify(this.userStyles));
            return style;
        },
        setStylePreview(styleId, blob = null) {
            const style = this.userStyles?.find((t) => t.id === styleId);
            if (!style) return;
            if (blob) {
                setItem(`style-preview-${styleId}`, blob);
            }
            if (!style.hasPreview) {
                style.hasPreview = true;
                storeInLocalStorage("user-styles", JSON.stringify(this.userStyles));
            }
        },
        async generateStylePreview(styleId) {
            const style = this.userStyles?.find((t) => t.id === styleId);
            if (!style || style.hasPreview) return;
            try {
                // A blob may already exist from a run that failed before the flag was persisted
                const existing = await getItem(`style-preview-${styleId}`);
                if (existing) {
                    this.setStylePreview(styleId);
                    return;
                }

                const {renderStylePreview} = await import("@/utils/stylePreview");
                const blob = await renderStylePreview(style);
                if (blob) {
                    this.setStylePreview(styleId, blob);
                }
            } catch (e) {
                console.error("Failed to generate style preview:", e);
            }
        },
        deleteStyle(styleId) {
            // Only allow deleting user styles
            const index = this.userStyles ? this.userStyles.findIndex((t) => t.id === styleId) : -1;
            if (index !== -1) {
                const styleIdToDelete = this.userStyles[index].id;
                this.userStyles.splice(index, 1);
                storeInLocalStorage("user-styles", JSON.stringify(this.userStyles));
                removeItem(`style-image-${styleIdToDelete}`);
                removeItem(`style-preview-${styleIdToDelete}`);
            }
        },
        async applyStyle(styleId) {
            const styleList = this.userStyles;
            const style = styleList ? styleList.find((t) => t.id === styleId) : null;
            if (style?.settings) {
                await this.applyStyleSettings(style.settings);

                // Load style-specific background if it exists
                const styleBlob = await getItem(`style-image-${styleId}`);
                if (styleBlob) {
                    await this.setBackgroundImage(styleBlob);
                }
            }
        },
        async importStyleById(styleId) {
            try {
                if (!Array.isArray(this.userStyles)) this.userStyles = [];
                const existing = this.userStyles.find(s => s._id === styleId);
                if (existing) {
                    return {success: true, style: existing};
                }

                const response = await fetch(`https://cool-tab-api.vercel.app/api/get-style?id=${styleId}`);
                if (response.ok) {
                    const style = await response.json();
                    if (style?.settings) {
                        const importedStyle = {
                            ...style,
                            id: Date.now().toString(),
                            createdAt: new Date().toISOString(),
                        };

                        this.userStyles.push(importedStyle);
                        storeInLocalStorage("user-styles", JSON.stringify(this.userStyles));
                        return {success: true, style: importedStyle};
                    }
                }
                return {success: false, error: "Style not found or invalid format"};
            } catch (e) {
                console.error("Error importing style:", e);
                return {success: false, error: e.message};
            }
        },
        async shareUserStyle(styleName, style = null) {
            try {
                // Without a style argument the current design is shared; with one,
                // the saved style's own snapshot and wallpaper are shared instead.
                const snapshot = style ? JSON.parse(JSON.stringify(style.settings)) : this.getStyleSnapshot();

                // An Unsplash photo must stay hotlinked (Unsplash API guidelines),
                // so a style that uses one is never shared
                if (snapshot.backgroundImageCredit) {
                    return {success: false, error: "Styles with a daily wallpaper can't be shared."};
                }

                let blob = null;
                let fileName = "background.jpg";
                if (style) {
                    fileName = style.settings.backgroundImageFileName || fileName;
                    // The style's wallpaper copy lives in IndexedDB; fall back to its remote URL
                    blob = await getItem(`style-image-${style.id}`);
                    if (!blob && typeof style.settings.backgroundImage === "string" && style.settings.backgroundImage.trim()) {
                        const response = await fetch(style.settings.backgroundImage);
                        if (!response.ok) return {success: false, error: "Couldn't load this style's wallpaper"};
                        blob = await response.blob();
                    }
                } else if (this.wallpaper?.kind === "upload") {
                    blob = await (await fetch(this.wallpaper.url)).blob();
                    fileName = this.backgroundImageFileName || fileName;
                }

                if (blob) {
                    // Upload to Vercel Blob (lazy-loaded only when sharing a style)
                    const {upload} = await import("@vercel/blob/client");
                    const newBlob = await upload(fileName, blob, {
                        access: "public",
                        handleUploadUrl: "https://cool-tab-api.vercel.app/api/upload-image",
                    });
                    snapshot.backgroundImage = newBlob.url;
                }

                const styleData = {
                    name: styleName,
                    settings: snapshot,
                };

                const response = await fetch("https://cool-tab-api.vercel.app/api/set-style", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(styleData),
                });

                if (response.ok) {
                    return {success: true};
                }

                // Check for rate limit error
                if (response.status === 429) {
                    return {success: false, error: "Rate limit exceeded", isRateLimit: true};
                }

                return {success: false, error: "Failed to share style"};
            } catch (e) {
                console.error("Error sharing style:", e);
                return {success: false, error: e.message};
            }
        },
        setTodoItems(items) {
            this.todoItems = items;
            storeInLocalStorage("todo-items", JSON.stringify(items));
        },
        setTodoMaxTasks(max) {
            this.todoMaxTasks = max;
            storeInLocalStorage("todo-max-tasks", max);
        },
        setAnalogClockStyle(style) {
            this.analogClockStyle = style;
            storeInLocalStorage("analog-clock-style", style);
        },
        setLargeStockRange(range) {
            this.largeStockRange = range;
            storeInLocalStorage("large-stock-range", range);
        },
        setDailyWallpapers(value) {
            this.dailyWallpapers = value;
            storeInLocalStorage("daily-wallpapers", value);
        },
        setWallpaperColors(choice) {
            this.wallpaperColors = choice;
            storeInLocalStorage("wallpaper-colors", choice);
        },
        setDailyWallpaper(photo) {
            // Only the wallpaper on screen is kept, so the image an Unsplash photo replaces is gone for good
            if (photo && this.wallpaper?.kind === "upload") {
                removeItem("background-image");
                this.setBackgroundImageFileName(null);
            }
            this.setWallpaper(photo ? {kind: "daily", ...photo} : null);
        },
        /**
         * The wallpaper on screen: everything that asks which wallpaper is showing
         * reads this one field. `{kind: "upload", url}` is the user's own image
         * (kept in IndexedDB), `{kind: "daily", ...}` is an Unsplash photo (kept in
         * localStorage; it rotates while daily wallpapers are on, and stays put as
         * a fixed wallpaper otherwise).
         * @param {Object|null} wallpaper
         */
        setWallpaper(wallpaper) {
            if (this.wallpaper?.kind === "upload") {
                URL.revokeObjectURL(this.wallpaper.url);
            }
            this.wallpaper = wallpaper;
            storeInLocalStorage("daily-wallpaper", wallpaper?.kind === "daily" ? JSON.stringify(wallpaper) : null);
        },
        setLocation(location) {
            if (location?.lastUpdated && typeof location.lastUpdated === "string") {
                location.lastUpdated = new Date(location.lastUpdated);
            }
            this.location = location;
            storeInLocalStorage("location", JSON.stringify(location));
		},
		setWeatherLocation(loc) {
			const normalized =
				loc && Number.isFinite(Number(loc.lat)) && Number.isFinite(Number(loc.lon)) && loc.name
					? {
						id: loc.id ?? null,
						name: String(loc.name).trim(),
						region: loc.region ? String(loc.region).trim() : "",
						country: loc.country ? String(loc.country).trim() : "",
						lat: Number(loc.lat),
						lon: Number(loc.lon),
					}
					: null;

			const prev = this.weatherLocation;
			const unchanged =
				prev === normalized ||
				(prev !== null &&
					normalized !== null &&
					prev.lat === normalized.lat &&
					prev.lon === normalized.lon &&
					prev.name === normalized.name);
			if (unchanged) return;

			this.weatherLocation = normalized;
			storeInLocalStorage("weather-location", normalized ? JSON.stringify(normalized) : null);

			// Clear cached weather timestamps so mounted and unmounted widgets
			// immediately refresh for the newly selected location.
			if (this.currentWeatherInfo) {
				this.setCurrentWeatherInfo({...this.currentWeatherInfo, lastUpdated: null});
			}
			if (this.hourlyWeatherInfo) {
				this.setHourlyWeatherInfo({...this.hourlyWeatherInfo, lastUpdated: null});
			}
			if (this.weeklyWeatherInfo) {
				this.setWeeklyWeatherInfo({...this.weeklyWeatherInfo, lastUpdated: null});
			}
		},
		setSavedVersion(version) {
		    this.savedVersion = version;
		    storeInLocalStorage("saved-version", version);
		},
		getStyleSnapshot() {
		    const wallpaper = this.wallpaper;
		    return {
		        // An uploaded image is kept as its own copy in IndexedDB (see createStyle);
		        // an Unsplash photo stays a hotlinked URL that carries its credit
		        backgroundImage: wallpaper?.kind === "daily" ? wallpaper.url : null,
		        backgroundImageCredit: wallpaper?.kind === "daily" ? {...wallpaper.credit, download_location: wallpaper.download_location} : null,
		        backgroundImageFileName: wallpaper?.kind === "upload" ? this.backgroundImageFileName : null,
		        backgroundSize: this.backgroundSize,
		        widgetBackground: this.widgetBackground,
		        colors: JSON.parse(JSON.stringify(this.colors)),
		        colorPalette: JSON.parse(JSON.stringify(this.colorPalette)),
		        widgets: JSON.parse(JSON.stringify(this.widgets)),
		        widgetAreaColumns: this.widgetAreaColumns,
		        analogClockStyle: this.analogClockStyle,
		        quickLinksOrientation: this.quickLinks.orientation,
		    };
		},
		async applyStyleSettings(settings) {
			// Applying a style is a manual design takeover, same as uploading
			// an image: the daily rotation hands control back to the user.
			this.setDailyWallpapers(false);
			if (settings.backgroundImageCredit && typeof settings.backgroundImage === "string") {
		        // An Unsplash photo stays hotlinked (Unsplash API guidelines): it is applied
		        // as a fixed photo with its credit, not downloaded like an uploaded image
		        this.setDailyWallpaper({
		            url: settings.backgroundImage,
		            credit: settings.backgroundImageCredit,
		            download_location: settings.backgroundImageCredit.download_location,
		        });
		        notifyWallpaperDownload(settings.backgroundImageCredit.download_location);
		    } else if (settings.backgroundImage !== undefined) {
		        await this.setBackgroundImage(settings.backgroundImage);
		    }
		    if (settings.backgroundImageFileName !== undefined)
		        this.setBackgroundImageFileName(settings.backgroundImageFileName);
		    if (settings.backgroundSize !== undefined) this.setBackgroundSize(settings.backgroundSize);
		    // We no longer override searchEngine, openSearchResultIn, stock, todoMaxTasks,
		    // todoItems, hourlyWeatherInfo, weeklyWeatherInfo and currentWeatherInfo from styles
		    if (settings.widgetBackground !== undefined) this.setWidgetBackground(settings.widgetBackground);
		    if (settings.colors !== undefined) this.setColors(settings.colors);
		    if (settings.colorPalette !== undefined) this.setColorPalette(settings.colorPalette);
		    if (settings.widgets !== undefined) this.setWidgets(settings.widgets);
		    if (settings.widgetAreaColumns !== undefined) this.setWidgetAreaColumns(settings.widgetAreaColumns);
		    if (settings.analogClockStyle !== undefined) this.setAnalogClockStyle(settings.analogClockStyle);
		    if (settings.quickLinksOrientation !== undefined) this.setQuickLinks({...this.quickLinks, orientation: settings.quickLinksOrientation});
		},
		setOnboarding(onboarding) {
			this.onboarding = onboarding;
			storeInLocalStorage("onboarding", onboarding);
		},
		setTimeFormat(format) {
			this.timeFormat = format;
			storeInLocalStorage("time-format", format);
		},
		setTemperatureUnit(unit) {
			this.temperatureUnit = unit;
			storeInLocalStorage("temperature-unit", unit);
		},
		setRainUnit(unit) {
			this.rainUnit = unit;
			storeInLocalStorage("rain-unit", unit);
		},
		setWindUnit(unit) {
			this.windUnit = unit;
			storeInLocalStorage("wind-unit", unit);
		},
    },
});

/**
 * Returns the default time format based on the user's locale
 * @returns {String} "12h" or "24h"
 */
function getDefaultTimeFormat() {
	const options = new Intl.DateTimeFormat(navigator.language, {
		hour: "numeric",
	}).resolvedOptions();

	// hourCycle: 'h11' or 'h12' → 12-hour; 'h23' or 'h24' → 24-hour
	return options.hourCycle === "h11" || options.hourCycle === "h12" ? "12h" : "24h";
};

/**
 * Removes the item if the value is null, sets it otherwise
 * @param {String} key key for local storage
 * @param {String} value value for local storage
 */
function storeInLocalStorage(key, value) {
    if (value === null) {
        localStorage.removeItem(key);
    } else {
        localStorage.setItem(key, value);
    }
}

/**
 * Reads a boolean setting, accepting both the stored booleans ("true"/"false")
 * and the legacy string values ("Enabled"/"Disabled") written by older versions
 * @param {String} key key for local storage
 * @param {Boolean} def default when the key is unset
 * @returns {Boolean}
 */
function getBooleanSetting(key, def) {
    const value = localStorage.getItem(key);
    if (value === null) return def;
    return value === "true" || value === "Enabled";
}

/**
 * Return the saved version stored in localStorage, or default "0.0.0"
 * @returns {String}
 */
function getSavedVersion() {
    const v = localStorage.getItem("saved-version");
    return v || "0.0.0";
}

/**
 * Compare semantic versions a and b.
 * Returns 1 if a > b, 0 if equal, -1 if a < b.
 */
function compareVersions(a, b) {
    const pa = (a || "0.0.0").split(".").map((n) => parseInt(n, 10) || 0);
    const pb = (b || "0.0.0").split(".").map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const na = pa[i] || 0;
        const nb = pb[i] || 0;
        if (na > nb) return 1;
        if (na < nb) return -1;
    }
    return 0;
}

/**
 * @returns {{sunrise_epoch: Number|String, sunset_epoch: Number|String, temperature: String, country: String, city: String, lastUpdated: Date}}
 */
function getDefaultCurrentWeatherInfo() {
    return {
        sunrise_epoch: "",
        sunset_epoch: "",
        temperature: "",
        country: "",
        city: "",
        lastUpdated: null,
    };
}

/**
 * @returns {{sunrise_epoch: Number|String, sunset_epoch: Number|String, temperature: String, country: String, city: String, lastUpdated: Date}}
 */
function getCurrentWeatherInfo() {
    const info = localStorage.getItem("weather-info");
    const def = getDefaultCurrentWeatherInfo();

    let parsed = null;
    if (info) {
        try {
            parsed = JSON.parse(info);
        } catch {
            return def;
        }
        parsed.lastUpdated = new Date(parsed.lastUpdated);
        return parsed;
    }

    return def;
}

/**
 * @returns {{cache_time: String, lastUpdated: Date, stocks: Array<{ticker: String, open: String, close: String, diff: Number}>, tickers: Array<String>}}
 */
function getStock() {
    const stocksData = localStorage.getItem("stock");
    const def = {
        cache_time: "",
        lastUpdated: new Date(null),
        stocks: [
            {
                ticker: "",
                open: "",
                close: "",
                diff: 0,
            },
            {
                ticker: "",
                open: "",
                close: "",
                diff: 0,
            },
            {
                ticker: "",
                open: "",
                close: "",
                diff: 0,
            },
        ],
        tickers: ["AAPL", "MSFT", "GOOG"],
    };

    let parsed = null;
    if (stocksData) {
        try {
            parsed = JSON.parse(stocksData);
        } catch {
            return def;
        }
        parsed.lastUpdated = new Date(parsed.lastUpdated);
        return parsed;
    }

    return def;
}

function getDefaultQuickLinksOrientation() {
    const widgets = localStorage.getItem("widgets");
    if (widgets) {
        try {
            const ql = JSON.parse(widgets)?.find((w) => w?.name === "QuickLinks");
            if (ql?.resize === "horizontal") return "Horizontal";
            if (ql?.resize === "vertical") return "Vertical";
            if (Number.isFinite(ql?.width) && Number.isFinite(ql?.height)) {
                return ql.height > ql.width ? "Vertical" : "Horizontal";
            }
        } catch {
            // Fall through to new default
        }
    }
    return "Vertical";
}

/**
 * @returns {{orientation: String, grayscale: Boolean}}
 */
function getQuickLinks() {
    const quickLinks = localStorage.getItem("quick-links");
    const def = {
        orientation: getDefaultQuickLinksOrientation(),
        grayscale: true,
    };

    if (quickLinks) {
        try {
            const parsed = JSON.parse(quickLinks);
            delete parsed.images; // Cleanup legacy data
            delete parsed.links; // Links were replaced by topSites
            delete parsed.open_link_in; // Merged into "open-search-result-in"
            return {...def, ...parsed}; // Defaults fill fields added later
        } catch {
            return def;
        }
    }

    return def;
}

/**
 * @returns {{widgets: Array<{name: String, x: Number, y: Number, width: Number, height: Number, resize: String}>}}
 */
function getWidgets() {
    const widgets = localStorage.getItem("widgets");
    const def = [
		{
			name: "SearchBar",
			x: 14,
			y: 6,
			width: 10,
			height: 1,
			resize: "horizontal",
			selected: true,
		},
		{
			name: "QuickLinks",
			x: 5,
			y: 0,
			width: 1,
			height: 12,
			resize: "vertical",
			selected: true,
		},
		{
			name: "Calendar",
			x: 29,
			y: 9,
			width: 4,
			height: 4,
			resize: "square",
			selected: false,
		},
		{
			name: "MonthlyCalendar",
			x: 29,
			y: 10,
			width: 4,
			height: 4,
			resize: "square",
			selected: false,
		},
		{
			name: "AnalogClock",
			x: 7,
			y: 0,
			width: 7,
			height: 7,
			resize: "square",
			selected: true,
		},
		{
			name: "DailyWeatherForecast",
			x: 10,
			y: 4,
			width: 4,
			height: 4,
			resize: "square",
			selected: false,
		},
		{
			name: "DigitalClock",
			x: 29,
			y: 0,
			width: 4,
			height: 4,
			resize: "square",
			selected: false,
		},
		{
			name: "Stock",
			x: 26,
			y: 4,
			width: 3,
			height: 3,
			resize: "square",
			selected: false,
		},
		{
			name: "WeeklyWeatherForecast",
			x: 7,
			y: 8,
			width: 8,
			height: 4,
			resize: "2/1",
			selected: true,
		},
		{
			name: "HourlyWeatherForecast",
			x: 16,
			y: 8,
			width: 8,
			height: 4,
			resize: "2/1",
			selected: true,
		},
		{
			name: "TodoList",
			x: 7,
			y: 2,
			width: 3,
			height: 6,
			resize: "1/2",
			selected: false,
		},
		{
			name: "LargeStock",
			x: 15,
			y: 0,
			width: 9,
			height: 5,
			resize: "2/1",
			selected: true,
		},
		{
			name: "Location",
			x: 0,
			y: 1,
			width: 7,
			height: 7,
			resize: "square",
			selected: false,
		},
	];

    if (widgets) {
        try {
            const widgetsJSON = JSON.parse(widgets);

            // Convert widgetsJSON into a Map for quick lookup by name
            const widgetMap = new Map(widgetsJSON.map((widget) => [widget.name, widget]));

            // Ensure all default widgets exist in widgetsJSON
            def.forEach((defaultWidget) => {
                if (!widgetMap.has(defaultWidget.name)) {
                    widgetsJSON.push({...defaultWidget, selected: false});
                }
            });

            return widgetsJSON;
        } catch {
            return def;
        }
    }

    return def;
}

/**
 * Returns the default weather data structure.
 *
 * @returns {{
 *   curr: {img: String, temperature: Number, high: Number, low: Number, city: String, weather: String},
 *   week: Array<{date: String, img: String, high_c: Number, low_c: Number, high_f: Number, low_f: Number}>,
 *   lastUpdated: Date
 * }} An object containing current weather information and a weekly forecast.
 **/
function getWeeklyWeatherInfo() {
    const info = localStorage.getItem("weekly-weather-info");
    const def = {
        curr: {
            img: "",
            temperature: 20,
            high: 25,
            low: 15,
            city: "City",
            weather: "Weather",
        },
        week: [
            {date: "", img: "", high_c: 25, low_c: 15, high_f: 77, low_f: 59},
            {date: "", img: "", high_c: 25, low_c: 15, high_f: 77, low_f: 59},
            {date: "", img: "", high_c: 25, low_c: 15, high_f: 77, low_f: 59},
            {date: "", img: "", high_c: 25, low_c: 15, high_f: 77, low_f: 59},
            {date: "", img: "", high_c: 25, low_c: 15, high_f: 77, low_f: 59},
            {date: "", img: "", high_c: 25, low_c: 15, high_f: 77, low_f: 59},
            {date: "", img: "", high_c: 25, low_c: 15, high_f: 77, low_f: 59},
        ],
    };

    let parsed = null;
    if (info) {
        try {
            parsed = JSON.parse(info);
        } catch {
            return def;
        }
        parsed.lastUpdated = new Date(parsed.lastUpdated);
        return parsed;
    }

    return def;
}

/**
 * Returns the default hourly weather data structure.
 *
 * @returns {{
 *   city: String,
 *   hours: Array<{time_epoch: Number, temp_c: Number, temp_f: Number, rain_mm: Number, rain_inch: Number, wind_kmh: Number, wind_mph: Number}>,
 *   air_quality: {aqi: Number, label: String},
 *   lastUpdated: Date
 * }}
 **/
function getHourlyWeatherInfo() {
    const info = localStorage.getItem("hourly-weather-info");
    const def = {
        city: "City",
        hours: [
            { time_epoch: 1784640256000, temp_c: 20, temp_f: 68, rain_mm: 0, rain_inch: 0, wind_kph: 10, wind_mph: 6 },
            { time_epoch: 1784636656000, temp_c: 20, temp_f: 68, rain_mm: 0, rain_inch: 0, wind_kph: 10, wind_mph: 6 },
            { time_epoch: 1784633056000, temp_c: 20, temp_f: 68, rain_mm: 0, rain_inch: 0, wind_kph: 10, wind_mph: 6 },
            { time_epoch: 1784629456000, temp_c: 20, temp_f: 68, rain_mm: 0, rain_inch: 0, wind_kph: 10, wind_mph: 6 },
            { time_epoch: 1784625856000, temp_c: 20, temp_f: 68, rain_mm: 0, rain_inch: 0, wind_kph: 10, wind_mph: 6 },
            { time_epoch: 1784622256000, temp_c: 20, temp_f: 68, rain_mm: 0, rain_inch: 0, wind_kph: 10, wind_mph: 6 },
            { time_epoch: 1784618656000, temp_c: 20, temp_f: 68, rain_mm: 0, rain_inch: 0, wind_kph: 10, wind_mph: 6 },
            { time_epoch: 1784615056000, temp_c: 20, temp_f: 68, rain_mm: 0, rain_inch: 0, wind_kph: 10, wind_mph: 6 },
        ],
        air_quality: { aqi: 0, label: "Good" },
    };

    let parsed = null;
    if (info) {
        try {
            parsed = JSON.parse(info);
        } catch {
            return def;
        }
        parsed.lastUpdated = new Date(parsed.lastUpdated);
        return parsed;
    }

    return def;
}

/**
 * Returns the current color scheme.
 *
 * @returns {{
 *   color_primary_text: String,
 *   color_secondary_text: String,
 *   color_tertiary_text: String,
 *   color_primary_background: String,
 *   color_secondary_background: String,
 *   color_tertiary_background: String,
 *   color_border_line: String,
 *}} An object containing current color scheme.
 **/
function getColors() {
    const colors = localStorage.getItem("colors");
    const def = {...getPaletteColors("Gray", "Dark")};

    let parsed = null;
    if (colors) {
        try {
            parsed = JSON.parse(colors);
        } catch {
            return def;
        }
        return parsed;
    }

    return def;
}

/**
 * Returns the color palette.
 *
 * @returns {{theme: String, color: String}} An object containing color palette.
 **/
function getColorPalette() {
    const palette = localStorage.getItem("color-palette");
    const def = {
        color: "Gray",
        theme: "Dark",
    };

    let parsed = null;
    if (palette) {
        try {
            parsed = JSON.parse(palette);
        } catch {
            return def;
        }
        return parsed;
    }

    return def;
}

/**
 * Return user styles from localStorage
 * @returns {Array}
 */
function getUserStyles() {
    const styles = localStorage.getItem("user-styles");
    let parsed = [];
    if (styles) {
        try {
            parsed = JSON.parse(styles);
        } catch {
            return [];
        }
    }
    if (!Array.isArray(parsed)) return [];

    // MIGRATION - backfill quickLinksOrientation onto snapshots saved before the
    // field existed: resize mirrors the orientation, dimensions are the fallback.
    let changed = false;
    for (const style of parsed) {
        if (!style?.settings || style.settings.quickLinksOrientation) continue;
        const widget = style.settings.widgets?.find((w) => w?.name === "QuickLinks");
        if (!widget) continue;
        if (widget.resize === "vertical" || widget.resize === "horizontal") {
            style.settings.quickLinksOrientation = widget.resize === "vertical" ? "Vertical" : "Horizontal";
        } else if (Number.isFinite(widget.width) && Number.isFinite(widget.height)) {
            style.settings.quickLinksOrientation = widget.height > widget.width ? "Vertical" : "Horizontal";
        }
        if (style.settings.quickLinksOrientation) changed = true;
    }
    if (changed) storeInLocalStorage("user-styles", JSON.stringify(parsed));
    return parsed;
}

/**
 * Return todo items from localStorage
 * @returns {Array}
 */
function getTodoItems() {
    const items = localStorage.getItem("todo-items");
    if (items) {
        try {
            return JSON.parse(items);
        } catch {
            return [];
        }
    }
    return [];
}

/**
 * Return search history entries from localStorage
 * @returns {Array<{type: String, text: String, url: String|null, score: Number, lastUsed: Number}>}
 */
function getSearchHistory() {
    const items = localStorage.getItem("search-history");
    if (items) {
        try {
            return JSON.parse(items);
        } catch {
            return [];
        }
    }
    return [];
}

/**
 * @returns {{ip: String, city: String, lat: Number, lon: Number, lastUpdated: Date}}
 */
function getLocation() {
    const info = localStorage.getItem("location");
    const def = {
        ip: "",
        city: "",
        lat: 20,
        lon: 20,
        lastUpdated: null,
    };

    let parsed = null;
    if (info) {
        try {
            parsed = JSON.parse(info);
        } catch {
            return def;
        }
        parsed.lastUpdated = new Date(parsed.lastUpdated);
        return parsed;
    }

    return def;
}

/**
 * Returns the user's manual weather location override, or null for Automatic (IP).
 * @returns {{id: Number|null, name: String, region: String, country: String, lat: Number, lon: Number}|null}
 */
function getWeatherLocation() {
    const raw = localStorage.getItem("weather-location");
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw);
        if (
            parsed &&
            typeof parsed.name === "string" &&
            parsed.name.trim() &&
            Number.isFinite(Number(parsed.lat)) &&
            Number.isFinite(Number(parsed.lon))
        ) {
            return {
                id: parsed.id ?? null,
                name: parsed.name.trim(),
                region: typeof parsed.region === "string" ? parsed.region.trim() : "",
                country: typeof parsed.country === "string" ? parsed.country.trim() : "",
                lat: Number(parsed.lat),
                lon: Number(parsed.lon),
            };
        }
    } catch {
        return null;
    }
    return null;
}

/**
 * Return the stored Unsplash wallpaper (or null) from localStorage.
 * @returns {{kind: String, id: String, url: String, date: String, credit: Object}|null}
 */
function getStoredWallpaper() {
    const photo = localStorage.getItem("daily-wallpaper");
    if (photo) {
        try {
            return {kind: "daily", ...JSON.parse(photo)};
        } catch {
            return null;
        }
    }
    return null;
}

function getLocalDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function getFeedbackPromptState() {
    const raw = localStorage.getItem("feedback-prompt");
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
                return {
                    days: Number.isFinite(parsed.days) ? parsed.days : 0,
                    lastDay: typeof parsed.lastDay === "string" ? parsed.lastDay : null,
                    impressions: Number.isFinite(parsed.impressions) ? parsed.impressions : 0,
                    dismissed: Boolean(parsed.dismissed),
                };
            }
        } catch {
            // fall through to default
        }
    }
    return {days: 0, lastDay: null, impressions: 0, dismissed: false};
}

/**
 * Scales an image down to fit the screen resolution if it is larger; otherwise, keeps the original.
 * @param {File} file - The image file to process.
 * @returns {Promise<Blob|File>} Resolves to a compressed JPEG Blob if resized, or the original File.
 */
function processImage(file) {
    return new Promise((resolve, reject) => {
        // Never re-encode GIFs: the canvas resize flattens animation to a static frame
        if (file.type === "image/gif") {
            resolve(file);
            return;
        }
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(img.src);

            const screenWidth = window.screen.width * window.devicePixelRatio;
            const screenHeight = window.screen.height * window.devicePixelRatio;

            let width = img.width;
            let height = img.height;

            // Only scale down if image is larger than screen resolution
            if (width > screenWidth || height > screenHeight) {
                const ratio = Math.min(screenWidth / width, screenHeight / height);
                width = Math.floor(width * ratio);
                height = Math.floor(height * ratio);

                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, width, height);

                // Use high quality since we are in IndexedDB now
                canvas.toBlob(
                    (blob) => {
                        resolve(blob || file);
                    },
                    "image/jpeg",
                    0.95,
                );
            } else {
                // Image is smaller than screen, keep original
                resolve(file);
            }
        };
        img.onerror = () => {
            URL.revokeObjectURL(img.src);
            reject(new Error("Image could not be decoded"));
        };
        img.src = URL.createObjectURL(file);
    });
}
