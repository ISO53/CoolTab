<template>
    <svg
        class="feature-art"
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
    >
        <!-- 1. Productivity Hub: Bold checklist board + checkmark stamp that checks off on hover -->
        <g v-if="type === 'productivity'">
            <rect x="26" y="18" width="136" height="156" rx="22" fill="currentColor" />
            <!-- Task rows carved as dark cutouts -->
            <rect class="art-part p-task-1" x="50" y="54" width="84" height="14" rx="7" fill="#131315" />
            <rect class="art-part p-task-2" x="50" y="88" width="64" height="14" rx="7" fill="#131315" />
            <rect class="art-part p-task-3" x="50" y="122" width="52" height="14" rx="7" fill="#131315" />
            <!-- Bold checkmark badge that stamps cleanly on hover -->
            <g class="art-part p-check">
                <circle cx="146" cy="140" r="36" fill="#131315" />
                <circle cx="146" cy="140" r="30" fill="currentColor" />
                <path
                    d="M133 140.5 L142 149.5 L160 131"
                    stroke="#131315"
                    stroke-width="8.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                />
            </g>
        </g>

        <!-- 2. Live Intelligence: Staggered rising bars + upward momentum arrow -->
        <g v-else-if="type === 'live'">
            <rect class="art-part p-bar-1" x="26" y="130" width="34" height="52" rx="10" fill="currentColor" fill-opacity="0.55" />
            <rect class="art-part p-bar-2" x="78" y="104" width="34" height="78" rx="10" fill="currentColor" fill-opacity="0.75" />
            <rect class="art-part p-bar-3" x="130" y="78" width="34" height="104" rx="10" fill="currentColor" />
            <g class="art-part p-arrow">
                <path
                    d="M34 96 L80 56 L108 76 L156 32"
                    stroke="currentColor"
                    stroke-width="15"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                />
                <path
                    d="M126 26 H162 C165.3 26 168 28.7 168 32 V68 C168 73.3 161.5 76 157.8 72.2 L121.8 36.2 C118 32.5 120.7 26 126 26 Z"
                    fill="currentColor"
                />
            </g>
        </g>

        <!-- 3. Privacy First: Sculptural filled shield with padlock shackle that snaps shut on hover -->
        <g v-else-if="type === 'privacy'">
            <path
                d="M100 18 L34 44 V92 C34 137.2 62.4 177.8 100 190 C137.6 177.8 166 137.2 166 92 V44 L100 18 Z"
                fill="currentColor"
            />
            <!-- Padlock shackle: left leg shows a subtle unlocked gap at rest, snaps shut on hover -->
            <path
                class="art-part p-shackle"
                d="M82 86 V76 C82 66.06 90.06 58 100 58 C109.94 58 118 66.06 118 76 V96"
                stroke="#131315"
                stroke-width="11"
                stroke-linecap="round"
                fill="none"
            />
            <!-- Solid padlock body -->
            <rect class="art-part p-lock-body" x="70" y="92" width="60" height="46" rx="11" fill="#131315" />
            <!-- Keyhole dot inside padlock -->
            <circle cx="100" cy="115" r="7" fill="currentColor" />
        </g>

        <!-- 4. Infinite Flexibility: 4 bento tiles that cleanly rearrange into their mirror grid on hover -->
        <g v-else-if="type === 'flex'">
            <!-- Col 1: Tall (22..110) + Short (124..178) -> flips to Short (22..76) + Tall (90..178) -->
            <rect class="art-part p-tile-a" x="22" y="22" width="72" height="88" rx="16" fill="currentColor" />
            <rect class="art-part p-tile-b" x="22" y="124" width="72" height="54" rx="16" fill="currentColor" fill-opacity="0.58" />
            <!-- Col 2: Short (22..76) + Tall (90..178) -> flips to Tall (22..110) + Short (124..178) -->
            <rect class="art-part p-tile-c" x="108" y="22" width="72" height="54" rx="16" fill="currentColor" fill-opacity="0.58" />
            <rect class="art-part p-tile-d" x="108" y="90" width="72" height="88" rx="16" fill="currentColor" />
        </g>

        <!-- 5. Beautifully Yours: Real swatch book fanning smoothly open around its bottom rivet -->
        <g v-else-if="type === 'theme'">
            <rect
                class="art-part p-swatch-left"
                x="70"
                y="28"
                width="60"
                height="148"
                rx="18"
                fill="currentColor"
                fill-opacity="0.45"
            />
            <rect
                class="art-part p-swatch-right"
                x="70"
                y="28"
                width="60"
                height="148"
                rx="18"
                fill="currentColor"
                fill-opacity="0.7"
            />
            <path
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M88 22 H112 C121.941 22 130 30.059 130 40 V158 C130 167.941 121.941 176 112 176 H88 C78.059 176 70 167.941 70 158 V40 C70 30.059 78.059 22 88 22 Z M100 138 A11 11 0 1 0 100 160 A11 11 0 1 0 100 138 Z"
                fill="currentColor"
            />
        </g>

        <!-- 6. Smart Search: Magnifying lens scans forward while the inner spark stays locked in center -->
        <g v-else-if="type === 'search'">
            <g class="art-part p-lens">
                <path
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M90 24 C126.451 24 156 53.549 156 90 C156 103.735 151.806 116.491 144.628 127.056 L176.222 158.65 C181.689 164.117 181.689 172.982 176.222 178.449 C170.755 183.917 161.89 183.917 156.423 178.449 L124.829 146.855 C114.264 154.033 101.508 158.227 87.773 158.227 C51.322 158.227 21.773 128.678 21.773 92.227 C21.773 55.776 53.549 24 90 24 Z M90 52 C69.013 52 52 69.013 52 90 C52 110.987 69.013 128 90 128 C110.987 128 128 110.987 128 90 C128 69.013 110.987 52 90 52 Z"
                    fill="currentColor"
                />
                <path
                    class="art-part p-spark"
                    d="M90 68 L95.5 84.5 L112 90 L95.5 95.5 L90 112 L84.5 95.5 L68 90 L84.5 84.5 L90 68 Z"
                    fill="currentColor"
                    fill-opacity="0.82"
                />
            </g>
        </g>
    </svg>
</template>

<script setup>
defineProps({
    type: { type: String, required: true },
});
</script>

<style scoped>
.feature-art {
    width: 100%;
    height: 100%;
    color: #FFFFFF;
    display: block;
    overflow: visible;
}

.art-part {
    transform-box: fill-box;
    transform-origin: center;
    transition: transform 460ms cubic-bezier(0.16, 1, 0.3, 1);
}

/* 1. Productivity: subtle task completion shift + confident checkmark stamp */
.p-task-1 {
    transform-origin: left center;
}
.p-task-2 {
    transform-origin: left center;
    transition-delay: 35ms;
}
.p-check {
    transition: transform 440ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* 2. Live Intelligence: bars grow from bottom in stagger + arrow climbs along slope */
.p-bar-1,
.p-bar-2,
.p-bar-3 {
    transform-origin: bottom center;
}
.p-bar-2 {
    transition-delay: 50ms;
}
.p-bar-3 {
    transition-delay: 100ms;
}
.p-arrow {
    transition-delay: 40ms;
}

/* 3. Privacy: shackle rests slightly unlocked (-8px) and snaps down to lock */
.p-shackle {
    transform: translateY(-8px);
    transition: transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.p-lock-body {
    transition: transform 380ms cubic-bezier(0.16, 1, 0.3, 1);
}

/* 4. Flexibility: clean grid tile rearrangement */
.p-tile-b,
.p-tile-c {
    transition-delay: 40ms;
}

/* 5. Beautifully Yours: pivot swatch blades around the shared bottom rivet (100, 149) */
.p-swatch-left,
.p-swatch-right {
    transform-box: view-box;
    transform-origin: 100px 149px;
}
.p-swatch-left {
    transform: rotate(-13deg);
}
.p-swatch-right {
    transform: rotate(13deg);
}

/* 6. Smart Search: lens pivots smoothly near handle grip, spark blooms & rotates */
.p-lens {
    transform-box: view-box;
    transform-origin: 158px 160px;
}
.p-spark {
    transform-box: fill-box;
    transform-origin: center;
    transition: transform 480ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

@media (prefers-reduced-motion: reduce) {
    .art-part {
        transition: none !important;
    }
}
</style>
