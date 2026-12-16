// About Me figures: one per paragraph, each illustrating what that paragraph
// says. Same visual language as the rest of the TV: three red/green/blue
// channels offset sideways (chromatic aberration) with XOR overlaps.
// All functions expect the context translated to the screen centre.
import { drawXORLayer, project3D } from './AboutMeHelpers';

type PathDrawer = (oCtx: CanvasRenderingContext2D) => void;

const CHANNELS: ReadonlyArray<{ color: string; offsetX: number }> = [
    { color: '#ff0000', offsetX: -1.5 },
    { color: '#00ff00', offsetX: 0 },
    { color: '#0000ff', offsetX: 1.5 },
];

/** Figures sit in the area above the text box, sized like the original figures. */
const FIGURE_CENTER_Y = 80;
const FIGURE_SCALE = 1.45;

function drawRgbXor(ctx: CanvasRenderingContext2D, alphaScale: number, draw: PathDrawer): void {
    ctx.save();
    ctx.translate(0, FIGURE_CENTER_Y);
    // The TV canvas is drawn with Y flipped; flip back so figures are authored y-down.
    ctx.scale(FIGURE_SCALE, -FIGURE_SCALE);
    const masterAlpha = ctx.globalAlpha;
    ctx.globalCompositeOperation = 'screen';
    for (const channel of CHANNELS) {
        drawXORLayer(ctx, masterAlpha * alphaScale, channel.color, channel.offsetX, 0, () => undefined, draw);
    }
    ctx.restore();
}

type Point3 = readonly [number, number, number];

function polygon3D(oCtx: CanvasRenderingContext2D, points: readonly Point3[], rotX: number, rotY: number): void {
    points.forEach(([x, y, z], i) => {
        const p = project3D(x, y, z, rotX, rotY, 0);
        if (i === 0) oCtx.moveTo(p.px, p.py);
        else oCtx.lineTo(p.px, p.py);
    });
    oCtx.closePath();
}

/** Axis-aligned rectangle on a plane of constant z. */
function rectZ(x: number, y: number, w: number, h: number, z: number): Point3[] {
    return [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]];
}

/** Axis-aligned rectangle on a plane of constant y (a horizontal slab). */
function rectY(x: number, z: number, w: number, d: number, y: number): Point3[] {
    return [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d]];
}

// 1. The journey: a fanned deck of browser windows (120+ sites built).
export function drawSiteDeck(ctx: CanvasRenderingContext2D, time: number): void {
    const WINDOWS = 4;
    const W = 96;
    const H = 66;
    const rotY = Math.sin(time * 0.4) * 0.5;
    const rotX = -0.15;
    // The deck slowly fans open and closes again.
    const spread = 26 + Math.sin(time * 0.8) * 12;

    drawRgbXor(ctx, 0.8, (oCtx) => {
        for (let i = 0; i < WINDOWS; i++) {
            const z = (i - (WINDOWS - 1) / 2) * spread;
            const x = -W / 2 + (i - (WINDOWS - 1) / 2) * 24;
            const y = -H / 2 - (i - (WINDOWS - 1) / 2) * 15;
            oCtx.beginPath();
            // Window frame with the page area cut out (evenodd).
            polygon3D(oCtx, rectZ(x, y, W, H, z), rotX, rotY);
            polygon3D(oCtx, rectZ(x + 5, y + 16, W - 10, H - 21, z), rotX, rotY);
            // Title-bar dots.
            for (let d = 0; d < 3; d++) {
                polygon3D(oCtx, rectZ(x + 7 + d * 9, y + 5, 5, 5, z), rotX, rotY);
            }
            // Page blocks: a hero and two content lines, filled inside the cut-out.
            polygon3D(oCtx, rectZ(x + 12, y + 24, W - 24, 22, z), rotX, rotY);
            polygon3D(oCtx, rectZ(x + 12, y + 52, (W - 24) * 0.7, 6, z), rotX, rotY);
            polygon3D(oCtx, rectZ(x + 12, y + 63, (W - 24) * 0.45, 6, z), rotX, rotY);
            oCtx.fill('evenodd');
        }
    });
}

// 2. The foundation: the full stack, server rack up to the screen, with data
// packets travelling up through every layer.
export function drawStackLayers(ctx: CanvasRenderingContext2D, time: number): void {
    const LAYERS = 4;
    const SIZE = 110;
    const GAP = 34;
    const rotX = 0.95;
    const rotY = Math.PI / 4 + Math.sin(time * 0.3) * 0.35;

    drawRgbXor(ctx, 0.85, (oCtx) => {
        for (let layer = 0; layer < LAYERS; layer++) {
            // Bottom layer is drawn lowest on screen (positive y is down here).
            const y = (LAYERS - 1 - layer - (LAYERS - 1) / 2) * GAP;
            const half = SIZE / 2;
            oCtx.beginPath();
            polygon3D(oCtx, rectY(-half, -half, SIZE, SIZE, y), rotX, rotY);
            if (layer === 0) {
                // Server: rack slots.
                for (let s = 0; s < 4; s++) {
                    polygon3D(oCtx, rectY(-half + 10, -half + 10 + s * 24, SIZE - 20, 12, y), rotX, rotY);
                }
            } else if (layer === LAYERS - 1) {
                // Screen: a frame around the viewport.
                polygon3D(oCtx, rectY(-half + 10, -half + 10, SIZE - 20, SIZE - 20, y), rotX, rotY);
            } else {
                // Database / API: a grid of cells.
                for (let gx = 0; gx < 3; gx++) {
                    for (let gz = 0; gz < 3; gz++) {
                        polygon3D(oCtx, rectY(-half + 10 + gx * 32, -half + 10 + gz * 32, 26, 26, y), rotX, rotY);
                    }
                }
            }
            oCtx.fill('evenodd');
        }

        // Data packets rising from the server to the screen.
        const PACKETS = 5;
        const bottom = ((LAYERS - 1) / 2) * GAP;
        const travel = (LAYERS - 1) * GAP;
        for (let p = 0; p < PACKETS; p++) {
            const phase = (time * 0.45 + p / PACKETS) % 1;
            const y = bottom - phase * travel;
            const px = Math.sin(p * 2.1) * 30;
            const pz = Math.cos(p * 1.7) * 30;
            oCtx.beginPath();
            polygon3D(oCtx, rectY(px - 6, pz - 6, 12, 12, y), rotX, rotY);
            oCtx.fill('evenodd');
        }
    });
}

// 3. Versatility: a core (you) orchestrating tools and AI agents on tilted
// orbits, each linked back to the core.
export function drawAgentNetwork(ctx: CanvasRenderingContext2D, time: number): void {
    const NODES = 7;
    const ORBIT = 92;
    const rotX = 0.45 + Math.sin(time * 0.25) * 0.15;
    const rotY = time * 0.2;

    drawRgbXor(ctx, 0.85, (oCtx) => {
        const core = project3D(0, 0, 0, rotX, rotY, 0);
        const nodes = Array.from({ length: NODES }, (_, i) => {
            const angle = time * 0.6 + (i / NODES) * Math.PI * 2;
            const tilt = (i % 3 - 1) * 0.5;
            const x = Math.cos(angle) * ORBIT;
            const z = Math.sin(angle) * ORBIT;
            return project3D(x, Math.sin(angle) * ORBIT * tilt * 0.6, z, rotX, rotY, 0);
        });

        // Links from the core to every node.
        oCtx.lineWidth = 3;
        oCtx.beginPath();
        for (const node of nodes) {
            oCtx.moveTo(core.px, core.py);
            oCtx.lineTo(node.px, node.py);
        }
        oCtx.stroke();

        // Core: a hexagon with a pulsing inner hexagon.
        const pulse = 0.55 + Math.sin(time * 2.4) * 0.15;
        oCtx.beginPath();
        for (const radius of [34, 34 * pulse]) {
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2 + time * 0.3;
                const x = core.px + Math.cos(a) * radius;
                const y = core.py + Math.sin(a) * radius;
                if (k === 0) oCtx.moveTo(x, y);
                else oCtx.lineTo(x, y);
            }
            oCtx.closePath();
        }
        oCtx.fill('evenodd');

        // Nodes: rings that pulse when a "message" reaches them.
        oCtx.beginPath();
        nodes.forEach((node, i) => {
            const r = (12 + Math.max(0, Math.sin(time * 1.8 - i)) * 6) * node.scale;
            oCtx.moveTo(node.px + r, node.py);
            oCtx.arc(node.px, node.py, r, 0, Math.PI * 2);
            oCtx.moveTo(node.px + r * 0.45, node.py);
            oCtx.arc(node.px, node.py, r * 0.45, 0, Math.PI * 2);
        });
        oCtx.fill('evenodd');
    });
}

// 4. The creative side: a spectrum analyser bouncing to a beat, with its
// reflection on the floor, slowly turning in 3D.
export function drawSpectrum(ctx: CanvasRenderingContext2D, time: number): void {
    const COLS = 11;
    const BAR = 14;
    const STEP = 20;
    const FLOOR = 30;
    const rotX = 0.25;
    const rotY = Math.sin(time * 0.3) * 0.5;
    const beat = Math.pow(Math.max(0, Math.sin(time * Math.PI * 2 * 0.9)), 6);

    drawRgbXor(ctx, 0.9, (oCtx) => {
        oCtx.beginPath();
        for (let col = 0; col < COLS; col++) {
            const x = (col - (COLS - 1) / 2) * STEP - BAR / 2;
            // Lower frequencies (left) swing harder, like a real mix.
            const low = 1 - col / COLS;
            const level =
                0.4 +
                0.25 * Math.sin(time * 3.1 + col * 0.8) +
                0.15 * Math.sin(time * 5.3 + col * 1.9) +
                0.5 * beat * low;
            const height = 14 + Math.max(0, level) * 80;
            polygon3D(oCtx, rectZ(x, FLOOR - height, BAR, height, 0), rotX, rotY);
            // Peak marker floating above the bar.
            polygon3D(oCtx, rectZ(x, FLOOR - height - 9, BAR, 3, 0), rotX, rotY);
            // Short reflection under the floor line.
            polygon3D(oCtx, rectZ(x, FLOOR + 6, BAR, height * 0.25, 0), rotX, rotY);
        }
        oCtx.fill('evenodd');
    });
}

// 5. The business: results that grow. Bars rise one after another, a trend
// line connects them and an arrow marks the climb; then the cycle restarts.
export function drawGrowthChart(ctx: CanvasRenderingContext2D, time: number): void {
    const BARS = 6;
    const BAR_W = 22;
    const STEP = 32;
    const BASE = 60;
    const CYCLE = 5;
    const rotX = -0.1;
    const rotY = Math.sin(time * 0.35) * 0.4;
    const progress = (time % CYCLE) / CYCLE;

    const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    const heights = Array.from({ length: BARS }, (_, i) => {
        const target = 30 + i * 22 + (i % 2) * 8;
        const start = i * 0.09;
        return target * easeOut((progress - start) / 0.25);
    });

    drawRgbXor(ctx, 0.85, (oCtx) => {
        const left = -((BARS - 1) * STEP) / 2;

        // Bars with a hollow centre, sitting on a baseline.
        oCtx.beginPath();
        polygon3D(oCtx, rectZ(left - BAR_W, BASE, (BARS - 1) * STEP + BAR_W * 2, 4, 0), rotX, rotY);
        heights.forEach((h, i) => {
            if (h < 1) return;
            const x = left + i * STEP - BAR_W / 2;
            polygon3D(oCtx, rectZ(x, BASE - h, BAR_W, h, 0), rotX, rotY);
            if (h > 12) polygon3D(oCtx, rectZ(x + 5, BASE - h + 5, BAR_W - 10, h - 10, 0), rotX, rotY);
        });
        oCtx.fill('evenodd');

        // Trend line over the bar tops, in front of the bars.
        const tops = heights.map((h, i) => project3D(left + i * STEP, BASE - h - 14, -20, rotX, rotY, 0));
        const visible = tops.filter((_, i) => heights[i] > 1);
        if (visible.length < 2) return;
        oCtx.lineWidth = 4;
        oCtx.beginPath();
        visible.forEach((p, i) => {
            if (i === 0) oCtx.moveTo(p.px, p.py);
            else oCtx.lineTo(p.px, p.py);
        });
        oCtx.stroke();

        // Arrow head at the newest point.
        const tip = visible[visible.length - 1];
        const prev = visible[visible.length - 2];
        const angle = Math.atan2(tip.py - prev.py, tip.px - prev.px);
        const size = 14;
        oCtx.beginPath();
        oCtx.moveTo(tip.px + Math.cos(angle) * size, tip.py + Math.sin(angle) * size);
        oCtx.lineTo(tip.px + Math.cos(angle + 2.4) * size, tip.py + Math.sin(angle + 2.4) * size);
        oCtx.lineTo(tip.px + Math.cos(angle - 2.4) * size, tip.py + Math.sin(angle - 2.4) * size);
        oCtx.closePath();
        oCtx.fill();
    });
}
