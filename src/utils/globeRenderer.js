/**
 * Lightweight 2D Canvas renderer for a static orthographic 3D dotted globe.
 * Replaces WebGL (cobe) to eliminate continuous GPU/CPU loops, WebGL VRAM per tab,
 * and document-wide stylesheet invalidation.
 *
 * Land bitset: 16,000 Fibonacci sphere samples derived from Natural Earth 110m
 * equirectangular land data (public domain / MIT).
 */

const SAMPLE_COUNT = 16000;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const TAU = Math.PI * 2;
const DEG_TO_RAD = Math.PI / 180;

// Packed 1-bit-per-sample land mask (2,000 bytes base64)
const LAND_BITSET_B64 =
    "/////////9///39t7629v/W2tv7W3tpaW0tqa29t6aV1vaS3l/TSXt7Sy1twCW9v5+W8uZ07s/Ym3ty+2d97+2dv723v/fW7v/f3//7+3957+3N//2/v/f29///3997/1t67e3P/f25P/b+pvX+3p/7+1N7/e1N7f2pv3e2pvX83p+b+lN6fO1Nzf0pPzd1puTNnpubulJ6YM1Nyds5PzNl5OTHnpuTOnJ2YM/Nyd85PyNk5OTHn5+XsvJ2Rs3N2Zs7Pydl5OyVn5+3snJ2Ts3N2Vs7Py9k5Oy9n5+WsnJ2Xs3NyXs7OyVk5Oy9n5+ysnJ2Xs3NyXs4O21k5OS9n5+ysnB22s3JyVs6O2Vk5OS5n5eS8mB2Ts3J2Us6OyVE5Oy5m5ey8mB2Ts3J2Vs7MyXk5OSVm5eScmBiXM2JyVszOyzkxOS5m5OSsnJ2VM2JiVM7Iyxk5OStm5eSonJCVM3JyVM7Iyzk5MStn5OSonJAVMzJiVM7IyRkZMStmZMSonJCTM3JiVs7IiDE5KStmZMSsnJAT82JCVszKiDkxISdmZYScmJUR82JCXszKiHkxKSNmZYS8mJQR82JCXszKCFkxKSNnxYS8mJQRsmJSRs7KSVkxKSNnxaSsnJQRsmJSRs7KSVk5KSNl5aSslJSTknJSRs7KSVk5KSNl5aSknJWTknJSRkrKSUk5KSMF5aSklBWTknJSVgrKSUk5KyMl5aSklJSTknJSRkrKSUkpKCIlpaSsFJSTklJURkrKQUkpKSMl5aCslJSDklJSTEpKQUkpKAMlpaSolJSCklJWDkrKQVkpKQMlpayolJSgklJSBkpKWVApKQElpaQMlJSislJSBkpKSVgoK0ElJaQMlJSAoFBSAkpKSFgoKwFhJSQMlZSCoFBSAkpKSBgqKwFBoSQElJWA8FBSAoJKSQgqKwFhoSQElJWA0FBWAoJCSQgoKwEhoSQElJWCUFBWAkJCUQgIKQWhoSwEBJSiEFBWAkJCUQgIKQUhoCwEhISiEBBSAkJDUQgICUUhoKQEhIaiEBBQCkJCQAgIDUUhIKAEhISCEBBSCkJQSAkICUUhKKQEhKCQEBCSikJQSQkITQEhKCQFhaCQEhSaAkJQSAkKRSEhKCQFhaCSEhSKAkJQSAoKQSElKDQFhKCQFBCKQkJRSAoIQSUtIBQFhKKQFBCCCkJQSAoIQSEpIAQVpKISFACCSlBQCAoARSUpAAQVpKIQFACCSlAACApARSUoAAQVoCIQFICCSlAACCpARSEoAAQVoCIQFICKSlAACCpARSAoAAUVoCJQVICKAlABKCpARSEoAAUFoCJQVICKAlAACipERSAoABUFoCJUVICKQlAACgpARSioABUFoABUFIiKUFAhAgpARSioEBUhokBUFICKUVAhKkpEgaioEBUhoEJUlICCUVEhCkJAgagoAQUjoEIUlICCUVEACkJAhSg4AQWjoAAUhIAKUVACCkZAhSg4AQWjoAAUjIAKUVACKkZAASgIARWioAQUjIACUVACCkBBASgYAQWioAQUhIgCUBACCkRBCSgIAQWgoAQUhIICUDACCkBBASgIAQWgIAQUiIICURACCkBBgSgABQWgIAQUgIICURACCkBBiSgABQWiIAQUiIJCUQAKCkBBiSgQBYWiIEQUgIJCUSAKCkBBiSgABYWiAEQUgIJCUSAKCkRBiCgABYWiQFQUiIISUSAKCkUBiCgQBYWiQEQUiAJSUSAKCkWBiCgQBaSiQEQUiAIQUSAKCkWBiCgQBaCiQEQUigIRUSAqCEWBiCgQBSKiQEQUigMRUSAqBEWBiCgQBSKiQFQQigIRUSAqBEWBqCgQBSKiQFQIigIRUSAqBESBqCgUBQKiQFQIigIRUSAqBESBqDAUBQKiQFQIiAIRUSAKBESBqBAQBQKiQFQIiAIRMSAKBESBqBAQBSKiQFQIiAIRMSAKBESBqBAQBSJiQBQIiAIRISAKBESBKBAQBQJiQBQIiAIRISAKBESAKBAQBQJCQBQIiAARISAKBMSAKBAQBSJCABQIiAARIAAKBMQAKBAQBSJCABQIgAAQIAAKBMQAKBAAASBAABQIgAAQIAACAIAACBACAQBAAAQAgAAQIAACAIAACBAAASBAAAQAgAEQIAQCAIAACAAAAQBACAQAAAAQAAACAAAACAAAAQAACAQAAAAQAAACAAAACAAAAQAACAQAAAEQAAACAAAACAAAAQAACAQAAAEQAAQCAAAACAAAAAAAAAQAAAAQAAQAAAAACAACAAAAAAQAAAAAAAQAAAAACAAAAAAAAAQAAAAQAAACAAAACAAAACAAAAQAAAAQAAAAAAAACAAAAAAAAAQAAAAQAAAAAAAACAAAAAAAAAAAAAAQAAAAAAAACAAAACAAAAAAAAAQAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACBAAAAAAAIQIAAAQAgAAREoICAEpISIlhKSIlJCSElJCRkrKSSkpKS8l5KW9tJSX1tLyXlrLy3tpfT+v5+f9vLaf//Pzfn7ez//5eX///////f////////////////////////8=";

// Cached unit-sphere [x, y, z, ...] coordinates for all land dots (~5,074 points),
// decoded lazily once per page and shared across all Location widget instances.
let cachedLandPoints = null;

function getLandPoints() {
    if (cachedLandPoints) return cachedLandPoints;

    const binary = atob(LAND_BITSET_B64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    // First pass: count land bits so we allocate one exact Float32Array
    let count = 0;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
        if ((bytes[i >> 3] >> (i & 7)) & 1) count++;
    }

    const pts = new Float32Array(count * 3);
    let offset = 0;
    for (let i = 0; i < SAMPLE_COUNT; i++) {
        if (!((bytes[i >> 3] >> (i & 7)) & 1)) continue;
        const y = 1 - ((i + 0.5) / SAMPLE_COUNT) * 2;
        const r = Math.sqrt(1 - y * y);
        const theta = GOLDEN_ANGLE * i;
        pts[offset++] = Math.cos(theta) * r;
        pts[offset++] = y;
        pts[offset++] = Math.sin(theta) * r;
    }

    cachedLandPoints = pts;
    return pts;
}

/**
 * Parses a CSS rgb()/rgba() or #rgb/#rrggbb string into [r, g, b] (0..255).
 * @param {String} colorStr
 * @returns {[Number, Number, Number]}
 */
export function parseColorRgb(colorStr) {
    if (!colorStr) return [180, 180, 180];
    const str = colorStr.trim().toLowerCase();

    if (str.startsWith("rgb")) {
        const matches = str.match(/\d+/g);
        if (matches && matches.length >= 3) {
            return [
                parseInt(matches[0], 10),
                parseInt(matches[1], 10),
                parseInt(matches[2], 10),
            ];
        }
    } else {
        const hex = str.startsWith("#") ? str.slice(1) : str;
        if (hex.length === 3) {
            return [
                parseInt(hex[0] + hex[0], 16),
                parseInt(hex[1] + hex[1], 16),
                parseInt(hex[2] + hex[2], 16),
            ];
        }
        if (hex.length === 6) {
            return [
                parseInt(hex.slice(0, 2), 16),
                parseInt(hex.slice(2, 4), 16),
                parseInt(hex.slice(4, 6), 16),
            ];
        }
    }
    return [180, 180, 180];
}

/**
 * Draws a static 3D dotted globe onto a 2D canvas framed in the bottom-right corner
 * of the widget, rotated so (lat, lon) sits clearly in the visible top-left slice.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {Object} options
 * @param {Number} options.width CSS width of the widget
 * @param {Number} options.height CSS height of the widget
 * @param {Number} [options.dpr] device pixel ratio (capped at 2)
 * @param {Number} options.lat user latitude in degrees
 * @param {Number} options.lon user longitude in degrees
 * @param {[Number, Number, Number]} options.rgb base RGB (0..255)
 * @param {Boolean} options.isDark dark theme flag
 * @returns {{x: Number, y: Number, visible: Boolean}} normalized [0..1] marker position
 */
export function renderGlobe(canvas, { width, height, dpr = 1, lat = 20, lon = 20, rgb = [200, 200, 200], isDark = true }) {
    // Render at >=2x resolution so small dots and the sphere edge downscale cleanly
    // with smooth anti-aliasing even on 100%-scaled (dpr = 1) monitors.
    const pixelRatio = Math.min(Math.max(dpr, 2), 3);
    const cw = Math.max(1, Math.round(width * pixelRatio));
    const ch = Math.max(1, Math.round(height * pixelRatio));

    if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return { x: 0.55, y: 0.7, visible: false };

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Matches the original 170cqw corner framing (right: -55cqw, bottom: -80cqw)
    // while keeping the canvas strictly sized to the visible widget area.
    const size = Math.min(width, height);
    const cx = width * 0.70;
    const cy = height * 0.95;
    const radius = size * 0.68;

    const [r, g, b] = rgb;
    const rgbStr = `${r}, ${g}, ${b}`;

    // 1. Soft atmospheric outer limb glow
    const glowRadius = radius * 1.12;
    const outerGlow = ctx.createRadialGradient(cx, cy, radius * 0.88, cx, cy, glowRadius);
    outerGlow.addColorStop(0, `rgba(${rgbStr}, ${isDark ? 0.18 : 0.14})`);
    outerGlow.addColorStop(0.55, `rgba(${rgbStr}, ${isDark ? 0.06 : 0.04})`);
    outerGlow.addColorStop(1, `rgba(${rgbStr}, 0)`);
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowRadius, 0, TAU);
    ctx.fill();

    // 2. Sphere base shading + smooth Fresnel rim light
    const sphereFill = ctx.createRadialGradient(
        cx - radius * 0.22,
        cy - radius * 0.24,
        0,
        cx,
        cy,
        radius,
    );
    sphereFill.addColorStop(0, `rgba(${rgbStr}, ${isDark ? 0.20 : 0.15})`);
    sphereFill.addColorStop(0.35, `rgba(${rgbStr}, ${isDark ? 0.11 : 0.09})`);
    sphereFill.addColorStop(0.68, `rgba(${rgbStr}, 0.03)`);
    sphereFill.addColorStop(0.88, `rgba(${rgbStr}, ${isDark ? 0.08 : 0.07})`);
    sphereFill.addColorStop(0.96, `rgba(${rgbStr}, ${isDark ? 0.15 : 0.13})`);
    sphereFill.addColorStop(1, `rgba(${rgbStr}, ${isDark ? 0.24 : 0.20})`);
    ctx.fillStyle = sphereFill;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.fill();

    // 3. Orient sphere so (lat, lon) sits clearly inside the visible top-left slice
    //    with North upright.
    const phi0 = (Number(lat) || 0) * DEG_TO_RAD;
    const lam0 = (Number(lon) || 0) * DEG_TO_RAD;
    const yaw = -(lam0 + 0.28);
    const pitch = Math.max(-1.1, Math.min(1.1, phi0 - 0.36));

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosX = Math.cos(pitch);
    const sinX = Math.sin(pitch);

    // 4. Draw all visible front-hemisphere land dots in a single pass with a
    //    continuous spherical falloff (pow(z, 1.8)) — bright center, soft edges, zero banding.
    const pts = getLandPoints();
    const baseDotRadius = Math.max(0.65, radius * 0.0074);
    const pad = baseDotRadius * 2;
    const maxAlpha = isDark ? 1.0 : 0.94;
    const minAlpha = 0.08;

    const dotGradient = ctx.createRadialGradient(
        cx - radius * 0.12,
        cy - radius * 0.14,
        0,
        cx,
        cy,
        radius,
    );
    for (const stop of [0, 0.20, 0.38, 0.54, 0.68, 0.79, 0.88, 0.94, 0.98, 1]) {
        const z = Math.sqrt(Math.max(0, 1 - stop * stop));
        const alpha = minAlpha + (maxAlpha - minAlpha) * Math.pow(z, 1.8);
        dotGradient.addColorStop(stop, `rgba(${rgbStr}, ${alpha.toFixed(3)})`);
    }

    ctx.fillStyle = dotGradient;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 3) {
        const x = pts[i];
        const y = pts[i + 1];
        const z = pts[i + 2];

        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        if (z2 <= 0.03) continue;

        const px = cx + x1 * radius;
        const py = cy - y2 * radius;
        if (px < -pad || px > width + pad || py < -pad || py > height + pad) continue;

        const dotR = baseDotRadius * (0.72 + 0.28 * z2);
        ctx.moveTo(px + dotR, py);
        ctx.arc(px, py, dotR, 0, TAU);
    }
    ctx.fill();

    // 5. Project the user's marker coordinates with the exact same transform
    const mx = Math.cos(phi0) * Math.sin(lam0);
    const my = Math.sin(phi0);
    const mz = Math.cos(phi0) * Math.cos(lam0);
    const mx1 = mx * cosY + mz * sinY;
    const mz1 = -mx * sinY + mz * cosY;
    const my2 = my * cosX - mz1 * sinX;
    const mz2 = my * sinX + mz1 * cosX;

    return {
        x: (cx + mx1 * radius) / width,
        y: (cy - my2 * radius) / height,
        visible: mz2 > 0,
    };
}
