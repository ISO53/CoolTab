<template>
    <div class="app">
        <Background />
        <Sidebar v-if="sidebarMounted" :open="sidebarOpen" @close="sidebarOpen = false" />
        <Toast
            :visible="activeToast.visible"
            :message="activeToast.message"
            :action-label="activeToast.actionLabel"
            :action-href="activeToast.actionHref"
            :dismissible="activeToast.dismissible"
            :duration="activeToast.duration"
            @action="dismissActiveToast"
            @dismiss="dismissActiveToast"
        />
        <Onboarding @start-tour="preloadSidebar" />
        <WallpaperCredit />
        <Buttons
            @toggle-sidebar="toggleSidebar"
            @toggle-edit="toggleEditArea"
        />
        <div style="width: calc(100vw - 100px); height: calc(100vh - 100px)">
            <Grid :cols="this.settingsStore.widgetAreaColumns" :editing="this.editing">
                <GridItem
                    v-for="(widget, index) in settingsStore.widgets"
                    :key="index"
                    :p_x="widget.x"
                    :p_y="widget.y"
                    :p_width="widget.width"
                    :p_height="widget.height"
                    :p_resize="widget.resize"
                    :class="{hidden: !widget.selected}"
                    @update-position="updateWidgetPosition(index, $event)"
                    @update-size="updateWidgetSize(index, $event)"
                >
                    <component v-if="widget.selected" :is="widget.name" />
                </GridItem>
            </Grid>
        </div>
    </div>
</template>

<script>
import Grid from "@/components/ui/Grid.vue";
import GridItem from "@/components/ui/GridItem.vue";
import Background from "@/components/ui/Background.vue";
import SearchBar from "@/components/widgets/SearchBar.vue";
import Calendar from "@/components/widgets/Calendar.vue";
import AnalogClock from "@/components/widgets/AnalogClock.vue";
import DigitalClock from "@/components/widgets/DigitalClock.vue";
import DailyWeatherForecast from "./components/widgets/DailyWeatherForecast.vue";
import Stock from "./components/widgets/Stock.vue";
import LargeStock from "./components/widgets/LargeStock.vue";
import QuickLinks from "./components/widgets/QuickLinks.vue";
import WeeklyWeatherForecast from "./components/widgets/WeeklyWeatherForecast.vue";
import Toast from "./components/ui/Toast.vue";
import Buttons from "./components/ui/Buttons.vue";
import TodoList from "./components/widgets/TodoList.vue";
import HourlyWeatherForecast from "./components/widgets/HourlyWeatherForecast.vue";
import MonthlyCalendar from "./components/widgets/MonthlyCalendar.vue";
import Location from "./components/widgets/Location.vue";
import Onboarding from "./components/ui/Onboarding.vue";
import WallpaperCredit from "./components/ui/WallpaperCredit.vue";
import { useSettingsStore } from "./settings";
import { rotateDailyWallpaper } from "./utils/dailyWallpaper";
import { defineAsyncComponent } from "vue";

// Sidebar and all 5 settings tabs are lazy loaded on first open so normal
// new tabs don't parse or mount ThemePreview, Settings, Styles, etc.
const Sidebar = defineAsyncComponent(() => import("@/components/ui/Sidebar.vue"));

export default {
    name: "App",
	setup() {
        const settingsStore = useSettingsStore();
        return {settingsStore};
    },
    beforeMount() {
        this.updateCSSVariables();
        this.settingsStore.loadWallpaper();
        this.settingsStore.checkVersionOnStart();
        this.settingsStore.checkFeedbackPromptOnStart();
    },
    mounted() {
        // Daily wallpaper rotation runs async after paint; on most days this
        // is a no-op (already rotated) and costs nothing.
        setTimeout(() => {
            rotateDailyWallpaper();
        }, 0);
    },
    components: {
        Grid,
        GridItem,
        Background,
        Sidebar,
        SearchBar,
        Calendar,
        AnalogClock,
        DigitalClock,
        DailyWeatherForecast,
        Stock,
        LargeStock,
        QuickLinks,
        WeeklyWeatherForecast,
        Toast,
        Buttons,
        TodoList,
        HourlyWeatherForecast,
        MonthlyCalendar,
		Location,
        Onboarding,
        WallpaperCredit,
    },
    data() {
        return {
            editing: false,
            sidebarOpen: false,
            sidebarMounted: false,
        };
    },
    computed: {
        activeToast() {
            if (this.settingsStore.showUpdatePopup) {
                return {
                    type: "update",
                    visible: true,
                    message: "CoolTab has been successfully updated!",
                    actionLabel: "See changes",
                    actionHref: "https://iso53.github.io/CoolTab/releases/",
                    dismissible: false,
                    duration: 3000,
                };
            }
            if (this.settingsStore.showFeedbackPopup) {
                const v = encodeURIComponent(this.settingsStore.currentVersion);
                return {
                    type: "feedback",
                    visible: true,
                    message: "Enjoying CoolTab? Help shape what's next.",
                    actionLabel: "Give feedback",
                    actionHref: `https://iso53.github.io/CoolTab/feedback/?v=${v}`,
                    dismissible: true,
                    duration: 0,
                };
            }
            return {
                type: null,
                visible: false,
                message: "",
                actionLabel: "",
                actionHref: "",
                dismissible: false,
                duration: 0,
            };
        },
    },
    methods: {
        dismissActiveToast() {
            if (this.activeToast.type === "update") {
                this.settingsStore.dismissUpdatePopup();
            } else if (this.activeToast.type === "feedback") {
                this.settingsStore.dismissFeedbackPopup();
            }
        },
        toggleEditArea() {
            this.editing = !this.editing;
        },
        toggleSidebar() {
            this.sidebarMounted = true;
            this.sidebarOpen = !this.sidebarOpen;
        },
        preloadSidebar() {
            this.sidebarMounted = true;
        },
        updateWidgetPosition(index, {x, y}) {
            const widgets = this.settingsStore.widgets;
            widgets[index].x = x;
            widgets[index].y = y;
            this.settingsStore.setWidgets(widgets);
        },
        updateWidgetSize(index, {width, height}) {
            const widgets = this.settingsStore.widgets;
            widgets[index].width = width;
            widgets[index].height = height;
            this.settingsStore.setWidgets(widgets);
        },
        updateCSSVariables() {
            // update css variables
            const r = document.querySelector(":root");
            const colors = this.settingsStore.colors;

            for (const key in colors) {
                if (Object.hasOwn(colors, key)) {
                    r.style.setProperty(`--${key.replaceAll("_", "-")}`, colors[key]);
                }
            }
        },
    },
};
</script>

<style scoped>
.app {
    width: 100vw;
    height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    overflow: hidden;
}

.hidden {
    display: none;
}
</style>
