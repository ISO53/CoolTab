<script setup>
import HeroCanvas from './HeroCanvas.vue';
import { useNavigation } from '../navigation';

const { scrollToSection } = useNavigation();
</script>

<template>
    <section class="hero">
        <div class="container hero-layout">
            <div class="hero-inner">
                <h1 class="hero-title">Just a new tab,<br />but cooler.</h1>
                <p class="hero-subtitle">
                    Customize your browser's new tab with brand new widgets, interactive themes, and seamless productivity tools.
                </p>
                <div class="hero-actions">
                    <a href="#install" class="btn-primary" @click.prevent="scrollToSection('install')">Install Extension</a>
                    <a href="#features" class="btn-secondary" @click.prevent="scrollToSection('features')">Explore Features</a>
                </div>
            </div>
            <div class="hero-shader">
                <HeroCanvas />
            </div>
        </div>
    </section>
</template>

<style scoped>
.hero {
    position: relative;
    padding: 32px 0 48px;
    display: flex;
    align-items: center;
    min-height: calc(100dvh - 96px);
    overflow: hidden;
}

.hero-layout {
    width: 100%;
    display: grid;
    grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
    align-items: center;
    gap: 32px;
}

.hero-inner {
    position: relative;
    z-index: 2;
    text-align: left;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
}

.hero-eyebrow {
    margin-bottom: 28px;
}

.hero-title {
    font-size: clamp(2.75rem, 6.5vw, 4.75rem);
    line-height: 1.05;
    font-weight: 500;
    margin-bottom: 24px;
    letter-spacing: -0.03em;
}

.hero-subtitle {
    font-size: 1.15rem;
    line-height: 1.65;
    color: var(--text-muted);
    max-width: 520px;
    margin-bottom: 40px;
}

.hero-actions {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    justify-content: flex-start;
}

.hero-shader {
    position: relative;
    width: 100%;
    height: clamp(420px, 64vh, 580px);
}

@media (min-width: 901px) {
    .hero-shader {
        transform: translateX(22px);
    }
}

@media (max-width: 900px) {
    .hero-layout {
        grid-template-columns: 1fr;
        gap: 32px;
    }

    .hero-shader {
        height: 360px;
    }
}

@media (max-width: 768px) {
    .hero {
        padding: 80px 0 48px;
        min-height: auto;
    }

    .hero-inner {
        align-items: flex-start;
        text-align: left;
    }

    .hero-actions {
        justify-content: flex-start;
        width: 100%;
    }

    .hero-actions a {
        flex: 1;
        text-align: center;
    }
}
</style>
