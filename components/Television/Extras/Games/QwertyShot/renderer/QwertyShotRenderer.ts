// ─── QwertyShot Canvas Renderer ───
// All 2D canvas drawing functions. No React, no state mutation.

import {
    GameState, Enemy, Bullet, Particle,
    GAME_W, GAME_H, CENTER_X, CENTER_Y, PX, KILL_RADIUS
} from '../types/QwertyShotTypes';
import { COWBOY_GRID, COWBOY_COLORS } from '../assets/QwertyShotAssets';
import { LOGO_GRID, LOGO_COLORS } from '../assets/QwertyShotLogoGenerator';
import { getAudioDiagnostic } from '../QwertyShotSound';

// ─── Color palette ───
const COL_BG = '#0a0a18';
const COL_ARENA = '#151210';
const COL_ARENA_EDGE = '#2a1f15';
const COL_BULLET_TRAIL = '#ffcc33';
const COL_TEXT = '#ffffff';
const COL_HUD = '#ffffe6';   // Matches Logo Top (Beige/White)
const COL_DANGER = '#ff3333';
const COL_STREAK = '#2255ff'; // Matches Logo Bottom (Blue)
const COL_METAL = '#ddccaa';  // Matches Logo Border (Tan)

// ─── Visual Helpers ───

function getComboColor(state: GameState, time: number): string {
    if (state.streak < 1) return COL_HUD;
    // Speed increases with streak
    const speed = 1 + (state.streak / 25) * 5;
    const hue = (time * speed * 80) % 360;
    return `hsl(${hue}, 100%, 75%)`;
}

// ─── Seeded "stars" (consistent frame-to-frame) ───
const STARS: Array<{ x: number; y: number; phase: number }> = [];
for (let i = 0; i < 80; i++) {
    STARS.push({
        x: Math.floor(((i * 7919 + 1301) % GAME_W) / PX) * PX,
        y: Math.floor(((i * 6271 + 997) % GAME_H) / PX) * PX,
        phase: (i * 0.73) % (Math.PI * 2),
    });
}

// ─── Background ───

export function drawBackground(ctx: CanvasRenderingContext2D, time: number, pulse: number = 0): void {
    ctx.fillStyle = COL_BG;
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    // Starfield
    for (const star of STARS) {
        const brightness = (Math.sin(time * 1.5 + star.phase) + 1) / 2;
        ctx.globalAlpha = 0.25 + brightness * 0.75;
        ctx.fillStyle = COL_TEXT;
        ctx.fillRect(star.x, star.y, PX, PX);
    }
    ctx.globalAlpha = 1;

    // Arena ground disc with rhythmic pulse
    ctx.save();
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, 190, 0, Math.PI * 2);
    ctx.fillStyle = COL_ARENA;
    ctx.fill();
    ctx.lineWidth = 1 + pulse * 1.5;
    ctx.strokeStyle = `rgba(180, 150, 100, ${0.15 + pulse * 0.2})`;
    ctx.stroke();
    ctx.restore();

    // Warning rings
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = COL_DANGER;
    ctx.lineWidth = 1;
    for (let r = 40; r <= 160; r += 40) {
        ctx.beginPath();
        ctx.arc(CENTER_X, CENTER_Y, r, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Kill-zone indicator (innermost ring)
    ctx.save();
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, KILL_RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 50, 50, ${0.2 + Math.sin(time * 6) * 0.1})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
}

// ─── Player (Western Cowboy "Q") ───

export function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState, time: number, pulse: number = 0): void {
    ctx.save();
    ctx.translate(CENTER_X, CENTER_Y);
    ctx.rotate(state.playerRotation);

    // Recoil (Kickback)
    const recoil = state.shootJuice * 6;
    ctx.translate(-recoil, 0);

    // Rhythm-based squash and stretch (exaggerated for better visibility)
    const scaleX = 1 + pulse * 0.25;
    const scaleY = 1 - pulse * 0.2;
    ctx.scale(scaleX, scaleY);


    const s = PX;

    // (Muzzle flash moved to end of function for layering)

    // Draw Voxel Cowboy Grid
    for (let r = 0; r < 16; r++) {
        for (let c = 0; c < 16; c++) {
            const val = COWBOY_GRID[r][c];
            if (val > 0) {
                // Procedural Breathing & Sway
                let offsetX = 0;
                let offsetY = 0;

                if (val >= 10) {
                    // Lower body / extremities: Swaying in sync with pulse
                    offsetX = Math.sin(time * 3 + r * 0.5) * s * 0.4;
                } else {
                    // Upper body: Breathing / Bobbing - Synced to the Beat!
                    // We use the 'pulse' to drive a vertical hop
                    offsetY = -pulse * s * 1.5;
                }

                ctx.fillStyle = COWBOY_COLORS[val];
                ctx.fillRect((c - 8) * s + offsetX, (r - 8) * s + offsetY, s, s);
            }
        }
    }

    // ── Muzzle Flash (Drawn LAST to overlay gun tip correctly)
    if (state.shootJuice > 0) {
        ctx.save();
        ctx.globalAlpha = state.shootJuice;

        // Muzzle flash position matches gun tip (10 * PX)
        const flashScale = 0.6 + state.shootJuice * 0.4;
        ctx.scale(flashScale, flashScale);

        ctx.fillStyle = '#ffdd44';
        ctx.fillRect(10 * s, -1 * s, 4 * s, 2 * s);
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(12 * s, -2 * s, 4 * s, 4 * s);

        // Subtle point-light glow
        ctx.fillStyle = 'rgba(255, 210, 50, 0.3)';
        ctx.beginPath();
        ctx.arc(12 * s, 0, 8 * s, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    ctx.restore();
}

// ─── Enemy (Alien Letters) ───

export function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number, pulse: number = 0): void {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);

    // Pulsing and dancing in sync with rhythm (exaggerated)
    const rhythmScale = 1 + pulse * 0.18;
    ctx.rotate(Math.sin(time * 2 + enemy.id) * 0.05); // Tiny tilt
    ctx.scale(enemy.scale * rhythmScale, enemy.scale * rhythmScale);


    const s = PX;

    // Draw Voxel Grid for Alien
    for (let r = 0; r < 16; r++) {
        for (let c = 0; c < 16; c++) {
            const val = enemy.grid[r][c];
            if (val > 0) {
                let offsetX = 0;
                let offsetY = 0;

                // ── Internal Animations (Tentacles/Undulation) ──
                if (val >= 10) {
                    // Tentacles undulate fluidly - ALWAYS active now even if stunned
                    const waveSpeed = enemy.slowTime > 0 ? 20 : 12; // Faster frantic wave on hit
                    offsetX = Math.cos(time * waveSpeed + r * 1.5) * s * 0.8;
                    offsetY = Math.sin(time * waveSpeed + c * 0.8) * s * 1.2;
                } else {
                    // Body hovering - Synced to pulse "hop"
                    offsetY = -pulse * s * 1.0;
                }

                // ── Hit Reactions ──
                let finalColor = enemy.colorMap[val];
                if (enemy.slowTime > 0 && enemy.lastHitR !== -1) {
                    const distToHit = Math.sqrt((r - enemy.lastHitR) ** 2 + (c - enemy.lastHitC) ** 2);
                    const timeSinceHit = time - enemy.lastHitTime;

                    // Milestone Multipliers (Power Level)
                    let pMult = 1.0;
                    if (enemy.lastHitStreak >= 100) pMult = 2.2;
                    else if (enemy.lastHitStreak >= 50) pMult = 1.6;
                    else if (enemy.lastHitStreak >= 25) pMult = 1.3;

                    // Wave of Jitter (The "shiver" that travels through the body)
                    const waveSpeed = 28 * pMult; // Faster ripples on higher streaks
                    const waveProgress = timeSinceHit * waveSpeed;

                    // Intensity is high at the impact and follows the wave front
                    const distanceToWaveFront = Math.abs(distToHit - waveProgress);
                    const waveIntensity = Math.max(0, 1 - distanceToWaveFront / 4) * Math.max(0, 1 - timeSinceHit * 1.5);

                    // Localized vibration (Strongest at hit, ripples outward)
                    const hitJitter = Math.max(0, 1 - distToHit / 12) * 0.5 * pMult;
                    const combinedJitter = (waveIntensity + hitJitter) * s * (3.5 * pMult);

                    offsetX += (Math.random() - 0.5) * combinedJitter;
                    offsetY += (Math.random() - 0.5) * combinedJitter;
                }

                ctx.fillStyle = finalColor;
                ctx.fillRect((c - 8) * s + offsetX, (r - 8) * s + offsetY, s, s);
            }
        }
    }

    // Render the Target Word floating above
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;
    ctx.font = `bold ${7 * s}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Let text bounce with the alien's movement
    const t = time * 6 + enemy.id * 2.1;
    const wobble = Math.sin(t) * 1.5;

    // Red flash/stun color if recently hit
    if (enemy.slowTime > 0 && Math.sin(time * 30) > 0) {
        ctx.fillStyle = '#ff3333';
    }

    // Text also pulses slightly
    const textScale = 1 + pulse * 0.05;
    ctx.font = `bold ${7 * s * textScale}px "Courier New", monospace`;

    ctx.fillText(enemy.word, 0, -10 * s + wobble);
    ctx.shadowBlur = 0;

    ctx.restore();
}

// ─── Bullet ───

export function drawBullet(ctx: CanvasRenderingContext2D, bullet: Bullet): void {
    const x = bullet.fromX + (bullet.toX - bullet.fromX) * bullet.progress;
    const y = bullet.fromY + (bullet.toY - bullet.fromY) * bullet.progress;

    ctx.save();

    // Trail (Tracer Segment - 30% of total path length or capped segment)
    const tracerLength = 0.2; // 20% of path
    const trailStartProgress = Math.max(0, bullet.progress - tracerLength);
    const trailStartX = bullet.fromX + (bullet.toX - bullet.fromX) * trailStartProgress;
    const trailStartY = bullet.fromY + (bullet.toY - bullet.fromY) * trailStartProgress;

    ctx.strokeStyle = COL_BULLET_TRAIL;
    ctx.globalAlpha = (1 - bullet.progress) * 0.9;
    ctx.lineWidth = 3.5; // Beefier presence
    ctx.beginPath();
    ctx.moveTo(trailStartX, trailStartY);
    ctx.lineTo(x, y);
    ctx.stroke();

    // Voxel Head (Solid 2x2 voxel block)
    ctx.globalAlpha = 1;
    ctx.fillStyle = COL_TEXT;

    // Draw as a solid pixel-perfect square
    const bSize = PX * 1.8;
    ctx.fillRect(Math.floor(x / PX) * PX - PX, Math.floor(y / PX) * PX - PX, bSize, bSize);

    // Add a small metallic sheen to the voxel bullet
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.5;
    ctx.fillRect(Math.floor(x / PX) * PX - PX, Math.floor(y / PX) * PX - PX, PX * 0.8, PX * 0.8);

    ctx.restore();
}

// ─── Particles ───

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
    ctx.save();
    for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        // Apply vertical 3D bounce
        const screenY = p.y - p.z;
        ctx.fillRect(
            Math.floor(p.x / PX) * PX,
            Math.floor(screenY / PX) * PX,
            Math.ceil(p.size / PX) * PX,
            Math.ceil(p.size / PX) * PX
        );
    }
    ctx.globalAlpha = 1;
    ctx.restore();
}

// ─── HUD AND MENUS ───

export function drawTerminalConsole(
    ctx: CanvasRenderingContext2D,
    time: number,
    header: string,
    options: string[],
    inputLabel: string,
    inputValue: string,
    errorMsg: string = "",
    w: number = 320,
    h: number = 200
): void {
    const s = PX;
    const x = (GAME_W - w) / 2;
    const y = (GAME_H - h) / 2;

    ctx.save();

    // Terminal Window
    ctx.fillStyle = '#0a0a0a';
    ctx.strokeStyle = COL_METAL;
    ctx.lineWidth = 1 * s;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Header
    ctx.fillStyle = COL_HUD;
    if (header.includes('CRITICAL')) ctx.fillStyle = COL_DANGER; // Special red for Critical Failure

    ctx.font = `bold ${8 * s}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(header, CENTER_X, y + 25);

    // Options
    ctx.textAlign = 'left';
    ctx.font = `${5 * s}px "Courier New", monospace`;
    ctx.fillStyle = COL_HUD;
    options.forEach((opt, idx) => {
        ctx.globalAlpha = opt.includes('---') ? 0.3 : 0.7;
        ctx.fillText(opt, x + 20, y + 60 + (idx * (6 * s)));
    });
    ctx.globalAlpha = 1.0;

    // Prompt
    const cursor = (Math.floor(time * 3) % 2 === 0) ? '_' : ' ';
    ctx.font = `bold ${10 * s}px "Courier New", monospace`;

    if (errorMsg) {
        ctx.fillStyle = '#ff3333';
        if (Math.floor(time * 8) % 2 === 0) {
            ctx.fillText(errorMsg, x + 20, y + h - 30);
        }
    } else {
        ctx.fillStyle = COL_METAL;
        ctx.fillText(`> ${inputLabel} `, x + 20, y + h - 30);
        const labelW = ctx.measureText(`> ${inputLabel} `).width;
        ctx.fillStyle = COL_HUD;
        ctx.fillText(`${inputValue}${cursor}`, x + 20 + labelW, y + h - 30);
    }

    ctx.restore();
}

export function drawHUD(ctx: CanvasRenderingContext2D, state: GameState): void {
    ctx.save();
    const s = PX;

    // Terminal Box Frame (Subtle Tan)
    ctx.strokeStyle = 'rgba(221, 204, 170, 0.4)';
    ctx.lineWidth = 1 * s;
    ctx.strokeRect(10, 10, GAME_W - 20, GAME_H - 20);

    // Aesthetic Corner Brackets (Logo Tan)
    const cl = 20; // corner length
    ctx.strokeStyle = COL_METAL;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    // Top-Left
    ctx.moveTo(10, 10 + cl); ctx.lineTo(10, 10); ctx.lineTo(10 + cl, 10);
    // Top-Right
    ctx.moveTo(GAME_W - 10 - cl, 10); ctx.lineTo(GAME_W - 10, 10); ctx.lineTo(GAME_W - 10, 10 + cl);
    // Bottom-Left
    ctx.moveTo(10, GAME_H - 10 - cl); ctx.lineTo(10, GAME_H - 10); ctx.lineTo(10 + cl, GAME_H - 10);
    // Bottom-Right
    ctx.moveTo(GAME_W - 10 - cl, GAME_H - 10); ctx.lineTo(GAME_W - 10, GAME_H - 10); ctx.lineTo(GAME_W - 10, GAME_H - 10 - cl);
    ctx.stroke();

    const padX = 24;
    const padY = 18;

    // Score (top-left)
    ctx.fillStyle = COL_HUD;
    ctx.font = `bold ${6 * s}px "Courier New", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`SCORE:${String(state.score).padStart(6, '0')}`, padX, padY);

    // Wave (top-right)
    ctx.textAlign = 'right';
    ctx.fillText(`WAVE:${String(state.wave).padStart(2, '0')}`, GAME_W - padX, padY);

    // Streak (below score)
    if (state.streak > 1) {
        ctx.fillStyle = getComboColor(state, performance.now() / 1000);
        ctx.textAlign = 'left';
        ctx.font = `bold ${6 * s}px "Courier New", monospace`;
        ctx.fillText(`COMBO:x${state.streak}`, padX, padY + 18);

        // FRENZY! HUD Subtitle (under combo)
        if (state.streak >= 25) {
            const time = performance.now() / 1000;
            const blinkSpeed = 10 + (state.streak - 25) * 0.8;
            const pulse = 1.0 + Math.sin(time * blinkSpeed) * 0.1;
            const hue = (time * blinkSpeed * 40) % 360;

            ctx.save();
            ctx.translate(padX, padY + 38);
            ctx.scale(pulse, pulse);
            ctx.fillStyle = `hsl(${hue}, 100%, 75%)`;
            ctx.font = `bold ${6 * s}px "Courier New", monospace`;
            ctx.shadowColor = '#000000';
            ctx.shadowBlur = 4;
            ctx.fillText('FRENZY!', 0, 0);
            ctx.restore();
        }
    }

    // High score (top-center, prominent)
    if (state.highScore > 0) {
        ctx.fillStyle = '#ffffff'; // Solid bright white
        ctx.textAlign = 'center';
        ctx.font = `bold ${6 * s}px "Courier New", monospace`;
        ctx.fillText(`BEST:${String(state.highScore).padStart(6, '0')}`, CENTER_X, padY);
    }

    ctx.restore();
}

export function drawPlayerCombo(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    if (state.streak < 25) return;

    ctx.save();
    const s = PX;

    // Calculate intensity factors
    const streakLevel = Math.max(0, state.streak - 25);
    const blinkSpeed = 10 + streakLevel * 0.8;
    const pulseScale = 1.0 + Math.sin(time * blinkSpeed) * 0.1;

    // Chromatic RGB Color (HSL Cycle) - Gets faster as streak goes up
    const hue = (time * blinkSpeed * 40) % 360;
    ctx.fillStyle = `hsl(${hue}, 100%, 75%)`;

    // Shadow for legibility
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;

    // Position: Top-right of cowboy sombrero area
    ctx.translate(CENTER_X + 24, CENTER_Y - 26);
    ctx.scale(pulseScale, pulseScale);

    ctx.font = `bold ${6 * s}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`x${state.streak}`, 0, 0);

    ctx.restore();
}

// ─── Title Screen ───

export function drawTitle(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    const options = state.titleExitConfirm 
        ? ['CONFIRM EXIT?', '', '[ Y ] - YES, CLOSE SHELL', '[ N ] - NO, RETURN', '', 'TYPE SELECTION:']
        : ['AVAILABLE MODES:', '[ CLASSIC ] - Standard Play', '[  EXIT   ] - Close Game', '', 'TYPE MODE TO BOOT:'];

    const prompt = state.titleExitConfirm ? 'CONFIRM:' : 'CMD:';
    
    drawTerminalConsole(
        ctx, time,
        '',
        options,
        prompt,
        state.titleInput,
        state.titleError || "",
        380, 200
    );

    const s = PX;
    const vScale = 1.5 * s;

    const logoW = LOGO_GRID[0].length * vScale;
    const logoH = LOGO_GRID.length * vScale;
    const startX = CENTER_X - logoW / 2;
    // Position it hovering above the terminal box with a bit more breathing room
    const startY = (GAME_H - 200) / 2 - logoH + 30;

    // Draw the Voxel Logo
    for (let r = 0; r < LOGO_GRID.length; r++) {
        for (let c = 0; c < LOGO_GRID[r].length; c++) {
            const val = LOGO_GRID[r][c];
            if (val > 0) {
                // Apply a wavy sine animation offset for each column
                const waveOffset = Math.sin(time * 3 + c * 0.2) * (2 * s);

                ctx.fillStyle = LOGO_COLORS[val];
                // Remove anti-aliasing gaps between voxels by expanding size slightly
                ctx.fillRect(startX + c * vScale, startY + r * vScale + waveOffset, vScale + 0.5, vScale + 0.5);
            }
        }
    }
}

// ─── Game Over Screen ───

export function drawGameOver(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    const stats = [
        `FINAL SCORE:  ${String(state.score).padStart(6, '0')}`,
        `HIGH SCORE:   ${String(state.highScore).padStart(6, '0')}`,
        `WAVE REACHED: ${String(state.wave).padStart(2, '0')}`,
        `BEST STREAK:  x${state.bestStreak}`,
        '---',
        'SYSTEM STATUS: HALTED',
        '',
        'COMMANDS:',
        '[ RESET ] - Restart System',
        '[  HOME ] - Return to BIOS',
    ];

    drawTerminalConsole(
        ctx, time,
        '>>> CRITICAL_FAILURE <<<',
        stats,
        'CMD:',
        state.gameOverInput,
        state.gameOverError || "",
        380, 240
    );
}

// ─── Sound Laboratory Sidebar (God Mode) ───

export function drawDebugConsole(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    const s = PX;
    const diag = getAudioDiagnostic();
    const insts = diag.instruments;
    const w = 135 * s;
    const rowH = 18 * s;
    const visibleRows = 7;
    const h = (visibleRows * rowH) + 50 * s;
    const x = GAME_W - w - 10 * s;
    const y = (GAME_H - h) / 2;

    ctx.save();

    // Panel Background
    ctx.fillStyle = 'rgba(10, 10, 24, 0.95)';
    ctx.strokeStyle = COL_METAL;
    ctx.lineWidth = 1 * s;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Header
    ctx.fillStyle = COL_HUD;
    ctx.font = `bold ${7 * s}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('SOUND_LAB v2.0', x + w / 2, y + 15 * s);
    ctx.font = `bold ${4.5 * s}px "Courier New", monospace`;
    ctx.fillText(`WAVE LOCK: ${diag.wave} | BPM: ${diag.bpm}`, x + w / 2, y + 22 * s);

    // Divider
    ctx.strokeStyle = 'rgba(221, 204, 170, 0.3)';
    ctx.beginPath();
    ctx.moveTo(x + 5 * s, y + 22 * s);
    ctx.lineTo(x + w - 5 * s, y + 22 * s);
    ctx.stroke();

    // Track List (Limited and Scrolled)
    const startY = y + 42 * s;
    const visibleInsts = insts.slice(state.debugScrollOffset, state.debugScrollOffset + visibleRows);

    visibleInsts.forEach((inst, vIdx) => {
        const actualIdx = state.debugScrollOffset + vIdx;
        const rowY = startY + vIdx * rowH;
        const isFocused = state.debugFocusIndex === actualIdx;
        const isActive = diag.activeTracks.includes(inst.id);

        if (isFocused) {
            ctx.fillStyle = 'rgba(221, 204, 170, 0.15)';
            ctx.fillRect(x + 2 * s, rowY - 6 * s, w - 4 * s, rowH);
            ctx.fillStyle = COL_HUD;
            ctx.fillText('>', x + 5 * s, rowY);
        }

        // Status [ON/OFF]
        ctx.fillStyle = isActive ? '#33ff88' : '#666666';
        ctx.font = `bold ${5 * s}px "Courier New", monospace`;
        ctx.textAlign = 'left';
        ctx.fillText(isActive ? '[ON]' : '[OFF]', x + 10 * s, rowY);

        // Name (Abbreviated if needed)
        ctx.fillStyle = isFocused ? COL_HUD : '#ffffff';
        ctx.font = `bold ${5 * s}px "Courier New", monospace`;
        const displayName = inst.name.length > 8 ? inst.name.substring(0, 7) + '..' : inst.name;
        ctx.fillText(displayName.toUpperCase(), x + 28 * s, rowY - 2.5 * s);

        // Recipe Name (Sub-label)
        ctx.fillStyle = isFocused ? 'rgba(221, 204, 170, 0.9)' : 'rgba(170, 170, 170, 0.6)';
        ctx.font = `bold ${3.8 * s}px "Courier New", monospace`;
        const recipeName = (inst.recipe || 'RANDOM').toUpperCase();
        ctx.fillText(recipeName, x + 28 * s, rowY + 3 * s);

        // Volume Bar
        const barW = 40 * s;
        const barH = 3 * s;
        const barX = x + w - barW - 16 * s;
        const barY = rowY - 4 * s;

        // Bar BG
        ctx.fillStyle = '#222222';
        ctx.fillRect(barX, barY, barW, barH);

        // Bar Fill (Gain Level)
        const fillW = Math.min(barW, (inst.gain / 2.0) * barW);
        ctx.fillStyle = isFocused ? COL_STREAK : '#4444aa';
        ctx.fillRect(barX, barY, fillW, barH);

        // Gain Value (Tiny)
        ctx.fillStyle = '#aaaaaa';
        ctx.font = `bold ${3.5 * s}px "Courier New", monospace`;
        ctx.fillText(inst.gain.toFixed(1), barX + barW + 4 * s, rowY);
    });

    // Scroll Indicators
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(221, 204, 170, 0.5)';
    if (state.debugScrollOffset > 0) ctx.fillText('↑', x + w - 5 * s, startY - 10 * s);
    if (state.debugScrollOffset + visibleRows < insts.length) ctx.fillText('↓', x + w - 5 * s, startY + visibleRows * rowH - 5 * s);

    // Wave Jump Bar (Replica of the HTML functionality)
    const waves = [1, 3, 5, 7, 10];
    const waveX = x + 10 * s;
    const waveY = h + y - 18 * s;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(221, 204, 170, 0.5)';
    ctx.fillText('WAVE:', waveX, waveY);

    waves.forEach((wv, wi) => {
        const isCurrent = diag.wave === wv;
        ctx.fillStyle = isCurrent ? '#33ff88' : '#888888';
        ctx.fillText(`[${wv}]`, waveX + 30 * s + wi * 15 * s, waveY);
    });

    // Control Tips
    ctx.fillStyle = 'rgba(221, 204, 170, 0.6)';
    ctx.font = `bold ${4.5 * s}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('[ARROWS] Adjust | [SPACE] Mix | [W] Waves', x + w / 2, h + y - 10 * s);

    ctx.restore();
}

// ─── Pause Menu Screen ───

export function drawPause(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    const options = state.isPauseConfirm
        ? ['CONFIRM EXIT?', '', '[ Y ] - YES, CLOSE SHELL', '[ N ] - NO, RETURN', '', 'TYPE SELECTION:']
        : [
            '[    GO ] - Resume Logic',
            '[ RESET ] - Restart System',
            '[  HOME ] - Return to BIOS',
            '[  EXIT ] - Close Shell',
            '---',
            'AUDIO: ANALOG EMULATION',
            state.debugMode ? 'MODE: GOD (ACTIVE)' : 'MODE: STANDARD',
            '',
            'SYSTEM STATUS: PAUSED',
        ];

    const prompt = state.isPauseConfirm ? 'CONFIRM:' : 'CMD:';

    drawTerminalConsole(
        ctx, time,
        '>>> SYSTEM_PAUSED <<<',
        options,
        prompt,
        state.pauseInput,
        "", // Error not needed for pause usually
        320, 240
    );
}

// ─── Main Scene Entry Point ───

export function drawFrame(ctx: CanvasRenderingContext2D, state: GameState, time: number, pulse: number = 0): void {
    // ── Pre-Calculation ──
    const slowScale = state.timeScale; // for bullet time visuals

    // ── Primary Layers ──
    drawBackground(ctx, time, pulse);

    if (state.phase === 'playing') {
        // Particles
        drawParticles(ctx, state.particles);

        // Bullets
        for (const b of state.bullets) {
            drawBullet(ctx, b);
        }

        // Enemies
        for (const enemy of state.enemies) {
            drawEnemy(ctx, enemy, time, pulse);
        }

        // Player (always on top)
        drawPlayer(ctx, state, time, pulse);

        // Frenetic Combo UI (25x+)
        drawPlayerCombo(ctx, state, time);

        // Core HUD
        drawHUD(ctx, state);

        // PAUSE OVERLAY
        if (state.isPaused) {
            drawPause(ctx, state, time);
        }

        // SOUND LABORATORY (GOD MODE SIDEBAR)
        if (state.debugMode) {
            drawDebugConsole(ctx, state, time);
        }
    } else if (state.phase === 'title') {
        drawTitle(ctx, state, time);
    } else if (state.phase === 'gameover') {
        drawGameOver(ctx, state, time);
    }
}
