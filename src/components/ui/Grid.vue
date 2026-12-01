<template>
    <div class="grid" ref="grid">
        <!-- Canvas only mounted in edit mode to avoid allocating a full-screen bitmap on every new tab -->
        <canvas
            v-if="editing"
            ref="gridCanvas"
            class="grid-canvas"
            :width="width"
            :height="height"
            :style="{ left: offsetX + 'px', top: offsetY + 'px' }"
        ></canvas>

        <!-- Slot to add Grid Items dynamically -->
        <div class="grid-items" :style="{ width: width + 'px', height: height + 'px', left: offsetX + 'px', top: offsetY + 'px' }">
            <slot></slot>
        </div>
    </div>
</template>

<script>
const TAU = Math.PI * 2;

export default {
    name: "Grid",
    props: {
        cols: {type: Number, default: 20},
        editing: {type: Boolean, default: false},
        dotColor: {type: String, default: "#ffffff"},
    },
    data() {
        return {
            width: 0,
            height: 0,
            step: 0,
            offsetX: 0,
            offsetY: 0,
            animationFrameId: null,
            time: 0,
        };
    },
    mounted() {
        window.addEventListener("resize", this.update);
        this.update();
        if (this.editing) this.startAnimation();
    },
    watch: {
        editing(newVal) {
            if (newVal) {
                this.$nextTick(() => {
                    if (this.editing) this.startAnimation();
                });
            } else {
                this.stopAnimation();
            }
        },
        cols() {
            this.update();
        },
    },
    beforeUnmount() {
        window.removeEventListener("resize", this.update);
        this.stopAnimation();
    },
    methods: {
        drawGridPoints() {
            const canvas = this.$refs.gridCanvas;
            if (!canvas || this.step <= 0) return;
            const ctx = canvas.getContext("2d");

            ctx.clearRect(0, 0, this.width, this.height);
            ctx.fillStyle = this.dotColor;

            // Adjust dot size based on animation time, batched into a single path fill
            const radius = 1.5 * (1.5 + Math.sin(this.time * 0.05) * 0.5);

            ctx.beginPath();
            for (let x = 0; x <= this.width; x += this.step) {
                for (let y = 0; y <= this.height; y += this.step) {
                    ctx.moveTo(x + radius, y);
                    ctx.arc(x, y, radius, 0, TAU);
                }
            }
            ctx.fill();
        },
        update() {
            const containerWidth = this.$refs.grid.offsetWidth;
            const containerHeight = this.$refs.grid.offsetHeight;

            this.step = Math.max(1, Math.floor(containerWidth / this.cols));
            const rows = Math.floor(containerHeight / this.step);

            this.width = this.cols * this.step;
            this.height = rows * this.step;

            this.offsetX = (containerWidth - this.width) / 2;
            this.offsetY = (containerHeight - this.height) / 2;

            if (this.editing) {
                requestAnimationFrame(this.drawGridPoints);
            }
        },
        startAnimation() {
            this.stopAnimation();
            const animate = () => {
                if (!this.editing) return;
                this.time += 1;
                this.drawGridPoints();
                this.animationFrameId = requestAnimationFrame(animate);
            };
            this.animationFrameId = requestAnimationFrame(animate);
        },
        stopAnimation() {
            if (this.animationFrameId) {
                cancelAnimationFrame(this.animationFrameId);
                this.animationFrameId = null;
            }
        },
    },
};
</script>

<style scoped>
.grid {
    width: 100%;
    height: 100%;
    position: relative;
}

.grid-canvas {
    position: absolute;
    pointer-events: none;
    mix-blend-mode: difference; /* Invert each dot color against the wallpaper behind it*/
}

.grid-items {
    position: absolute;
}
</style>
