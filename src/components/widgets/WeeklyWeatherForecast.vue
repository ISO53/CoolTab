<template>
    <Widget>
        <div class="weekly-weather-forecast">
            <div class="curr">
                <div class="curr-info">
                    <svg
                        v-if="weatherPaths(weather.curr?.img)"
                        class="weather-icon"
                        viewBox="0 0 16 16"
                        fill="currentColor"
                        aria-hidden="true"
                    >
                        <path v-for="(d, pIdx) in weatherPaths(weather.curr?.img)" :key="pIdx" :d="d" />
                    </svg>
                    <h1>{{ (isFahrenheit ? weather.curr?.temperature_f : weather.curr?.temperature_c) + "°" }}</h1>
                    <div class="high-low">
                        <h5>{{ "H " + (isFahrenheit ? weather.curr?.high_f : weather.curr?.high_c) + "°" }}</h5>
                        <h5>{{ "L " + (isFahrenheit ? weather.curr?.low_f : weather.curr?.low_c) + "°" }}</h5>
                    </div>
                </div>
                <div class="city-and-weather">
                    <h2>{{ weather.curr?.city || '' }}</h2>
                    <h2>{{ weather.curr?.weather || '' }}</h2>
                </div>
            </div>
            <div class="forecast">
                <div class="day" v-for="(item, index) in weather.week" :key="index">
                    <h1>{{ item.date ? days[new Date(item.date).getDay()] : '' }}</h1>
                    <svg
                        v-if="weatherPaths(item.img)"
                        class="weather-icon"
                        viewBox="0 0 16 16"
                        fill="currentColor"
                        aria-hidden="true"
                    >
                        <path v-for="(d, pIdx) in weatherPaths(item.img)" :key="pIdx" :d="d" />
                    </svg>
                    <h2>{{ (isFahrenheit ? item.high_f : item.high_c) + "°" }}</h2>
                    <h2>{{ (isFahrenheit ? item.low_f : item.low_c) + "°" }}</h2>
                </div>
            </div>
        </div>
    </Widget>
</template>

<script>
import {useSettingsStore} from "@/settings";
import {buildWeatherUrl} from "@/utils/api";
import {getWeatherIconPaths} from "@/utils/weatherIcons";
import Widget from "./Widget.vue";

export default {
    name: "WeeklyWeatherForecast",
    components: {
        Widget,
    },
    setup() {
        const settingsStore = useSettingsStore();
        return {settingsStore};
    },
    data() {
        return {
            weather: this.settingsStore.weeklyWeatherInfo,
            rotation: 0,
            days: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"],
            fetchSeq: 0,
        };
    },
    watch: {
        "settingsStore.weatherLocation"() {
            this.getWeeklyWeatherInfo(true);
        },
    },
    computed: {
        isFahrenheit() {
            return this.settingsStore.temperatureUnit === "Fahrenheit";
        },
    },
    mounted() {
        this.getWeeklyWeatherInfo();
    },
    methods: {
        weatherPaths(code) {
            return getWeatherIconPaths(code);
        },
        async getWeeklyWeatherInfo(force = false) {
            if (!force && this.settingsStore.weeklyWeatherInfo?.lastUpdated) {
                // compare this.settingsStore.weeklyWeatherInfo.lastUpdated with current time and check if 3 hours passed
                const now = new Date();
                const diff = now - this.settingsStore.weeklyWeatherInfo.lastUpdated;

                // Update the weather info with 3 hour intervals
                if (diff <= 10_800_000) return;
            }

            const seq = ++this.fetchSeq;
            try {
                const url = buildWeatherUrl("weekly-weather", this.settingsStore.weatherLocation);
                const response = await fetch(url);
                if (response.ok && seq === this.fetchSeq) {
                    const data = await response.json();
                    data.lastUpdated = new Date().toISOString();
                    this.weather = data;
                    this.settingsStore.setWeeklyWeatherInfo(data);
                }
            } catch (e) {
                console.error("Error fetching weekly weather:", e);
            }
        },
    },
};
</script>

<style scoped>
.weekly-weather-forecast {
    position: relative;
    width: 100%;
    height: 100%;
    aspect-ratio: 2 / 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    container-type: size;
}

.weekly-weather-forecast > div {
    width: 100%;
    height: 50%;
    padding: 10cqh;
}

.curr {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: start;
    container-type: size;
}

.curr-info {
    display: flex;
    flex-direction: row;
    justify-content: flex-start;
    align-items: flex-start;
    column-gap: 20cqh;
}

.weather-icon {
    user-select: none;
    flex-shrink: 0;
    aspect-ratio: 1 / 1;
    color: var(--color-secondary-text);
    display: block;
}

.curr-info > .weather-icon {
    width: 100cqh;
    height: 100cqh;
}

.curr-info > h1 {
    font-family: Satoshi-Regular;
    font-size: 80cqh;
    line-height: 80cqh;
    margin: 0;
}

.high-low {
    font-family: Satoshi-Light;
    font-size: 30cqh;
}

.city-and-weather {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: center;
    height: 100%;
}

.city-and-weather > h2 {
    font-family: Satoshi-Light;
    font-size: 25cqh;
    line-height: 25cqh;
    margin: 0;
}

.day {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    font-family: Satoshi-Light;
    height: 100%;
}

.day > h1 {
    font-size: 5cqh;
    line-height: 5cqh;
}

.day > h2 {
    font-size: 5cqh;
    line-height: 5cqh;
}

.day > .weather-icon {
    width: 10cqh;
    height: 10cqh;
}

.forecast {
    display: flex;
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    padding-top: 0 !important;
}
</style>
