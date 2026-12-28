<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import {
    ShaderMount,
    ShaderFitOptions,
    liquidMetalFragmentShader,
    LiquidMetalShapes,
    getShaderColorFromString,
} from '@paper-design/shaders';
import gemMapUrl from '../assets/cooltab-gem-map.png';

const hostRef = ref(null);

let mount = null;
let disposed = false;
const TARGET_SPEED = 0.72;

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

onMounted(async () => {
    const host = hostRef.value;
    if (!host) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    try {
        const gemImg = await loadImage(gemMapUrl);
        if (disposed || !hostRef.value) return;

        mount = new ShaderMount(
            host,
            liquidMetalFragmentShader,
            {
                u_colorBack: getShaderColorFromString('#0A0A0B'),
                u_colorTint: [0.92, 0.9, 0.96, 0.22],
                u_image: gemImg,
                u_isImage: true,
                u_imageAspectRatio: 1,
                u_shape: LiquidMetalShapes.none,
                u_repetition: 3.2,
                u_softness: 0.22,
                u_shiftRed: 0.54,
                u_shiftBlue: 0.58,
                u_distortion: 0.14,
                u_contour: 0.62,
                u_angle: 62,
                u_scale: 1.06,
                u_rotation: 0,
                u_offsetX: 0,
                u_offsetY: 0,
                u_originX: 0.5,
                u_originY: 0.5,
                u_worldWidth: 0,
                u_worldHeight: 0,
                u_fit: ShaderFitOptions.contain,
            },
            { alpha: false, antialias: true },
            prefersReducedMotion ? 0 : TARGET_SPEED,
            5600,
            2
        );
    } catch {
        // Leave clean fallback surface if WebGL is unavailable
    }
});

onBeforeUnmount(() => {
    disposed = true;
    mount?.dispose();
    mount = null;
});
</script>

<template>
    <div ref="hostRef" class="hero-canvas" aria-hidden="true"></div>
</template>

<style scoped>
.hero-canvas {
    width: 100%;
    height: 100%;
    display: block;
    pointer-events: none;
}
</style>
