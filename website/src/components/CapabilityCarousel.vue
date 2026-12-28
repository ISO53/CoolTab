<template>
    <section
        ref="sectionRef"
        class="capabilities-section"
        aria-labelledby="capabilities-heading"
    >
        <div class="container capabilities-inner">
            <div class="capabilities-header">
                <h2 id="capabilities-heading" class="capabilities-title">
                    Built for effortless customization.
                </h2>
                <p class="capabilities-subtitle">
                    CoolTab is packed with features and customization options, letting you tailor every detail of your new tab.
                </p>
            </div>

            <div class="capabilities-grid">
                <div ref="accordionRef" class="accordion always-open">
                    <details
                        v-for="(feature, index) in features"
                        :key="feature.slug"
                        :ref="(el) => setDetailsRef(el, index)"
                        class="accordion-item"
                        name="cooltab-capabilities"
                        :open="activeIndex === index"
                        @toggle="(event) => onToggle(index, event)"
                    >
                        <summary
                            class="accordion-summary"
                            :aria-disabled="activeIndex === index ? 'true' : undefined"
                            @click="(event) => onSummaryClick(index, event)"
                        >
                            <span class="item-title">{{ feature.title }}</span>
                        </summary>
                        <div class="accordion-body">
                            <p class="item-description">{{ feature.description }}</p>
                        </div>
                    </details>
                </div>

                <div class="stage-column">
                    <div class="stage-frame">
                        <div
                            class="stage-viewport"
                            :style="{ aspectRatio: activeFeature.aspectRatio }"
                        >
                            <video
                                ref="videoRef"
                                :key="activeFeature.slug"
                                :src="activeFeature.video"
                                class="stage-video"
                                autoplay
                                loop
                                muted
                                playsinline
                                preload="metadata"
                                :aria-label="activeFeature.videoAlt"
                                @play="startProgressLoop"
                                @pause="stopProgressLoop"
                                @loadeddata="onVideoLoaded"
                            ></video>
                        </div>

                        <div class="stage-progress" aria-hidden="true">
                            <div
                                ref="progressFillRef"
                                class="stage-progress-fill"
                            ></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';

import browseStyles from '../assets/videos/Browse-Styles.mp4';
import dailyWallpapers from '../assets/videos/Daily-Wallpapers.mp4';
import changeColors from '../assets/videos/Change-Colors.mp4';
import chooseWidgets from '../assets/videos/Choose-Widgets.mp4';
import rePosition from '../assets/videos/Re-Position.mp4';
import resizeWidgets from '../assets/videos/Resize-Widgets.mp4';

const features = [
    {
        title: 'Community Styles',
        description:
            'Explore community-made setups from ultra-minimal to layered glass, and apply a complete look in one click.',
        video: browseStyles,
        videoAlt: 'Scrolling through community-made styles inside the CoolTab sidebar',
        aspectRatio: '1280 / 800',
        slug: 'styles',
    },
    {
        title: 'Daily Wallpapers',
        description:
            'Start every day with a fresh curated wallpaper. Turn on Follow wallpaper to match widget colors automatically, or keep your own palette.',
        video: dailyWallpapers,
        videoAlt: 'Daily wallpapers smoothly cycling with color-matched glass widgets across the dashboard',
        aspectRatio: '1600 / 730',
        slug: 'daily-wallpapers',
    },
    {
        title: 'Colors & Theme',
        description:
            'Switch between dark and light themes and hover across curated color families with live preview to dial in your exact contrast.',
        video: changeColors,
        videoAlt: 'Hovering color palettes and switching between dark and light themes in CoolTab',
        aspectRatio: '1280 / 800',
        slug: 'colors',
    },
    {
        title: 'Modular Widgets',
        description:
            'Toggle clocks, weather forecasts, stock charts, calendars, to-do lists, and quick links on or off whenever your workflow changes.',
        video: chooseWidgets,
        videoAlt: 'Toggling individual widgets on and off in the CoolTab Widgets tab',
        aspectRatio: '1280 / 800',
        slug: 'widgets',
    },
    {
        title: 'Grid Repositioning',
        description:
            'Enter edit mode and drag any widget across the snap grid to rearrange your dashboard with clean, symmetrical spacing.',
        video: rePosition,
        videoAlt: 'Enabling edit mode and swapping the positions of two weather widgets on the snap grid',
        aspectRatio: '1600 / 730',
        slug: 'layout',
    },
    {
        title: 'Fluid Resizing',
        description:
            'Pull the corner of any widget to resize it freely. Clocks, typography, and charts scale smoothly to fit the space you give them.',
        video: resizeWidgets,
        videoAlt: 'Enabling edit mode and resizing the analog clock widget smoothly from compact to full size',
        aspectRatio: '1600 / 730',
        slug: 'resize',
    },
];

const activeIndex = ref(0);
const sectionRef = ref(null);
const accordionRef = ref(null);
const videoRef = ref(null);
const progressFillRef = ref(null);
const detailsRefs = [];
const isInView = ref(true);

let observer = null;
let rafId = null;
const supportsExclusiveDetails =
    typeof HTMLDetailsElement !== 'undefined' &&
    Object.hasOwn(HTMLDetailsElement.prototype, 'name');

const activeFeature = computed(() => features[activeIndex.value]);

function setDetailsRef(el, index) {
    if (el) detailsRefs[index] = el;
}

function setProgressScale(ratio) {
    if (progressFillRef.value) {
        progressFillRef.value.style.transform = `scaleX(${ratio})`;
    }
}

function stopProgressLoop() {
    if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
    }
}

function tickProgress() {
    const video = videoRef.value;
    if (!video || video.paused || !isInView.value) {
        rafId = null;
        return;
    }
    if (video.duration && !Number.isNaN(video.duration)) {
        const ratio = Math.min(1, Math.max(0, video.currentTime / video.duration));
        setProgressScale(ratio);
    }
    rafId = requestAnimationFrame(tickProgress);
}

function startProgressLoop() {
    stopProgressLoop();
    rafId = requestAnimationFrame(tickProgress);
}

function onSummaryClick(index, event) {
    // Keep one item always open so the single live stage never collapses
    if (activeIndex.value === index) {
        event.preventDefault();
    }
}

function onToggle(index, event) {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement)) return;

    if (details.open) {
        activeIndex.value = index;
        stopProgressLoop();
        setProgressScale(0);

        // Progressive fallback for browsers without native <details name=""> exclusivity
        if (!supportsExclusiveDetails) {
            for (let i = 0; i < detailsRefs.length; i++) {
                if (i !== index && detailsRefs[i]?.open) {
                    detailsRefs[i].open = false;
                }
            }
        }
    }
}

function onVideoLoaded() {
    setProgressScale(0);
    const video = videoRef.value;
    if (!video) return;
    if (isInView.value) {
        video.play().catch(() => {});
        startProgressLoop();
    } else {
        video.pause();
        stopProgressLoop();
    }
}

onMounted(() => {
    if (typeof IntersectionObserver !== 'undefined' && sectionRef.value) {
        observer = new IntersectionObserver(
            (entries) => {
                const entry = entries[0];
                if (!entry) return;
                isInView.value = entry.isIntersecting;
                const video = videoRef.value;
                if (!video) return;
                if (entry.isIntersecting) {
                    video.play().catch(() => {});
                    startProgressLoop();
                } else {
                    video.pause();
                    stopProgressLoop();
                }
            },
            { threshold: 0.15 }
        );
        observer.observe(sectionRef.value);
    }
});

onUnmounted(() => {
    stopProgressLoop();
    if (observer) {
        observer.disconnect();
        observer = null;
    }
});
</script>

<style scoped>
.capabilities-section {
    width: 100%;
    min-height: calc(100dvh - 80px);
    display: flex;
    align-items: center;
    padding: 72px 0 84px;
    scroll-margin-top: 88px;
}

.capabilities-inner {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 36px;
}

.capabilities-header {
    max-width: 720px;
}

.capabilities-title {
    font-size: clamp(2rem, 3.8vw, 2.85rem);
    line-height: 1.08;
    letter-spacing: -0.03em;
    margin: 0 0 10px;
}

.capabilities-subtitle {
    font-size: 1rem;
    line-height: 1.6;
    color: var(--text-muted);
    max-width: 620px;
}

.capabilities-grid {
    display: grid;
    grid-template-columns: minmax(300px, 390px) minmax(0, 1fr);
    gap: 40px;
    align-items: center;
    min-height: 460px;
}

/* Always-open exclusive native <details> accordion */
.accordion {
    display: flex;
    flex-direction: column;
    border-top: 1px solid var(--border);
}

.accordion-item {
    border-bottom: 1px solid var(--border);
    position: relative;
    transition: background-color var(--transition), border-color var(--transition);
}

.accordion-item::before {
    content: '';
    position: absolute;
    left: 0;
    top: 14px;
    bottom: 14px;
    width: 2px;
    border-radius: 2px;
    background: var(--text-main);
    opacity: 0;
    transform: scaleY(0.4);
    transition: opacity 220ms ease, transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
}

.accordion-item[open] {
    background: rgba(255, 255, 255, 0.025);
}

.accordion-item[open]::before {
    opacity: 1;
    transform: scaleY(1);
}

.accordion-summary {
    list-style: none;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 16px 16px 16px 18px;
    user-select: none;
    color: var(--text-muted);
    transition: color var(--transition), background-color var(--transition);
}

.accordion-summary::-webkit-details-marker {
    display: none;
}

.accordion-summary:where(:not([aria-disabled='true'])) {
    cursor: pointer;
}

.accordion-summary:where(:not([aria-disabled='true'])):hover {
    color: var(--text-main);
    background: rgba(255, 255, 255, 0.02);
}

.accordion-summary:focus-visible {
    outline: 2px solid var(--text-main);
    outline-offset: -2px;
    border-radius: 4px;
}

.accordion-item[open] > .accordion-summary {
    color: var(--text-main);
    padding-bottom: 8px;
}

.item-title {
    font-family: var(--font-display);
    font-size: 1.06rem;
    font-weight: 500;
    letter-spacing: -0.015em;
    line-height: 1.3;
}

/* Native ::details-content slide animation */
.accordion-item::details-content {
    interpolate-size: allow-keywords;
    overflow: clip;
    contain: layout;
}

.accordion-item:not([open])::details-content {
    block-size: 0;
}

@media (prefers-reduced-motion: no-preference) {
    .accordion-item::details-content {
        transition: block-size, content-visibility, display;
        transition-duration: 280ms;
        transition-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
        transition-behavior: allow-discrete;
    }
}

.accordion-body {
    padding: 0 18px 18px 18px;
}

.item-description {
    font-size: 0.92rem;
    line-height: 1.6;
    color: var(--text-muted);
}

/* Right Column: Single Live Stage */
.stage-column {
    min-width: 0;
    width: 100%;
}

.stage-frame {
    width: 100%;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid rgba(255, 255, 255, 0.11);
    background: #050506;
    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.65);
}

.stage-viewport {
    position: relative;
    width: 100%;
    background: #050506;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
}

.stage-video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    animation: stageFade 220ms ease;
}

@keyframes stageFade {
    from {
        opacity: 0;
    }
    to {
        opacity: 1;
    }
}

.stage-progress {
    height: 2px;
    width: 100%;
    background: rgba(255, 255, 255, 0.06);
    overflow: hidden;
}

.stage-progress-fill {
    height: 100%;
    width: 100%;
    background: rgba(242, 242, 240, 0.72);
    transform-origin: left center;
    transform: scaleX(0);
    will-change: transform;
}

@media (prefers-reduced-motion: reduce) {
    .accordion-item::before,
    .stage-video,
    .stage-progress-fill {
        transition: none;
        animation: none;
    }
}

@media (max-width: 960px) {
    .capabilities-section {
        min-height: auto;
        padding: 88px 0 64px;
    }

    .capabilities-inner {
        gap: 24px;
    }

    .capabilities-grid {
        grid-template-columns: 1fr;
        gap: 24px;
        min-height: 0;
    }

    /* Keep the active video stage visible above the accordion on mobile/tablet */
    .stage-column {
        order: -1;
    }

    .accordion-body {
        padding: 0 16px 16px 18px;
    }
}
</style>
