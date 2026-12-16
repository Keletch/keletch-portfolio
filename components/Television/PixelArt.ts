// Dependency-free pixel-art drawing helpers (no three.js), so they can be used
// by lightweight UI such as the initial Loader without pulling in the 3D bundle.

export function drawPixelCircle(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    pixelSize: number
) {
    const steps = Math.ceil(radius / pixelSize) * pixelSize;

    ctx.beginPath();
    for (let y = -steps; y <= steps; y += pixelSize) {
        for (let x = -steps; x <= steps; x += pixelSize) {
            if (x * x + y * y <= radius * radius) {
                ctx.rect(Math.floor(cx + x), Math.floor(cy + y), pixelSize, pixelSize);
            }
        }
    }
    ctx.fill();
}

export function drawPixelEllipse(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    pixelSize: number
) {
    const stepX = Math.ceil(rx / pixelSize) * pixelSize;
    const stepY = Math.ceil(ry / pixelSize) * pixelSize;

    ctx.beginPath();
    for (let y = -stepY; y <= stepY; y += pixelSize) {
        for (let x = -stepX; x <= stepX; x += pixelSize) {
            if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) {
                ctx.rect(Math.floor(cx + x), Math.floor(cy + y), pixelSize, pixelSize);
            }
        }
    }
    ctx.fill();
}

export function drawPixelEye(
    ctx: CanvasRenderingContext2D,
    mousePos: { x: number; y: number },
    irisColor: string = '#5090ff',
    lookRange: number = 26,
    scleraColor: string = '#ffffff',
    isHologram: boolean = false
) {
    const pixelSize = 8;

    const pupilX = mousePos.x * lookRange;
    const pupilY = -mousePos.y * lookRange;

    ctx.fillStyle = scleraColor;
    if (isHologram) {
        ctx.strokeStyle = irisColor;
        ctx.lineWidth = 2;
    }

    ctx.shadowBlur = 8;
    ctx.shadowColor = isHologram ? irisColor : "rgba(255,255,255,0.5)";
    drawPixelEllipse(ctx, 0, 0, 80, 60, pixelSize);
    ctx.shadowBlur = 0;

    ctx.fillStyle = irisColor;
    drawPixelCircle(ctx, pupilX, pupilY, 28, pixelSize);

    ctx.fillStyle = isHologram ? 'rgba(0, 50, 0, 0.8)' : '#000000';
    drawPixelCircle(ctx, pupilX, pupilY, 12, pixelSize);

    ctx.fillStyle = '#ffffff';
    drawPixelCircle(ctx, pupilX + 6, pupilY - 6, 6, pixelSize);
}
