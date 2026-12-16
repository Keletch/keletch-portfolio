// Flat CRT "channel" monitor that plays the current project's clip, on the
// left half of the wide My Works screen (the info column sits on the right).
// Same CRT language as the rest of the site: scanlines, a rolling hum bar and
// red/cyan aberration on the frame.

/** Horizontal extent of the monitor, relative to the screen centre (canvas px). */
const MONITOR_LEFT = -228;
const MONITOR_WIDTH = 216;
const MONITOR_CENTER_Y = -4;
const MONITOR_MAX_HEIGHT = 250;
const CLIP_ASPECT = 16 / 9;
/**
 * The square canvas is stretched sideways onto the LCD screen. Measured on the
 * real screen at ~1.65; used when the model's own measurement is implausible.
 */
const FALLBACK_STRETCH = 1.65;
const SCANLINE_STEP = 3;
const STATIC_SPECKS = 70;
const ABERRATION_PX = 1.5;

export interface MonitorStyle {
    accent: string;
}

function horizontalStretch(screenAspect: number): number {
    return screenAspect > 1.2 && screenAspect < 2.5 ? screenAspect : FALLBACK_STRETCH;
}

/** Height that keeps the clip at 16:9 once the canvas is stretched on screen. */
function monitorHeight(screenAspect: number): number {
    const visibleWidth = MONITOR_WIDTH * horizontalStretch(screenAspect);
    return Math.min(MONITOR_MAX_HEIGHT, visibleWidth / CLIP_ASPECT);
}

function drawStatic(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    ctx.fillStyle = '#0b0b0b';
    ctx.fillRect(x, y, w, h);
    for (let i = 0; i < STATIC_SPECKS; i++) {
        const shade = 60 + Math.floor(Math.random() * 150);
        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
        ctx.fillRect(x + Math.random() * w, y + Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 2);
    }
}

function drawCrtTreatment(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number): void {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let line = y; line < y + h; line += SCANLINE_STEP) {
        ctx.fillRect(x, line, w, 1);
    }

    // Slow hum bar rolling down, like a mains-frequency interference band.
    const barY = y + ((time * 38) % (h + 40)) - 20;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(x, barY, w, 16);

    const vignette = ctx.createRadialGradient(x + w / 2, y + h / 2, h * 0.3, x + w / 2, y + h / 2, Math.max(w, h) * 0.75);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
    ctx.fillStyle = vignette;
    ctx.fillRect(x, y, w, h);
}

function drawFrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, accent: string): void {
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 40, 90, 0.45)';
    ctx.strokeRect(x - ABERRATION_PX, y, w, h);
    ctx.strokeStyle = 'rgba(0, 230, 255, 0.45)';
    ctx.strokeRect(x + ABERRATION_PX, y, w, h);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = accent;
    ctx.strokeRect(x, y, w, h);
}

/**
 * Draws the monitor on the left half. Expects the context translated to the
 * screen centre. Shows TV static while the clip is still loading.
 */
export function drawProjectMonitor(
    ctx: CanvasRenderingContext2D,
    video: HTMLVideoElement | undefined,
    opacity: number,
    time: number,
    screenAspect: number,
    style: MonitorStyle
): void {
    if (opacity < 0.01) return;
    const w = MONITOR_WIDTH;
    const h = monitorHeight(screenAspect);
    const x = MONITOR_LEFT;
    const y = MONITOR_CENTER_Y - h / 2;

    ctx.save();
    ctx.globalAlpha = opacity;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    if (video && video.readyState >= 2) {
        ctx.filter = 'saturate(0.9) contrast(1.05)';
        ctx.drawImage(video, x, y, w, h);
        ctx.filter = 'none';
    } else {
        drawStatic(ctx, x, y, w, h);
    }
    drawCrtTreatment(ctx, x, y, w, h, time);
    ctx.restore();

    drawFrame(ctx, x, y, w, h, style.accent);
    ctx.restore();
}
