// "TV guide" info column for My Works: channel + kind, title, stack and
// description, typed out like the rest of the site's OSD text. Sits to the
// right of the video monitor (see MyWorksMonitor) on the wide LCD screen.
import type { Language } from '@/components/i18n/useLanguageStore';
import { PROJECT_KIND_LABEL, type Project } from './MyWorksData';

type LineRole = 'channel' | 'title' | 'stack' | 'gap' | 'desc';

export interface InfoLine {
    text: string;
    role: LineRole;
}

interface RoleStyle {
    font: string;
    height: number;
    /** Opacity multiplier applied on top of the panel opacity. */
    alpha: number;
    useAccent: boolean;
}

const FONT_FAMILY = '"Courier New", monospace';

const ROLE_STYLE: Record<LineRole, RoleStyle> = {
    channel: { font: `bold 12px ${FONT_FAMILY}`, height: 20, alpha: 0.75, useAccent: true },
    title: { font: `bold 17px ${FONT_FAMILY}`, height: 21, alpha: 1, useAccent: true },
    stack: { font: `bold 12px ${FONT_FAMILY}`, height: 16, alpha: 0.6, useAccent: false },
    gap: { font: `bold 12px ${FONT_FAMILY}`, height: 10, alpha: 0, useAccent: false },
    desc: { font: `bold 13px ${FONT_FAMILY}`, height: 17, alpha: 0.95, useAccent: false },
};

/** Column geometry in canvas px, relative to the screen centre. */
export const INFO_PANEL = { left: 8, width: 214, centerY: -4 } as const;

const CHAR_SECONDS = 0.035;

function wrap(ctx: CanvasRenderingContext2D, text: string, font: string, maxWidth: number): string[] {
    ctx.font = font;
    const lines: string[] = [];
    let current = '';
    for (const word of text.split(' ')) {
        const candidate = current ? `${current} ${word}` : word;
        if (current && ctx.measureText(candidate).width > maxWidth) {
            lines.push(current);
            current = word;
        } else {
            current = candidate;
        }
    }
    if (current) lines.push(current);
    return lines;
}

export function buildInfoLines(
    ctx: CanvasRenderingContext2D,
    project: Project,
    index: number,
    total: number,
    language: Language
): InfoLine[] {
    const pad = (n: number) => String(n).padStart(2, '0');
    const channel = `CH ${pad(index + 1)}/${pad(total)} · ${PROJECT_KIND_LABEL[project.kind][language]}`;
    const byRole = (role: LineRole, text: string): InfoLine[] =>
        wrap(ctx, text, ROLE_STYLE[role].font, INFO_PANEL.width).map((line) => ({ text: line, role }));
    return [
        { text: channel, role: 'channel' },
        ...byRole('title', project.title[language]),
        ...byRole('stack', project.stack),
        { text: '', role: 'gap' },
        ...byRole('desc', project.desc[language]),
    ];
}

export function infoPanelHeight(lines: readonly InfoLine[]): number {
    return lines.reduce((sum, line) => sum + ROLE_STYLE[line.role].height, 0);
}

/** Top edge of the column, vertically centred on INFO_PANEL.centerY. */
export function infoPanelTop(lines: readonly InfoLine[]): number {
    return INFO_PANEL.centerY - infoPanelHeight(lines) / 2;
}

export interface InfoPanelColors {
    accent: string;
    text: string;
}

/**
 * Draws the column with a typewriter reveal. Expects the context translated to
 * the screen centre. Returns how many characters are visible and whether the
 * whole text has been typed.
 */
export function drawInfoPanel(
    ctx: CanvasRenderingContext2D,
    lines: readonly InfoLine[],
    showAll: boolean,
    typingStartTime: number,
    opacity: number,
    colors: InfoPanelColors
): { charsShown: number; isComplete: boolean } {
    const totalChars = lines.reduce((sum, line) => sum + line.text.length, 0);
    const elapsed = (Date.now() - typingStartTime) / 1000;
    const charsShown = showAll ? totalChars : Math.min(totalChars, Math.floor(elapsed / CHAR_SECONDS));

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Thin rule on the left edge ties the column to the monitor.
    const top = infoPanelTop(lines);
    const height = infoPanelHeight(lines);
    ctx.globalAlpha = opacity * 0.5;
    ctx.fillStyle = colors.accent;
    ctx.fillRect(INFO_PANEL.left - 8, top, 2, height);

    let budget = charsShown;
    let y = top;
    for (const line of lines) {
        const style = ROLE_STYLE[line.role];
        if (budget <= 0) break;
        const visible = line.text.slice(0, budget);
        budget -= line.text.length;
        if (visible) {
            ctx.font = style.font;
            ctx.globalAlpha = opacity * style.alpha;
            ctx.fillStyle = style.useAccent ? colors.accent : colors.text;
            ctx.fillText(visible, INFO_PANEL.left, y);
        }
        y += style.height;
    }

    ctx.restore();
    return { charsShown, isComplete: charsShown >= totalChars };
}
