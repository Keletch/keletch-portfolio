import { SIZE, addGrime, addScuffs, drawWrapped, mix, rgba, shade, type Rand } from './floorCanvas';

/** Up to four colours per floor; what each one paints depends on the pattern. */
export interface FloorColors {
    base: string;
    accent: string;
    line: string;
    glow?: string;
}

type Ctx = CanvasRenderingContext2D;

function strokeGrid(ctx: Ctx, cells: number, color: string, width: number): void {
    const step = SIZE / cells;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i <= cells; i++) {
        ctx.moveTo(i * step, 0);
        ctx.lineTo(i * step, SIZE);
        ctx.moveTo(0, i * step);
        ctx.lineTo(SIZE, i * step);
    }
    ctx.stroke();
}

/** Main theme: worn 80s checker linoleum (base = dark tile, accent = light tile, line = grout). */
export function drawChecker(ctx: Ctx, rand: Rand, c: FloorColors): void {
    const cells = 8;
    const tile = SIZE / cells;
    for (let ty = 0; ty < cells; ty++) {
        for (let tx = 0; tx < cells; tx++) {
            ctx.fillStyle = shade((tx + ty) % 2 === 0 ? c.base : c.accent, (rand() - 0.5) * 0.05);
            ctx.fillRect(tx * tile, ty * tile, tile, tile);
            const g = ctx.createRadialGradient(
                tx * tile + tile * rand(), ty * tile + tile * rand(), tile * 0.1,
                tx * tile + tile / 2, ty * tile + tile / 2, tile * 0.8
            );
            g.addColorStop(0, 'rgba(255, 245, 225, 0.05)');
            g.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
            ctx.fillStyle = g;
            ctx.fillRect(tx * tile, ty * tile, tile, tile);
        }
    }
    addGrime(ctx, rand, 900, '#140e08', 0.12);
    addScuffs(ctx, rand, 140, '#0a0806');
    strokeGrid(ctx, cells, c.line, 3);
}

/** Terminal: lab rubber tiles with raised coin studs. */
export function drawRubberStuds(ctx: Ctx, rand: Rand, c: FloorColors): void {
    const cells = 4;
    const tile = SIZE / cells;
    const studsPerTile = 6;
    const pitch = tile / studsPerTile;
    const r = pitch * 0.3;
    for (let ty = 0; ty < cells; ty++) {
        for (let tx = 0; tx < cells; tx++) {
            ctx.fillStyle = shade(c.base, (rand() - 0.5) * 0.03);
            ctx.fillRect(tx * tile, ty * tile, tile, tile);
            for (let sy = 0; sy < studsPerTile; sy++) {
                for (let sx = 0; sx < studsPerTile; sx++) {
                    const x = tx * tile + (sx + 0.5) * pitch;
                    const y = ty * tile + (sy + 0.5) * pitch;
                    // Shadow below-right, lit rim above-left, flat top
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
                    ctx.beginPath();
                    ctx.arc(x + 1.5, y + 1.5, r, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = shade(c.accent, 0.05);
                    ctx.beginPath();
                    ctx.arc(x - 0.8, y - 0.8, r, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = c.accent;
                    ctx.beginPath();
                    ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }
    addGrime(ctx, rand, 500, '#000000', 0.15);
    addScuffs(ctx, rand, 60, '#000000');
    strokeGrid(ctx, cells, c.line, 4);
}

/** Moves a horizontal band of the canvas sideways, wrapping it around. */
function shiftBand(ctx: Ctx, y: number, height: number, dx: number): void {
    const band = ctx.getImageData(0, y, SIZE, height);
    ctx.putImageData(band, dx, y);
    ctx.putImageData(band, dx - SIZE * Math.sign(dx), y);
}

/** Glitch: black and blood-red tiles whose rows slipped sideways like a torn signal. */
export function drawGlitchTiles(ctx: Ctx, rand: Rand, c: FloorColors): void {
    const cells = 16;
    const tile = SIZE / cells;
    for (let ty = 0; ty < cells; ty++) {
        for (let tx = 0; tx < cells; tx++) {
            const isAccent = (tx + ty) % 2 === 0;
            ctx.fillStyle = shade(isAccent ? c.accent : c.base, (rand() - 0.5) * 0.06);
            ctx.fillRect(tx * tile, ty * tile, tile, tile);
        }
    }
    strokeGrid(ctx, cells, rgba(c.line, 0.18), 2);
    addGrime(ctx, rand, 600, '#000000', 0.2);

    // Torn bands, each with a red/cyan fringe on its edge
    const bands = 9;
    for (let i = 0; i < bands; i++) {
        const y = Math.floor(rand() * (SIZE - 40));
        const h = 4 + Math.floor(rand() * 34);
        const dx = Math.round((rand() - 0.5) * 120) || 12;
        shiftBand(ctx, y, h, dx);
        ctx.fillStyle = rgba(c.line, 0.35);
        ctx.fillRect(0, y, SIZE, 1);
        ctx.fillStyle = rgba(c.glow ?? '#00ffff', 0.18);
        ctx.fillRect(0, y + h - 1, SIZE, 1);
    }
    // A few dead-pixel blocks
    for (let i = 0; i < 26; i++) {
        const w = 6 + rand() * 30;
        const h = 2 + rand() * 6;
        ctx.fillStyle = rgba(rand() < 0.7 ? c.line : '#ffffff', 0.12 + rand() * 0.2);
        drawWrapped(rand() * SIZE, rand() * SIZE, w, (x, y) => ctx.fillRect(x, y, w, h));
    }
}

/** Noir: 1940s octagon-and-dot mosaic (base = octagon, accent = dot, line = grout). */
export function drawOctagonMosaic(ctx: Ctx, rand: Rand, c: FloorColors): void {
    const cells = 8;
    const tile = SIZE / cells;
    const cut = tile * 0.29;
    ctx.fillStyle = c.accent;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.lineWidth = 3;
    ctx.strokeStyle = c.line;
    for (let ty = 0; ty < cells; ty++) {
        for (let tx = 0; tx < cells; tx++) {
            const x = tx * tile;
            const y = ty * tile;
            ctx.beginPath();
            ctx.moveTo(x + cut, y);
            ctx.lineTo(x + tile - cut, y);
            ctx.lineTo(x + tile, y + cut);
            ctx.lineTo(x + tile, y + tile - cut);
            ctx.lineTo(x + tile - cut, y + tile);
            ctx.lineTo(x + cut, y + tile);
            ctx.lineTo(x, y + tile - cut);
            ctx.lineTo(x, y + cut);
            ctx.closePath();
            ctx.fillStyle = shade(c.base, (rand() - 0.5) * 0.06);
            ctx.fill();
            ctx.stroke();
        }
    }
    addGrime(ctx, rand, 1100, '#0c0c0c', 0.14);
    addScuffs(ctx, rand, 120, '#050505');
}

/** Hacker: perforated raised-floor panels of a server room, lit from below. */
export function drawServerPanels(ctx: Ctx, rand: Rand, c: FloorColors): void {
    const cells = 2;
    const panel = SIZE / cells;
    const margin = panel * 0.1;
    const holes = 18;
    const glow = c.glow ?? '#00ff41';
    for (let ty = 0; ty < cells; ty++) {
        for (let tx = 0; tx < cells; tx++) {
            const x = tx * panel;
            const y = ty * panel;
            ctx.fillStyle = shade(c.base, (rand() - 0.5) * 0.03);
            ctx.fillRect(x, y, panel, panel);
            // Bevel: lit top-left edge, dark bottom-right edge
            ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.fillRect(x, y, panel, 6);
            ctx.fillRect(x, y, 6, panel);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.fillRect(x, y + panel - 6, panel, 6);
            ctx.fillRect(x + panel - 6, y, 6, panel);
            // Perforated field
            const pitch = (panel - margin * 2) / holes;
            ctx.fillStyle = c.accent;
            ctx.fillRect(x + margin - 4, y + margin - 4, panel - margin * 2 + 8, panel - margin * 2 + 8);
            for (let hy = 0; hy < holes; hy++) {
                for (let hx = 0; hx < holes; hx++) {
                    const px = x + margin + (hx + 0.5) * pitch;
                    const py = y + margin + (hy + 0.5) * pitch;
                    ctx.fillStyle = rgba(glow, 0.4 + rand() * 0.35);
                    ctx.beginPath();
                    ctx.arc(px, py, pitch * 0.28, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
                    ctx.beginPath();
                    ctx.arc(px + 0.6, py + 0.6, pitch * 0.16, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            // Corner screws
            for (const [sx, sy] of [[0.04, 0.04], [0.96, 0.04], [0.04, 0.96], [0.96, 0.96]]) {
                ctx.fillStyle = mix(c.accent, '#ffffff', 0.15);
                ctx.beginPath();
                ctx.arc(x + panel * sx, y + panel * sy, 7, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x + panel * sx - 5, y + panel * sy);
                ctx.lineTo(x + panel * sx + 5, y + panel * sy);
                ctx.stroke();
            }
        }
    }
    addGrime(ctx, rand, 300, '#000000', 0.12);
    strokeGrid(ctx, cells, c.line, 5);
}
