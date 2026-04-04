// ─── QwertyShot Canvas Renderer ───
// All 2D canvas drawing functions. No React, no state mutation.

import {
    GameState, Enemy, Bullet, Particle,
    GAME_W, GAME_H, CENTER_X, CENTER_Y, PX, KILL_RADIUS
} from './QwertyShotTypes';
import { COWBOY_GRID, COWBOY_COLORS } from './QwertyShotAssets';

// ─── Color palette ───
const COL_BG = '#0a0a18';
const COL_ARENA = '#151210';
const COL_ARENA_EDGE = '#2a1f15';
const COL_BULLET_TRAIL = '#ffcc33';
const COL_TEXT = '#ffffff';
const COL_HUD = '#ffcc00';
const COL_DANGER = '#ff3333';
const COL_STREAK = '#33ff88';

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
    for(let r=0; r<16; r++) {
        for(let c=0; c<16; c++) {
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
    for(let r=0; r<16; r++) {
        for(let c=0; c<16; c++) {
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
                    const distToHit = Math.sqrt((r - enemy.lastHitR)**2 + (c - enemy.lastHitC)**2);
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
    ctx.fillRect(Math.floor(x/PX)*PX - PX, Math.floor(y/PX)*PX - PX, bSize, bSize);
    
    // Add a small metallic sheen to the voxel bullet
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.5;
    ctx.fillRect(Math.floor(x/PX)*PX - PX, Math.floor(y/PX)*PX - PX, PX * 0.8, PX * 0.8);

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

// ─── HUD ───

export function drawHUD(ctx: CanvasRenderingContext2D, state: GameState): void {
    ctx.save();
    const s = PX;

    // Score (top-left)
    ctx.fillStyle = COL_HUD;
    ctx.font = `bold ${6 * s}px "Courier New", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`SCORE ${String(state.score).padStart(6, '0')}`, 8, 8);

    // Wave (top-right)
    ctx.textAlign = 'right';
    ctx.fillText(`WAVE ${state.wave}`, GAME_W - 8, 8);

    // Streak (below score)
    if (state.streak > 1) {
        ctx.fillStyle = COL_STREAK;
        ctx.textAlign = 'left';
        ctx.font = `bold ${5 * s}px "Courier New", monospace`;
        ctx.fillText(`x${state.streak} STREAK`, 8, 24);
    }

    // High score (top-center, prominent)
    if (state.highScore > 0) {
        ctx.fillStyle = '#ffffff'; // Solid bright white
        ctx.textAlign = 'center';
        ctx.font = `bold ${8 * s}px "Courier New", monospace`; // Prominent size
        ctx.fillText(`HI ${String(state.highScore).padStart(6, '0')}`, CENTER_X, 12);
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
    const pulseScale = 1.0 + (state.streakJuice || 0) * 0.6 + Math.sin(time * blinkSpeed * 0.5) * 0.1;
    
    // Chromatic RGB Color (HSL Cycle) - Gets faster as streak goes up
    const hue = (time * blinkSpeed * 40) % 360;
    ctx.fillStyle = `hsl(${hue}, 100%, 75%)`;
    
    // Shadow for legibility
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 4;
    
    // Position: Top-right of cowboy sombrero area
    ctx.translate(CENTER_X + 24, CENTER_Y - 26);
    ctx.scale(pulseScale, pulseScale);
    
    ctx.font = `bold ${8 * s}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`x${state.streak}`, 0, 0);

    ctx.restore();
}

// ─── Title Screen ───

export function drawTitle(ctx: CanvasRenderingContext2D, time: number): void {
    ctx.save();

    // Title
    const jx = (Math.random() - 0.5) * 3;
    const jy = (Math.random() - 0.5) * 3;
    ctx.fillStyle = COL_HUD;
    ctx.font = `bold 48px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('QWERTYSHOT', CENTER_X + jx, CENTER_Y - 60 + jy);

    // Subtitle
    ctx.fillStyle = COL_TEXT;
    ctx.font = `16px "Courier New", monospace`;
    ctx.fillText('TYPE TO SURVIVE', CENTER_X, CENTER_Y - 20);

    // Blink "PRESS ANY KEY"
    if (Math.sin(time * 4) > 0) {
        ctx.fillStyle = COL_TEXT;
        ctx.font = `bold 18px "Courier New", monospace`;
        ctx.fillText('PRESS ANY KEY TO START', CENTER_X, CENTER_Y + 40);
    }

    // Instructions
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = `12px "Courier New", monospace`;
    ctx.fillText('Type the letter on each enemy to destroy it', CENTER_X, CENTER_Y + 90);
    ctx.fillText('Don\'t let them reach you!', CENTER_X, CENTER_Y + 110);
    ctx.fillText('ESC to exit', CENTER_X, CENTER_Y + 140);

    ctx.restore();
}

// ─── Game Over Screen ───

export function drawGameOver(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    ctx.save();

    // Dim overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    // GAME OVER
    const jx = (Math.random() - 0.5) * 4;
    const jy = (Math.random() - 0.5) * 4;
    ctx.fillStyle = COL_DANGER;
    ctx.font = `bold 52px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GAME OVER', CENTER_X + jx, CENTER_Y - 60 + jy);

    // Score summary
    ctx.fillStyle = COL_TEXT;
    ctx.font = `20px "Courier New", monospace`;
    ctx.fillText(`SCORE: ${state.score}`, CENTER_X, CENTER_Y - 10);

    ctx.fillStyle = COL_HUD;
    ctx.fillText(`HIGH SCORE: ${state.highScore}`, CENTER_X, CENTER_Y + 20);

    ctx.fillStyle = COL_STREAK;
    ctx.font = `16px "Courier New", monospace`;
    ctx.fillText(`BEST STREAK: x${state.bestStreak}`, CENTER_X, CENTER_Y + 50);
    ctx.fillText(`WAVE REACHED: ${state.wave}`, CENTER_X, CENTER_Y + 74);

    // Blink prompt
    if (Math.sin(time * 4) > 0) {
        ctx.fillStyle = COL_TEXT;
        ctx.font = `bold 18px "Courier New", monospace`;
        ctx.fillText('PRESS ENTER TO RETRY', CENTER_X, CENTER_Y + 120);
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = `14px "Courier New", monospace`;
    ctx.fillText('ESC to exit', CENTER_X, CENTER_Y + 150);

    ctx.restore();
}

// ─── Pause Console ───

export function drawPauseConsole(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
    const s = PX;
    const w = 320;
    const h = 140;
    const x = (GAME_W - w) / 2;
    const y = (GAME_H - h) / 2;

    ctx.save();

    // Dim background (More transparent to keep rhythm bounce visible)
    ctx.fillStyle = 'rgba(10, 10, 24, 0.4)';
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    // Terminal Window
    ctx.fillStyle = '#0a0a0a';
    ctx.strokeStyle = '#33ff88';
    ctx.lineWidth = 1 * s;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Scanlines / Grid effect for the window
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = '#33ff88';
    for (let gy = y; gy < y + h; gy += 2 * s) {
        ctx.fillRect(x, gy, w, 1 * s);
    }
    ctx.globalAlpha = 1.0;

    // Header
    ctx.fillStyle = '#33ff88';
    ctx.font = `bold ${8 * s}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('>>> SYSTEM_PAUSED <<<', CENTER_X, y + 25);

    // Prompt
    const cursor = (Math.floor(time * 3) % 2 === 0) ? '_' : ' ';
    ctx.textAlign = 'left';
    ctx.font = `bold ${10 * s}px "Courier New", monospace`;
    ctx.fillText(`> TYPE: ${state.pauseInput}${cursor}`, x + 20, y + 70);

    // Hints
    ctx.font = `${5 * s}px "Courier New", monospace`;
    ctx.globalAlpha = 0.5;
    ctx.fillText('COMMANDS:', x + 20, y + 100);
    ctx.fillText('GO (Resume) | RESET | HOME | EXIT', x + 20, y + 120);

    ctx.restore();
}

// ─── Master draw call ───

export function drawFrame(ctx: CanvasRenderingContext2D, state: GameState, time: number, pulse: number = 0): void {
    ctx.clearRect(0, 0, GAME_W, GAME_H);
    ctx.imageSmoothingEnabled = false;

    // Background first so ring pulse is visible
    drawBackground(ctx, time, pulse);

    if (state.phase === 'title') {
        drawPlayer(ctx, state, time, pulse);
        drawTitle(ctx, time);
        return;
    }

    // Bullets (behind enemies)
    for (const bullet of state.bullets) {
        drawBullet(ctx, bullet);
    }

    // Enemies
    for (const enemy of state.enemies) {
        drawEnemy(ctx, enemy, time, pulse);
    }

    // Particles
    drawParticles(ctx, state.particles);

    // Player (always on top)
    drawPlayer(ctx, state, time, pulse);
    
    // Frenetic Combo UI (25x+)
    drawPlayerCombo(ctx, state, time);

    // HUD
    drawHUD(ctx, state);

    // Overlays
    if (state.phase === 'gameover') {
        drawGameOver(ctx, state, time);
    }

    if (state.isPaused) {
        drawPauseConsole(ctx, state, time);
    }
}
