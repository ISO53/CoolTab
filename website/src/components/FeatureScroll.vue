<template>
    <section id="features" class="features-section container">
        <div class="section-header">
            <h2>Everything you need.</h2>
            <p class="section-sub">Packed with thoughtful tools to keep your new tab fast, minimal, and completely yours.</p>
        </div>

        <div class="features-grid">
            <article
                v-for="(feature, index) in features"
                :key="feature.art"
                class="feature-card"
                ref="featureCards"
            >
                <div class="card-art" aria-hidden="true">
                    <FeatureArt :type="feature.art" />
                </div>
                <div class="feature-foreground">
                    <h3>{{ feature.title }}</h3>
                    <p>{{ feature.description }}</p>
                </div>
            </article>
        </div>
    </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import FeatureArt from "./FeatureArt.vue";

const features = [
    {
        title: "Productivity Hub",
        description: "Stay focused with built-in task management and high-speed search. No more tab clutter.",
        art: "productivity",
    },
    {
        title: "Live Intelligence",
        description: "Real-time stock tracking, hourly curves, and seven-day weather forecasts at a glance.",
        art: "live",
    },
    {
        title: "Privacy First",
        description: "Your data stays local. We never track your browsing habits or sell your information.",
        art: "privacy",
    },
    {
        title: "Infinite Flexibility",
        description: "Arrange and resize widgets freely across the grid with a streamlined control sidebar.",
        art: "flex",
    },
    {
        title: "Beautifully Yours",
        description: "Curated dark and light palettes plus daily wallpapers that adapt to your style.",
        art: "theme",
    },
    {
        title: "Smart Search",
        description: "Instant access to your preferred search engines with smart history suggestions.",
        art: "search",
    },
];

const featureCards = ref([]);
let observer = null;

onMounted(() => {
    observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                }
            });
        },
        { threshold: 0.1 }
    );

    featureCards.value.forEach((card) => {
        if (card) observer.observe(card);
    });
});

onUnmounted(() => {
    if (observer) {
        observer.disconnect();
        observer = null;
    }
});
</script>

<style scoped>
.features-section {
    padding: 104px 24px;
    scroll-margin-top: 88px;
}

.section-header {
    text-align: left;
    margin-bottom: 48px;
    max-width: 640px;
}

.section-header h2 {
    font-size: clamp(2rem, 3.8vw, 2.85rem);
    font-weight: 500;
    letter-spacing: -0.03em;
    line-height: 1.08;
    margin: 0 0 12px;
}

.section-sub {
    color: var(--text-muted);
    font-size: 1rem;
    line-height: 1.6;
}

.features-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
}

.feature-card {
    position: relative;
    height: 248px;
    background: #131315;
    border: 1px solid var(--border);
    border-radius: 2px;
    padding: 28px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    opacity: 0;
    transform: translateY(14px);
    transition: opacity 420ms ease, transform 420ms ease;
}

/* Outer perimeter corners stay 12px; inner facing corners are 2px */
.feature-card:nth-child(1) {
    border-top-left-radius: 12px;
}

.feature-card:nth-child(3) {
    border-top-right-radius: 12px;
}

.feature-card:nth-child(4) {
    border-bottom-left-radius: 12px;
}

.feature-card:nth-child(6) {
    border-bottom-right-radius: 12px;
}

.feature-card.visible {
    opacity: 1;
    transform: translateY(0);
}

.card-art {
    position: absolute;
    top: -12px;
    right: -12px;
    width: 196px;
    height: 196px;
    opacity: 0.095;
    pointer-events: none;
    z-index: 0;
}

.feature-foreground {
    position: relative;
    z-index: 2;
    max-width: 88%;
}

.feature-foreground h3 {
    font-size: 1.24rem;
    font-weight: 500;
    margin-bottom: 10px;
    letter-spacing: -0.02em;
    color: var(--text-main);
}

.feature-foreground p {
    color: var(--text-muted);
    font-size: 0.94rem;
    line-height: 1.58;
}

/* =========================================================================
   INTUITIVE HOVER ANIMATIONS ONLY (no color, opacity, or brightness changes)
   ========================================================================= */

/* 1. Productivity Hub: checkmark stamps cleanly & task lines settle */
.feature-card:hover :deep(.p-check) {
    transform: scale(1.13) rotate(-6deg);
}
.feature-card:hover :deep(.p-task-1) {
    transform: scaleX(0.72);
}
.feature-card:hover :deep(.p-task-2) {
    transform: scaleX(1.12);
}

/* 2. Live Intelligence: bars climb upward + trend arrow surges along its diagonal */
.feature-card:hover :deep(.p-bar-1) {
    transform: scaleY(1.14);
}
.feature-card:hover :deep(.p-bar-2) {
    transform: scaleY(1.2);
}
.feature-card:hover :deep(.p-bar-3) {
    transform: scaleY(1.14);
}
.feature-card:hover :deep(.p-arrow) {
    transform: translate(7px, -7px);
}

/* 3. Privacy First: padlock shackle snaps cleanly down into the lock body */
.feature-card:hover :deep(.p-shackle) {
    transform: translateY(0);
}
.feature-card:hover :deep(.p-lock-body) {
    transform: translateY(1.5px);
}

/* 4. Infinite Flexibility: bento tiles cleanly flip into their mirror grid layout */
.feature-card:hover :deep(.p-tile-a) {
    transform: translateY(68px);
}
.feature-card:hover :deep(.p-tile-b) {
    transform: translateY(-102px);
}
.feature-card:hover :deep(.p-tile-c) {
    transform: translateY(102px);
}
.feature-card:hover :deep(.p-tile-d) {
    transform: translateY(-68px);
}

/* 5. Beautifully Yours: swatch book fans smoothly open around its bottom rivet */
.feature-card:hover :deep(.p-swatch-left) {
    transform: rotate(-32deg);
}
.feature-card:hover :deep(.p-swatch-right) {
    transform: rotate(32deg);
}

/* 6. Smart Search: magnifying lens scans forward & spark rotates into focus */
.feature-card:hover :deep(.p-lens) {
    transform: rotate(-10deg) translate(-4px, -3px);
}
.feature-card:hover :deep(.p-spark) {
    transform: scale(1.24) rotate(90deg);
}

@media (prefers-reduced-motion: reduce) {
    .feature-card {
        opacity: 1;
        transform: none;
        transition: none;
    }

    .feature-card:hover :deep(.art-part) {
        transform: none !important;
    }
}

@media (max-width: 1024px) {
    .features-grid {
        grid-template-columns: repeat(2, 1fr);
    }

    .feature-card:nth-child(n) {
        border-radius: 2px;
    }

    .feature-card:nth-child(1) {
        border-top-left-radius: 12px;
    }

    .feature-card:nth-child(2) {
        border-top-right-radius: 12px;
    }

    .feature-card:nth-child(5) {
        border-bottom-left-radius: 12px;
    }

    .feature-card:nth-child(6) {
        border-bottom-right-radius: 12px;
    }
}

@media (max-width: 680px) {
    .features-section {
        padding: 88px 24px 72px;
    }

    .features-grid {
        grid-template-columns: 1fr;
    }

    .feature-card {
        height: 224px;
    }

    .feature-card:nth-child(n) {
        border-radius: 2px;
    }

    .feature-card:nth-child(1) {
        border-top-left-radius: 12px;
        border-top-right-radius: 12px;
    }

    .feature-card:nth-child(6) {
        border-bottom-left-radius: 12px;
        border-bottom-right-radius: 12px;
    }
}
</style>
