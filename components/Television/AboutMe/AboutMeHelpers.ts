export {
    drawPixelCircle,
    drawPixelEllipse,
    drawPixelRoundedRect,
    drawPixelEye,
    drawButtonShockwave,
    drawPlayStopButton,
    drawBackButton,
    drawMenuButton,
    drawPremiumGhostlyText,
    drawTelevisionHeader,
    drawTelevisionActionButton
} from '../Helpers';

export function paginateStory(
    textArr: string[],
    maxWidth: number,
    maxLines: number,
    font: string
): { pages: string[], paragraphMap: number[] } {
    const pages: string[] = [];
    const paragraphMap: number[] = [];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return { pages: [], paragraphMap: [] };
    ctx.font = font;

    textArr.forEach((paragraph, pIndex) => {
        const words = paragraph.split(' ');
        let line = '';
        const lines: string[] = [];

        for (let i = 0; i < words.length; i++) {
            const testLine = line + words[i] + ' ';
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxWidth && i > 0) {
                lines.push(line);
                line = words[i] + ' ';
            } else {
                line = testLine;
            }
        }
        lines.push(line);

        for (let i = 0; i < lines.length; i += maxLines) {
            const pageLines = lines.slice(i, i + maxLines);
            pages.push(pageLines.join('\n'));
            paragraphMap.push(pIndex);
        }
    });

    return { pages, paragraphMap };
}

// ---------- NEW 3D CANVAS ANIMATIONS WITH CHROMATIC ABERRATION ----------

let _offCanvas: HTMLCanvasElement | null = null;
let _offCtx: CanvasRenderingContext2D | null = null;

function getOffCtx(width: number, height: number): CanvasRenderingContext2D {
    // Return a mocked dummy fallback for SSR since document does not exist server-side
    if (typeof document === 'undefined') return null as unknown as CanvasRenderingContext2D;

    if (!_offCanvas) {
        _offCanvas = document.createElement('canvas');
        _offCtx = _offCanvas.getContext('2d');
    }
    if (_offCanvas.width !== width || _offCanvas.height !== height) {
        _offCanvas.width = width;
        _offCanvas.height = height;
    }
    return _offCtx!;
}

// Helper to draw XOR layers on an offscreen canvas for complex composite effects
export function drawXORLayer(
    mainCtx: CanvasRenderingContext2D,
    masterAlpha: number,
    color: string,
    ox: number, oy: number,
    drawBase: (oCtx: CanvasRenderingContext2D) => void,
    drawOver: (oCtx: CanvasRenderingContext2D) => void
) {
    const oCtx = getOffCtx(mainCtx.canvas.width, mainCtx.canvas.height);
    if (!oCtx) return;

    oCtx.clearRect(0, 0, mainCtx.canvas.width, mainCtx.canvas.height);
    oCtx.save();

    const t = mainCtx.getTransform();
    oCtx.setTransform(t.a, t.b, t.c, t.d, t.e, t.f);
    oCtx.translate(ox, oy);

    oCtx.globalCompositeOperation = 'source-over';
    oCtx.fillStyle = color;
    oCtx.strokeStyle = color;
    oCtx.globalAlpha = 1.0;
    oCtx.beginPath();
    drawBase(oCtx);
    oCtx.fill();

    oCtx.globalCompositeOperation = 'xor';
    oCtx.beginPath();
    drawOver(oCtx);

    oCtx.restore();

    mainCtx.save();
    mainCtx.setTransform(1, 0, 0, 1, 0, 0);
    mainCtx.globalAlpha = masterAlpha;
    mainCtx.drawImage(oCtx.canvas, 0, 0);
    mainCtx.restore();
}

const perspective = 400;

export function project3D(x: number, y: number, z: number, rotX: number, rotY: number, rotZ: number) {
    // Rotate Z
    const x1 = x * Math.cos(rotZ) - y * Math.sin(rotZ);
    const y1 = x * Math.sin(rotZ) + y * Math.cos(rotZ);
    const z1 = z;

    // Rotate X
    const y2 = y1 * Math.cos(rotX) - z1 * Math.sin(rotX);
    const z2 = y1 * Math.sin(rotX) + z1 * Math.cos(rotX);

    // Rotate Y
    const x3 = x1 * Math.cos(rotY) + z2 * Math.sin(rotY);
    const z3 = -x1 * Math.sin(rotY) + z2 * Math.cos(rotY);

    const scale = perspective / (perspective + z3);
    return {
        px: x3 * scale,
        py: y2 * scale,
        scale,
        z: z3
    };
}
