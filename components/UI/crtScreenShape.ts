/**
 * CPU port of the screen shape used by the room's CRT shader
 * (components/Effects/CRTOverlay.tsx): barrel curvature, rounded corners and
 * vignette. HTML screens (loader, orientation warning) draw this as a dark
 * overlay so their edges match the 3D room exactly.
 */

/** Rendered small and stretched by CSS: the shape is smooth, so this is plenty. */
const SHAPE_WIDTH = 320;

function smoothstep(edge0: number, edge1: number, x: number): number {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
}

/** Same as `curve()` in the shader. */
function curve(u: number, v: number, intensity: number): [number, number] {
    const x = (u - 0.5) * 2;
    const y = (v - 0.5) * 2;
    const ox = Math.abs(y) / intensity;
    const oy = Math.abs(x) / intensity;
    return [(x + x * ox * ox) * 0.5 + 0.5, (y + y * oy * oy) * 0.5 + 0.5];
}

/** How much of the screen shows through at (u, v): 0 = bezel, 1 = fully lit. */
function screenLight(u: number, v: number, intensity: number, vignetteStrength: number): number {
    const [x, y] = curve(u, v, intensity);
    if (x < 0 || x > 1 || y < 0 || y > 1) return 0;

    const edge = x * y * (1 - x) * (1 - y);
    const corners = smoothstep(0, 0.02, edge * 50);
    if (corners < 0.1) return 0;

    return Math.min(1, Math.max(0, Math.pow(edge * 16, vignetteStrength)));
}

/** Paints the bezel + vignette overlay (black with varying alpha) into `canvas`. */
export function paintCrtShape(
    canvas: HTMLCanvasElement,
    aspect: number,
    curveIntensity: number,
    vignetteStrength: number
): void {
    const width = SHAPE_WIDTH;
    const height = Math.max(1, Math.round(SHAPE_WIDTH / Math.max(0.1, aspect)));
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const image = ctx.createImageData(width, height);
    const { data } = image;
    for (let py = 0; py < height; py++) {
        const v = 1 - (py + 0.5) / height;
        for (let px = 0; px < width; px++) {
            const light = screenLight((px + 0.5) / width, v, curveIntensity, vignetteStrength);
            data[(py * width + px) * 4 + 3] = Math.round((1 - light) * 255);
        }
    }
    ctx.putImageData(image, 0, 0);
}
