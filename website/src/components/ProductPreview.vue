<script setup>
import { ref } from 'vue';
import SiteLink from './SiteLink.vue';

import style1 from '../assets/previews/style-1.webp';
import style2 from '../assets/previews/style-2.webp';
import style3 from '../assets/previews/style-3.webp';
import style4 from '../assets/previews/style-4.webp';
import style5 from '../assets/previews/style-5.webp';
import style6 from '../assets/previews/style-6.webp';

const previews = [
    { src: style1, alt: 'CoolTab light marble theme with antique Roman clock, stock chart, and weather widgets' },
    { src: style2, alt: 'CoolTab ocean wave theme with frosted blue glass widgets, clock, and weekly forecast' },
    { src: style3, alt: 'CoolTab dark lunar theme with smoked glass clock, wind curve, stock, and calendar' },
    { src: style4, alt: 'CoolTab minimal dark theme with transparent clock hands, digital time, and date' },
    { src: style5, alt: 'CoolTab misty forest theme with antique clock, quick links rail, search bar, and stocks' },
    { src: style6, alt: 'CoolTab dark emerald green theme with stock chart, classic analog clock, weekly weather, and wind curve' },
];

const current = ref(0);
let pointerStartX = null;

function setActive(index) {
    const n = previews.length;
    current.value = ((index % n) + n) % n;
}

function prev() {
    setActive(current.value - 1);
}

function next() {
    setActive(current.value + 1);
}

function getRelativePos(index) {
    const n = previews.length;
    let diff = index - current.value;
    if (diff > n / 2) diff -= n;
    if (diff < -n / 2) diff += n;
    return diff;
}

function onKeydown(event) {
    if (event.key === 'ArrowLeft') {
        event.preventDefault();
        prev();
    } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        next();
    }
}

function onPointerDown(event) {
    pointerStartX = event.clientX;
}

function onPointerUp(event) {
    if (pointerStartX === null) return;
    const dx = event.clientX - pointerStartX;
    pointerStartX = null;
    if (Math.abs(dx) < 40) return;
    if (dx < 0) next();
    else prev();
}
</script>

<template>
    <section
        class="product-preview"
        aria-label="CoolTab style previews"
        @keydown="onKeydown"
    >
        <div class="container preview-inner">
            <div class="preview-header">
                <h2 class="preview-title">Make every tab yours.</h2>
                <p class="preview-subtitle">
                    From ultra-minimal layouts to layered frosted glass, switch styles and build a new tab that fits how you work.
                </p>
            </div>

            <div
                class="stack-stage"
                @pointerdown="onPointerDown"
                @pointerup="onPointerUp"
                @pointercancel="pointerStartX = null"
            >
                <div
                    v-for="(item, index) in previews"
                    :key="item.src"
                    class="stack-card"
                    :data-pos="getRelativePos(index)"
                    :aria-hidden="getRelativePos(index) !== 0 ? 'true' : undefined"
                    @click="index !== current && setActive(index)"
                >
                    <img
                        :src="item.src"
                        :alt="item.alt"
                        class="stack-image"
                        width="1920"
                        height="877"
                        :loading="index === 0 ? 'eager' : 'lazy'"
                        decoding="async"
                    />
                </div>
            </div>

            <div class="stack-controls">
                <div class="controls-spacer" aria-hidden="true"></div>

                <div class="nav-group">
                    <button
                        type="button"
                        class="nav-btn"
                        aria-label="Previous preview"
                        @click="prev"
                    >
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M15 18l-6-6 6-6" />
                        </svg>
                    </button>

                    <button
                        type="button"
                        class="nav-btn"
                        aria-label="Next preview"
                        @click="next"
                    >
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M9 18l6-6-6-6" />
                        </svg>
                    </button>
                </div>

                <SiteLink to="/style" class="btn-secondary explore-btn">
                    Explore More
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M5 12h14" />
                        <path d="m12 5 7 7-7 7" />
                    </svg>
                </SiteLink>
            </div>
        </div>
    </section>
</template>

<style scoped>
.product-preview {
    width: 100%;
    min-height: calc(100dvh - 80px);
    display: flex;
    align-items: center;
    padding: 36px 0 48px;
    overflow-x: clip;
}

.preview-inner {
    width: 100%;
    display: flex;
    flex-direction: column;
}

.preview-header {
    max-width: 600px;
    margin-bottom: 24px;
}

.preview-title {
    font-size: clamp(2rem, 3.8vw, 2.85rem);
    line-height: 1.08;
    letter-spacing: -0.03em;
    margin: 0 0 10px;
}

.preview-subtitle {
    font-size: 1rem;
    line-height: 1.55;
    color: var(--text-muted);
}

.stack-stage {
    position: relative;
    height: min(calc(76vw * 877 / 1920), 392px);
    perspective: 1400px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 16px;
    user-select: none;
    touch-action: pan-y;
}

.stack-card {
    position: absolute;
    width: min(76%, 840px);
    aspect-ratio: 1920 / 877;
    border-radius: var(--radius);
    overflow: hidden;
    border: 1px solid var(--border);
    background: var(--bg-base);
    transition:
        transform 520ms cubic-bezier(0.16, 1, 0.3, 1),
        opacity 520ms cubic-bezier(0.16, 1, 0.3, 1),
        border-color 280ms ease,
        box-shadow 520ms cubic-bezier(0.16, 1, 0.3, 1);
    will-change: transform, opacity;
    cursor: pointer;
}

.stack-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    pointer-events: none;
}

.stack-card[data-pos='0'] {
    z-index: 5;
    transform: translateX(0) translateZ(0) scale(1) rotateY(0deg);
    opacity: 1;
    border-color: rgba(255, 255, 255, 0.24);
    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.78);
    cursor: default;
}

.stack-card[data-pos='-1'] {
    z-index: 3;
    transform: translateX(-34%) translateZ(-120px) scale(0.84) rotateY(18deg);
    opacity: 0.42;
}

.stack-card[data-pos='1'] {
    z-index: 3;
    transform: translateX(34%) translateZ(-120px) scale(0.84) rotateY(-18deg);
    opacity: 0.42;
}

.stack-card[data-pos='-1']:hover,
.stack-card[data-pos='1']:hover {
    opacity: 0.68;
    border-color: rgba(255, 255, 255, 0.24);
}

.stack-card[data-pos='-2'],
.stack-card[data-pos='-3'] {
    z-index: 1;
    transform: translateX(-52%) translateZ(-260px) scale(0.7) rotateY(26deg);
    opacity: 0;
    pointer-events: none;
}

.stack-card[data-pos='2'],
.stack-card[data-pos='3'] {
    z-index: 1;
    transform: translateX(52%) translateZ(-260px) scale(0.7) rotateY(-26deg);
    opacity: 0;
    pointer-events: none;
}

.stack-controls {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 12px;
}

.nav-group {
    display: inline-flex;
    align-items: center;
    gap: 8px;
}

.nav-btn {
    width: 40px;
    height: 40px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--bg-surface);
    color: var(--text-main);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition:
        background-color var(--transition),
        border-color var(--transition),
        transform var(--transition);
}

.nav-btn:hover {
    border-color: var(--border-hover);
    background: rgba(255, 255, 255, 0.06);
}

.nav-btn:active {
    transform: translateY(1px);
}

.nav-btn:focus-visible,
.explore-btn:focus-visible {
    outline: 2px solid var(--text-main);
    outline-offset: 3px;
}

.explore-btn {
    justify-self: end;
    min-height: 40px;
    padding: 0 18px;
    font-size: 0.9rem;
}

@media (prefers-reduced-motion: reduce) {
    .stack-card {
        transition: none;
    }
}

@media (max-width: 768px) {
    .product-preview {
        min-height: auto;
        padding: 40px 0 56px;
    }

    .stack-stage {
        height: calc(88vw * 877 / 1920);
        margin-bottom: 14px;
    }

    .stack-card {
        width: 88%;
    }

    .stack-card[data-pos='-1'] {
        transform: translateX(-16%) translateZ(-90px) scale(0.88) rotateY(12deg);
    }

    .stack-card[data-pos='1'] {
        transform: translateX(16%) translateZ(-90px) scale(0.88) rotateY(-12deg);
    }

    .stack-controls {
        grid-template-columns: auto 1fr;
    }

    .controls-spacer {
        display: none;
    }

    .nav-btn {
        width: 44px;
        height: 44px;
    }

    .explore-btn {
        min-height: 44px;
    }
}
</style>
