import * as THREE from 'three';

/** Canvas side in pixels. Every pattern tiles seamlessly at this size. */
export const SIZE = 1024;

export type Rand = () => number;

/** Deterministic PRNG so each floor looks the same on every visit. */
export function mulberry32(seed: number): Rand {
    let a = seed;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Same hue, lightness moved by `amount` (-1..1), measured in sRGB as the eye
 * sees it (three.js would otherwise work in linear space, where a small step
 * on a dark colour swings from black to twice as bright).
 */
export function shade(hex: string, amount: number): string {
    const c = new THREE.Color(hex);
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl, THREE.SRGBColorSpace);
    c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amount)), THREE.SRGBColorSpace);
    return `#${c.getHexString()}`;
}

/** Linear mix of two hex colours, t in 0..1. */
export function mix(a: string, b: string, t: number): string {
    const c = new THREE.Color(a).lerp(new THREE.Color(b), t);
    return `#${c.getHexString()}`;
}

/** `#rrggbb` plus alpha, for canvas fill and stroke styles. */
export function rgba(hex: string, alpha: number): string {
    const c = new THREE.Color(hex);
    return `rgba(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}, ${alpha})`;
}

/**
 * Runs `draw` at (x, y) and again shifted by one canvas size wherever the
 * shape of radius `reach` would cross an edge, so it wraps around seamlessly.
 */
export function drawWrapped(x: number, y: number, reach: number, draw: (x: number, y: number) => void): void {
    const xs = [x];
    const ys = [y];
    if (x < reach) xs.push(x + SIZE);
    if (x > SIZE - reach) xs.push(x - SIZE);
    if (y < reach) ys.push(y + SIZE);
    if (y > SIZE - reach) ys.push(y - SIZE);
    for (const px of xs) for (const py of ys) draw(px, py);
}

/** Dark speckles of dirt, wrapped at the edges. */
export function addGrime(ctx: CanvasRenderingContext2D, rand: Rand, count: number, color: string, maxAlpha: number): void {
    for (let i = 0; i < count; i++) {
        const r = 1 + rand() * 3;
        ctx.fillStyle = rgba(color, 0.04 + rand() * maxAlpha);
        drawWrapped(rand() * SIZE, rand() * SIZE, r, (x, y) => {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        });
    }
}

/** Short curved shoe scuffs, wrapped at the edges. */
export function addScuffs(ctx: CanvasRenderingContext2D, rand: Rand, count: number, color: string): void {
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
        const len = 10 + rand() * 40;
        const angle = rand() * Math.PI * 2;
        ctx.strokeStyle = rgba(color, 0.06 + rand() * 0.14);
        ctx.lineWidth = 1 + rand() * 2.5;
        drawWrapped(rand() * SIZE, rand() * SIZE, len, (x, y) => {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(
                x + Math.cos(angle + 0.6) * len * 0.5, y + Math.sin(angle + 0.6) * len * 0.5,
                x + Math.cos(angle) * len, y + Math.sin(angle) * len
            );
            ctx.stroke();
        });
    }
}

/** Per-pixel brightness noise (carpet fibre, stone grain). Seamless by nature. */
export function addPixelNoise(ctx: CanvasRenderingContext2D, rand: Rand, amount: number): void {
    const image = ctx.getImageData(0, 0, SIZE, SIZE);
    const data = image.data;
    for (let i = 0; i < data.length; i += 4) {
        const n = (rand() - 0.5) * amount;
        data[i] = Math.max(0, Math.min(255, data[i] + n));
        data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
        data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
    }
    ctx.putImageData(image, 0, 0);
}

/** Lines on a 45° lattice of the given spacing; seamless when spacing divides SIZE. */
export function strokeDiagonalLattice(ctx: CanvasRenderingContext2D, spacing: number): void {
    ctx.beginPath();
    for (let k = -SIZE; k <= SIZE * 2; k += spacing) {
        ctx.moveTo(k, 0);
        ctx.lineTo(k + SIZE, SIZE);
        ctx.moveTo(k, 0);
        ctx.lineTo(k - SIZE, SIZE);
    }
    ctx.stroke();
}

export function createFloorCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    return { canvas, ctx };
}

export function canvasToTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
}
