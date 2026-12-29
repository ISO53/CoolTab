<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';

const canvasRef = ref(null);

const WGSL_SHADER = /* wgsl */ `
struct Uniforms {
  res: vec2f,
  time: f32,
  _pad: f32,
};
@group(0) @binding(0) var<uniform> u: Uniforms;

@vertex fn vs(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4f {
  var pos = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  return vec4f(pos[vid], 0.0, 1.0);
}

fn hash21(p: vec2f) -> f32 {
  var p3 = fract(vec3f(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u2 = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2f(1.0, 0.0)), u2.x),
    mix(hash21(i + vec2f(0.0, 1.0)), hash21(i + vec2f(1.0, 1.0)), u2.x),
    u2.y
  );
}

fn fbm(p_in: vec2f) -> f32 {
  var v = 0.0;
  var a = 0.5;
  var p = p_in;
  for (var i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2f(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

fn bayer4(p: vec2f) -> f32 {
  let x = i32(p.x) & 3;
  let y = i32(p.y) & 3;
  let idx = y * 4 + x;
  var m = array<f32, 16>(
     0.0,  8.0,  2.0, 10.0,
    12.0,  4.0, 14.0,  6.0,
     3.0, 11.0,  1.0,  9.0,
    15.0,  7.0, 13.0,  5.0
  );
  return (m[idx] + 0.5) / 16.0;
}

@fragment fn fs(@builtin(position) fc: vec4f) -> @location(0) vec4f {
  let uv = fc.xy / u.res;
  let t = u.time * 0.36;
  let base = vec3f(0.039, 0.039, 0.043);
  let n1 = fbm(vec2f(uv.x * 3.2 - t * 0.34, uv.y * 2.4 + sin(uv.x * 2.5 + t) * 0.28));
  let n2 = fbm(vec2f(uv.x * 5.0 + n1 * 1.4, uv.y * 4.0 - t * 0.24));
  let field = smoothstep(0.34, 0.82, n1 * 0.65 + n2 * 0.45);
  let lit = select(0.0, 1.0, field > bayer4(floor(fc.xy / 2.5)));
  return vec4f(mix(base, vec3f(0.24, 0.24, 0.26), lit * 0.85), 1.0);
}
`;

const GLSL_VS = `#version 300 es
void main() {
  vec2 p[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
  gl_Position = vec4(p[gl_VertexID], 0.0, 1.0);
}`;

const GLSL_FS = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_time;
out vec4 outColor;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u2 = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u2.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u2.x),
    u2.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

float bayer4(vec2 p) {
  int x = int(mod(p.x, 4.0));
  int y = int(mod(p.y, 4.0));
  float m[16] = float[16](
     0.0,  8.0,  2.0, 10.0,
    12.0,  4.0, 14.0,  6.0,
     3.0, 11.0,  1.0,  9.0,
    15.0,  7.0, 13.0,  5.0
  );
  return (m[y * 4 + x] + 0.5) / 16.0;
}

void main() {
  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec2 uv = fc / u_res;
  float t = u_time * 0.36;
  vec3 base = vec3(0.039, 0.039, 0.043);
  float n1 = fbm(vec2(uv.x * 3.2 - t * 0.34, uv.y * 2.4 + sin(uv.x * 2.5 + t) * 0.28));
  float n2 = fbm(vec2(uv.x * 5.0 + n1 * 1.4, uv.y * 4.0 - t * 0.24));
  float field = smoothstep(0.34, 0.82, n1 * 0.65 + n2 * 0.45);
  float lit = field > bayer4(floor(fc / 2.5)) ? 1.0 : 0.0;
  outColor = vec4(mix(base, vec3(0.24, 0.24, 0.26), lit * 0.85), 1.0);
}`;

let cleanup = null;

onMounted(async () => {
    const canvas = canvasRef.value;
    if (!canvas) return;

    let disposed = false;
    let rafId = 0;
    let isVisible = true;
    let elapsed = 4.3;
    let lastTs = performance.now();
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let drawFrame = null;
    let destroyGpu = null;

    const resize = () => {
        if (disposed || !canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        const w = Math.max(2, Math.floor(canvas.clientWidth * dpr));
        const h = Math.max(2, Math.floor(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
            drawFrame?.();
        }
    };

    const startLoop = () => {
        if (disposed || prefersReducedMotion || !isVisible || document.hidden || rafId) return;
        lastTs = performance.now();
        const tick = (now) => {
            if (disposed || !isVisible || document.hidden) {
                rafId = 0;
                return;
            }
            const dt = Math.min(0.05, (now - lastTs) * 0.001);
            lastTs = now;
            elapsed += dt;
            drawFrame?.();
            rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
    };

    // Try WebGPU first
    let initialized = false;
    if (navigator.gpu) {
        try {
            const adapter = await navigator.gpu.requestAdapter();
            if (adapter && !disposed) {
                const device = await adapter.requestDevice();
                if (disposed) {
                    device.destroy();
                    return;
                }
                const format = navigator.gpu.getPreferredCanvasFormat();
                const ctx = canvas.getContext('webgpu');
                if (ctx) {
                    ctx.configure({ device, format, alphaMode: 'opaque' });
                    const module = device.createShaderModule({ code: WGSL_SHADER });
                    const pipeline = device.createRenderPipeline({
                        layout: 'auto',
                        vertex: { module, entryPoint: 'vs' },
                        fragment: { module, entryPoint: 'fs', targets: [{ format }] },
                    });
                    const uniformBuf = device.createBuffer({
                        size: 16,
                        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
                    });
                    const bindGroup = device.createBindGroup({
                        layout: pipeline.getBindGroupLayout(0),
                        entries: [{ binding: 0, resource: { buffer: uniformBuf } }],
                    });

                    drawFrame = () => {
                        if (disposed) return;
                        device.queue.writeBuffer(
                            uniformBuf,
                            0,
                            new Float32Array([canvas.width, canvas.height, elapsed, 0])
                        );
                        const enc = device.createCommandEncoder();
                        const pass = enc.beginRenderPass({
                            colorAttachments: [
                                {
                                    view: ctx.getCurrentTexture().createView(),
                                    loadOp: 'clear',
                                    storeOp: 'store',
                                    clearValue: { r: 0.039, g: 0.039, b: 0.043, a: 1 },
                                },
                            ],
                        });
                        pass.setPipeline(pipeline);
                        pass.setBindGroup(0, bindGroup);
                        pass.draw(3);
                        pass.end();
                        device.queue.submit([enc.finish()]);
                    };

                    destroyGpu = () => {
                        uniformBuf.destroy();
                        device.destroy();
                    };
                    initialized = true;
                }
            }
        } catch {
            // Fall through to WebGL2
        }
    }

    // Automatic WebGL2 fallback
    if (!initialized && !disposed) {
        const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
        if (gl) {
            const compile = (type, src) => {
                const s = gl.createShader(type);
                gl.shaderSource(s, src);
                gl.compileShader(s);
                return s;
            };
            const vs = compile(gl.VERTEX_SHADER, GLSL_VS);
            const fs = compile(gl.FRAGMENT_SHADER, GLSL_FS);
            const prog = gl.createProgram();
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            gl.deleteShader(vs);
            gl.deleteShader(fs);

            const vao = gl.createVertexArray();
            const uRes = gl.getUniformLocation(prog, 'u_res');
            const uTime = gl.getUniformLocation(prog, 'u_time');

            drawFrame = () => {
                if (disposed) return;
                gl.viewport(0, 0, canvas.width, canvas.height);
                gl.useProgram(prog);
                gl.bindVertexArray(vao);
                gl.uniform2f(uRes, canvas.width, canvas.height);
                gl.uniform1f(uTime, elapsed);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
            };

            destroyGpu = () => {
                gl.deleteVertexArray(vao);
                gl.deleteProgram(prog);
            };
            initialized = true;
        }
    }

    if (!initialized || disposed) return;

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
        (entries) => {
            isVisible = Boolean(entries[0]?.isIntersecting);
            if (isVisible) startLoop();
            else stopLoop();
        },
        { rootMargin: '120px 0px' }
    );
    intersectionObserver.observe(canvas);

    const onVisibility = () => {
        if (document.hidden) stopLoop();
        else startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    resize();
    drawFrame?.();
    startLoop();

    cleanup = () => {
        disposed = true;
        stopLoop();
        resizeObserver.disconnect();
        intersectionObserver.disconnect();
        document.removeEventListener('visibilitychange', onVisibility);
        destroyGpu?.();
    };
});

onBeforeUnmount(() => {
    cleanup?.();
    cleanup = null;
});
</script>

<template>
    <canvas ref="canvasRef" class="dither-canvas" aria-hidden="true"></canvas>
</template>

<style scoped>
.dither-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    pointer-events: none;
}
</style>
