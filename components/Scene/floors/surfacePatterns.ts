import {
    SIZE, addGrime, addPixelNoise, addScuffs, drawWrapped, mix, rgba, shade, strokeDiagonalLattice, type Rand,
} from './floorCanvas';
import type { FloorColors } from './tilePatterns';

type Ctx = CanvasRenderingContext2D;

/** Amber: a 70s den's walnut boards (base and accent = plank tones, line = joints). */
export function drawWoodPlanks(ctx: Ctx, rand: Rand, c: FloorColors): void {
    const rows = 16;
    const rowH = SIZE / rows;
    for (let r = 0; r < rows; r++) {
        const y = r * rowH;
        // Plank lengths that add up to the canvas width, with a random start offset
        let x = -rand() * SIZE * 0.4;
        while (x < SIZE) {
            const len = SIZE * (0.22 + rand() * 0.3);
            const tone = mix(c.base, c.accent, rand());
            ctx.fillStyle = tone;
            drawWrapped(x + len / 2, y, len, (px) => ctx.fillRect(px - len / 2, y, len, rowH));
            // Grain: thin wavy streaks along the plank
            for (let g = 0; g < 7; g++) {
                const gy = y + 2 + rand() * (rowH - 4);
                const amp = 0.6 + rand() * 1.6;
                const phase = rand() * Math.PI * 2;
                ctx.strokeStyle = rgba(rand() < 0.5 ? shade(tone, -0.08) : shade(tone, 0.06), 0.35 + rand() * 0.35);
                ctx.lineWidth = 0.6 + rand();
                drawWrapped(x + len / 2, gy, len, (px) => {
                    const startX = px - len / 2;
                    ctx.beginPath();
                    for (let s = 0; s <= len; s += 8) {
                        const py = gy + Math.sin(phase + s * 0.02) * amp;
                        if (s === 0) ctx.moveTo(startX + s, py);
                        else ctx.lineTo(startX + s, py);
                    }
                    ctx.stroke();
                });
            }
            // End joint
            ctx.fillStyle = c.line;
            drawWrapped(x, y, 2, (px) => ctx.fillRect(px - 1, y, 2, rowH));
            x += len;
        }
        // Long seam between rows
        ctx.fillStyle = c.line;
        ctx.fillRect(0, y, SIZE, 2);
    }
    addGrime(ctx, rand, 500, '#0a0502', 0.1);
    addScuffs(ctx, rand, 90, '#0a0502');
}

/** Cyan/magenta: arcade carpet, confetti of neon shapes on a navy pile. */
export function drawArcadeCarpet(ctx: Ctx, rand: Rand, c: FloorColors): void {
    ctx.fillStyle = c.base;
    ctx.fillRect(0, 0, SIZE, SIZE);
    const inks = [c.accent, c.line, c.glow ?? '#f2e14c'];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 170; i++) {
        const ink = inks[Math.floor(rand() * inks.length)];
        const size = 10 + rand() * 22;
        const angle = rand() * Math.PI * 2;
        const kind = Math.floor(rand() * 4);
        ctx.strokeStyle = rgba(ink, 0.85);
        ctx.fillStyle = rgba(ink, 0.85);
        ctx.lineWidth = 3;
        drawWrapped(rand() * SIZE, rand() * SIZE, size * 1.5, (x, y) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);
            ctx.beginPath();
            if (kind === 0) {
                // Squiggle
                ctx.moveTo(-size, 0);
                for (let s = -size; s <= size; s += 4) ctx.lineTo(s, Math.sin(s * 0.35) * size * 0.25);
                ctx.stroke();
            } else if (kind === 1) {
                // Open triangle
                ctx.moveTo(0, -size * 0.6);
                ctx.lineTo(size * 0.55, size * 0.4);
                ctx.lineTo(-size * 0.55, size * 0.4);
                ctx.closePath();
                ctx.stroke();
            } else if (kind === 2) {
                // Ring
                ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2);
                ctx.stroke();
            } else {
                // Zigzag bolt
                ctx.moveTo(-size, -size * 0.2);
                ctx.lineTo(-size * 0.3, size * 0.2);
                ctx.lineTo(size * 0.3, -size * 0.2);
                ctx.lineTo(size, size * 0.2);
                ctx.stroke();
            }
            ctx.restore();
        });
    }
    // Tiny dots between the shapes
    for (let i = 0; i < 900; i++) {
        ctx.fillStyle = rgba(inks[Math.floor(rand() * inks.length)], 0.6);
        const r = 1.5 + rand() * 2;
        drawWrapped(rand() * SIZE, rand() * SIZE, r, (x, y) => {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        });
    }
    addPixelNoise(ctx, rand, 34);
    addGrime(ctx, rand, 400, '#000000', 0.12);
}

/** Gold: polished black marble with art-deco gold inlay on a diamond lattice. */
export function drawDecoMarble(ctx: Ctx, rand: Rand, c: FloorColors): void {
    ctx.fillStyle = c.base;
    ctx.fillRect(0, 0, SIZE, SIZE);
    // Veins: wandering soft lines
    for (let i = 0; i < 46; i++) {
        let x = rand() * SIZE;
        let y = rand() * SIZE;
        let angle = rand() * Math.PI * 2;
        // Mostly soft grey veins, a few thin bright ones
        const isBright = rand() < 0.25;
        ctx.strokeStyle = isBright ? rgba(mix(c.accent, '#ffffff', 0.5), 0.55) : rgba(c.accent, 0.45 + rand() * 0.45);
        ctx.lineWidth = isBright ? 1.4 : 2 + rand() * 4;
        for (let s = 0; s < 40; s++) {
            const nx = x + Math.cos(angle) * 12;
            const ny = y + Math.sin(angle) * 12;
            const ox = x;
            const oy = y;
            drawWrapped(ox, oy, 14, (px, py) => {
                ctx.beginPath();
                ctx.moveTo(px, py);
                ctx.lineTo(px + (nx - ox), py + (ny - oy));
                ctx.stroke();
            });
            x = (nx + SIZE) % SIZE;
            y = (ny + SIZE) % SIZE;
            angle += (rand() - 0.5) * 0.7;
        }
    }
    addPixelNoise(ctx, rand, 10);
    // Gold inlay: double lines on a 256px diamond lattice, studs on the crossings
    ctx.strokeStyle = rgba(c.line, 0.85);
    ctx.lineWidth = 3;
    strokeDiagonalLattice(ctx, 256);
    ctx.save();
    ctx.translate(9, 0);
    ctx.strokeStyle = rgba(c.line, 0.35);
    ctx.lineWidth = 1;
    strokeDiagonalLattice(ctx, 256);
    ctx.restore();
    for (let y = 0; y <= SIZE; y += 128) {
        for (let x = (y / 128) % 2 === 0 ? 0 : 128; x <= SIZE; x += 256) {
            ctx.fillStyle = c.line;
            ctx.beginPath();
            ctx.moveTo(x, y - 9);
            ctx.lineTo(x + 9, y);
            ctx.lineTo(x, y + 9);
            ctx.lineTo(x - 9, y);
            ctx.closePath();
            ctx.fill();
        }
    }
    addGrime(ctx, rand, 250, '#000000', 0.08);
}

/** Holo: diamond-plate steel with an iridescent oil-slick sheen. */
export function drawHoloPlate(ctx: Ctx, rand: Rand, c: FloorColors): void {
    ctx.fillStyle = c.base;
    ctx.fillRect(0, 0, SIZE, SIZE);
    // Brushed metal
    addPixelNoise(ctx, rand, 18);
    const pitch = 64;
    for (let y = 0; y < SIZE; y += pitch) {
        for (let x = 0; x < SIZE; x += pitch) {
            const cx = x + pitch / 2;
            const cy = y + pitch / 2;
            const angle = ((x + y) / pitch) % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(angle);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.beginPath();
            ctx.ellipse(2, 2, pitch * 0.36, pitch * 0.09, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = c.accent;
            ctx.beginPath();
            ctx.ellipse(0, 0, pitch * 0.36, pitch * 0.09, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
            ctx.beginPath();
            ctx.ellipse(-1, -1.5, pitch * 0.3, pitch * 0.035, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
    // Iridescence: hue drifting along the diagonal, two cycles per tile (seamless)
    const image = ctx.getImageData(0, 0, SIZE, SIZE);
    const data = image.data;
    const tintA = hexToRgb(c.line);
    const tintB = hexToRgb(c.glow ?? '#00ffff');
    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
            const i = (y * SIZE + x) * 4;
            const t = 0.5 + 0.5 * Math.sin(((x + y) / SIZE) * Math.PI * 4);
            const strength = 0.22;
            data[i] = data[i] * (1 - strength) + (tintA[0] * t + tintB[0] * (1 - t)) * strength * (data[i] / 255 + 0.35);
            data[i + 1] = data[i + 1] * (1 - strength) + (tintA[1] * t + tintB[1] * (1 - t)) * strength * (data[i + 1] / 255 + 0.35);
            data[i + 2] = data[i + 2] * (1 - strength) + (tintA[2] * t + tintB[2] * (1 - t)) * strength * (data[i + 2] / 255 + 0.35);
        }
    }
    ctx.putImageData(image, 0, 0);
    addScuffs(ctx, rand, 70, '#000000');
}

/** Velvet: lounge carpet, plum pile with a gold diamond lattice and small medallions. */
export function drawVelvetCarpet(ctx: Ctx, rand: Rand, c: FloorColors): void {
    ctx.fillStyle = c.base;
    ctx.fillRect(0, 0, SIZE, SIZE);
    // Lighter inner diamonds for a woven, two-tone look
    ctx.fillStyle = rgba(c.accent, 0.55);
    for (let y = 0; y <= SIZE; y += 128) {
        for (let x = (y / 128) % 2 === 0 ? 0 : 128; x <= SIZE; x += 256) {
            drawWrapped(x + 128, y, 80, (px, py) => {
                ctx.beginPath();
                ctx.moveTo(px, py - 70);
                ctx.lineTo(px + 70, py);
                ctx.lineTo(px, py + 70);
                ctx.lineTo(px - 70, py);
                ctx.closePath();
                ctx.fill();
            });
        }
    }
    ctx.strokeStyle = rgba(c.line, 0.7);
    ctx.lineWidth = 2.5;
    strokeDiagonalLattice(ctx, 256);
    // Four-petal medallions at the diamond centres
    for (let y = 0; y <= SIZE; y += 128) {
        for (let x = (y / 128) % 2 === 0 ? 0 : 128; x <= SIZE; x += 256) {
            drawWrapped(x + 128, y, 24, (px, py) => {
                ctx.fillStyle = rgba(c.line, 0.8);
                for (let p = 0; p < 4; p++) {
                    const a = (p * Math.PI) / 2;
                    ctx.beginPath();
                    ctx.ellipse(px + Math.cos(a) * 9, py + Math.sin(a) * 9, 9, 4, a, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = rgba(mix(c.line, '#ffffff', 0.3), 0.9);
                ctx.beginPath();
                ctx.arc(px, py, 3.5, 0, Math.PI * 2);
                ctx.fill();
            });
        }
    }
    addPixelNoise(ctx, rand, 40);
    addGrime(ctx, rand, 300, '#000000', 0.1);
}

function hexToRgb(hex: string): [number, number, number] {
    const value = parseInt(hex.replace('#', ''), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}
