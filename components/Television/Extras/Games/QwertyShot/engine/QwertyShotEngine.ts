// ─── QwertyShot Game Engine ───
// Pure game logic — no React, no DOM. Mutates GameState in-place for performance.

import {
    GameState, Enemy, Bullet,
    CENTER_X, CENTER_Y, KILL_RADIUS, SPAWN_RADIUS, LETTERS, PX
} from '../types/QwertyShotTypes';
import { ALIEN_GRIDS, ALIEN_COLORS } from '../assets/QwertyShotAssets';
import { 
    updateMusic, playShoot, playMiss, 
    toggleTrackManual, setTrackGain, debugForceWave, getAudioDiagnostic 
} from '../QwertyShotSound';

// ─── Factory ───

export function createInitialState(): GameState {
    return {
        phase: 'title',
        score: 0,
        highScore: 0,
        wave: 1,
        enemies: [],
        bullets: [],
        particles: [],
        spawnTimer: 0,
        spawnInterval: 2.0,
        playerRotation: 0,
        streak: 0,
        bestStreak: 0,
        gameTime: 0,
        nextEnemyId: 0,
        nextBulletId: 0,
        lastKillTime: 0,
        baseSpeed: 24, // slightly slower base to accommodate multi-typing
        isPauseConfirm: false,
        streakJuice: 0,
        shootJuice: 0,
        rotationLockTimer: 0,
        isPaused: false,
        pauseInput: "",
        timeScale: 1.0,
        needsSoundReset: false,
        titleInput: "",
        titleError: "",
        gameOverInput: "",
        gameOverError: "",
        debugFocusIndex: 0,
        debugScrollOffset: 0,
        spawnCount: 0, 
        debugMode: false,
        titleExitConfirm: false,
    };
}

export function startGame(state: GameState): void {
    const highScore = state.highScore; // preserve across rounds
    Object.assign(state, createInitialState());
    state.phase = 'playing';
    state.highScore = highScore;
}

// ─── Main tick ───

export function updateGame(state: GameState, delta: number): void {
    if (state.phase !== 'playing') return;
    
    // Clamp delta to avoid spiral-of-death on tab-away
    const dt = Math.min(delta, 0.1);

    // ── Time Dilation (Bullet Time) ──
    const targetScale = state.isPaused ? 0 : 1;
    const lerpSpeed = state.isPaused ? 1.5 : 1.2; // Much slower for "weighted" cinematic feel
    
    if (Math.abs(state.timeScale - targetScale) > 0.001) {
        if (state.timeScale < targetScale) {
            state.timeScale = Math.min(targetScale, state.timeScale + dt * lerpSpeed);
        } else {
            state.timeScale = Math.max(targetScale, state.timeScale - dt * lerpSpeed);
        }
    } else {
        state.timeScale = targetScale;
    }

    // Cubic Curve: extremely soft onset, rapid follow-through
    const juicyScale = Math.pow(state.timeScale, 3);
    const tDt = dt * juicyScale;
    
    // If fully paused and logic stopped, skip updates
    if (state.isPaused && juicyScale <= 0) return;

    state.gameTime += tDt;

    // ── Difficulty bases ──
    state.baseSpeed = 24;

    // Decay streak juice (for the UI pop animation)
    state.streakJuice = Math.max(0, state.streakJuice - delta * 5);

    // Decay shoot juice (for muzzle flash and recoil)
    state.shootJuice = Math.max(0, state.shootJuice - delta * 12);
    state.rotationLockTimer = Math.max(0, state.rotationLockTimer - delta);

    // ── Spawner ──
    state.spawnTimer -= tDt;
    const adrenaline = 1.0 + (state.streak / 160) + (state.wave / 10);
    const dynamicSpawnInterval = 2.0 / adrenaline;

    if (state.spawnTimer <= 0) {
        state.spawnTimer = dynamicSpawnInterval;
        spawnEnemy(state);
    }

    // ── Move enemies toward center ──
    for (const enemy of state.enemies) {
        if (enemy.slowTime > 0) {
            enemy.slowTime -= tDt;
        }
        
        // ── Adrenaline Factor (Unified Speed + Density) ──
        const adrenaline = 1.0 + (state.streak / 160) + (state.wave / 10);
        const speedMult = enemy.slowTime > 0 ? 0.3 : 1.0; 

        const dx = CENTER_X - enemy.x;
        const dy = CENTER_Y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 1) {
            enemy.x += (dx / dist) * enemy.speed * speedMult * adrenaline * tDt;
            enemy.y += (dy / dist) * enemy.speed * speedMult * adrenaline * tDt;
        }
        // Spawn-in scale animation
        if (enemy.scale < 1) {
            enemy.scale = Math.min(1, enemy.scale + tDt * 4);
        }
    }

    // ── Collision → Game Over or Debug Destruction ──
    for (const enemy of state.enemies) {
        const dx = enemy.x - CENTER_X;
        const dy = enemy.y - CENTER_Y;
        if (dx * dx + dy * dy < KILL_RADIUS * KILL_RADIUS) {
            if (state.debugMode) {
                // AUTO-DESTRUCTION (No score, no streak, just clear the way)
                obliterateAlien(state, enemy);
                state.enemies = state.enemies.filter(e => e.id !== enemy.id);
                // Trigger a "miss" sound or similar to indicate contact
                playMiss();
            } else {
                state.phase = 'gameover';
                if (state.score > state.highScore) {
                    state.highScore = state.score;
                }
                return;
            }
        }
    }

    // ── Update bullets ──
    for (let i = state.bullets.length - 1; i >= 0; i--) {
        const b = state.bullets[i];
        b.progress += dt * 8.0; // 0.125s travel time
        
        if (b.progress >= 1.0) {
            // Impact!
            const targetEnemy = state.enemies.find(e => e.id === b.targetEnemyId);
            if (targetEnemy) {
                // ── Milestone Powerups ──
                let destructLevel = 0.35;
                let stunTime = 0.5;
                
                if (state.streak >= 100) {
                    destructLevel = 0.8; stunTime = 0.75;
                    // KNOCKBACK (Push away from center)
                    const push = 18 * PX;
                    const dX = targetEnemy.x - CENTER_X;
                    const dY = targetEnemy.y - CENTER_Y;
                    const d = Math.sqrt(dX*dX + dY*dY);
                    targetEnemy.x += (dX/d) * push;
                    targetEnemy.y += (dY/d) * push;
                } else if (state.streak >= 50) {
                    destructLevel = 0.6; stunTime = 0.65;
                } else if (state.streak >= 25) {
                    destructLevel = 0.45; stunTime = 0.6;
                }

                targetEnemy.slowTime = stunTime;
                carveAlien(state, targetEnemy, b.hitR, b.hitC, destructLevel);

                if (targetEnemy.word.length === 0) {
                    obliterateAlien(state, targetEnemy);
                    state.enemies = state.enemies.filter(e => e.id !== targetEnemy.id);
                    
                    // Final kill scoring logic
                    state.streak++;
                    state.streakJuice = 1.0;
                    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
                    
                    let basePoints = 10;
                    if (targetEnemy.originalLength === 1) basePoints = 11;
                    else if (targetEnemy.originalLength === 2) basePoints = 24;
                    else if (targetEnemy.originalLength === 3) basePoints = 83;
                    else if (targetEnemy.originalLength >= 4) basePoints = 122;

                    state.score += basePoints * Math.max(1, state.streak);
                    state.lastKillTime = state.gameTime;
                }
            }
            state.bullets.splice(i, 1);
        }
    }

    // ── Update particles (3D bounce physics) ──
    for (const p of state.particles) {
        p.x += p.dx * tDt;
        p.y += p.dy * tDt;
        p.z += p.dz * tDt;
        
        // Gravity
        p.dz -= 400 * tDt; 

        // Bounce on floor (z=0)
        if (p.z <= 0) {
            p.z = 0;
            if (Math.abs(p.dz) > 10) {
                p.dz = -p.dz * p.bounce;
            } else {
                p.dz = 0;
            }
            // Friction on bounce
            p.dx *= 0.6;
            p.dy *= 0.6;
        }

        p.life -= tDt;
    }
    state.particles = state.particles.filter(p => p.life > 0);

    // ── Rotate player toward nearest enemy ──
    if (state.enemies.length > 0 && state.rotationLockTimer <= 0) {
        const closest = state.enemies.reduce((prev, curr) => {
            const distPrev = (prev.x - CENTER_X) ** 2 + (prev.y - CENTER_Y) ** 2;
            const distCurr = (curr.x - CENTER_X) ** 2 + (curr.y - CENTER_Y) ** 2;
            return distCurr < distPrev ? curr : prev;
        });
        const nearestAngle = Math.atan2(closest.y - CENTER_Y, closest.x - CENTER_X);
        
        // Smooth rotation
        let diff = nearestAngle - state.playerRotation;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.playerRotation += diff * Math.min(1, dt * 12);
    }
}

// ─── Spawner ───

function generateWord(wave: number): string {
    let length = 1;
    if (wave >= 3) {
        // 50% chance for 2 letters
        if (Math.random() < 0.5) length = 2;
    }
    if (wave >= 5) {
        // Chance for 3 letters
        if (Math.random() < 0.3) length = 3;
    }
    if (wave >= 8) {
        // Chance for 4 letters
        if (Math.random() < 0.15) length = 4;
    }

    let word = "";
    for (let i = 0; i < length; i++) {
        word += LETTERS[Math.floor(Math.random() * LETTERS.length)];
    }
    return word;
}

function spawnEnemy(state: GameState): void {
    const angle = Math.random() * Math.PI * 2;
    const word = generateWord(state.wave);
    
    // Pick an alien template based on word length
    const tier = Math.min(word.length - 1, ALIEN_GRIDS.length - 1);
    const baseGrid = ALIEN_GRIDS[tier];
    const gridCopy = baseGrid.map(row => [...row]);

    state.enemies.push({
        id: state.nextEnemyId++,
        word,
        originalLength: word.length, // CAPTURE FOR SCORING
        x: CENTER_X + Math.cos(angle) * SPAWN_RADIUS,
        y: CENTER_Y + Math.sin(angle) * SPAWN_RADIUS,
        speed: state.baseSpeed + Math.random() * 12 - (word.length * 2), // multi-letter slightly slower
        angle,
        spawnTime: state.gameTime,
        scale: 0,
        grid: gridCopy,
        colorMap: ALIEN_COLORS,
        slowTime: 0,
        lastHitR: -1,
        lastHitC: -1,
        lastHitTime: 0,
        lastHitStreak: 0,
    });
}

// ─── Weapon & Voxel Physics ───

function spawnParticlesFromPixel(state: GameState, ex: number, ey: number, ez: number, colorId: number, colorMap: Record<number, string>) {
    const pAngle = Math.random() * Math.PI * 2;
    const pSpeed = 40 + Math.random() * 80;
    
    state.particles.push({
        x: ex,
        y: ey,
        z: ez,
        dx: Math.cos(pAngle) * pSpeed,
        dy: Math.sin(pAngle) * pSpeed,
        dz: 80 + Math.random() * 80, // shoot upwards
        life: 0.8 + Math.random() * 0.4,
        maxLife: 1.2,
        color: colorMap[colorId],
        size: Math.random() > 0.5 ? PX : PX * 2, // varying chunks
        bounce: 0.4 + Math.random() * 0.3,
    });
}


// ─── Input handler ───

export function handleKeyPress(state: GameState, key: string): { hit: boolean, enemy?: Enemy } {
    
    // ── GOD MODE (INTERACTIVE MIXER) HANDLING ──
    if (state.debugMode) {
        const diag = getAudioDiagnostic();
        const insts = diag.instruments;
        const inst = insts[state.debugFocusIndex];
        const visibleRows = 8; // Max rows shown in terminal

        if (key === 'ArrowUp') {
            state.debugFocusIndex = (state.debugFocusIndex - 1 + insts.length) % insts.length;
            // Scroll Up if needed
            if (state.debugFocusIndex < state.debugScrollOffset) {
                state.debugScrollOffset = state.debugFocusIndex;
            } else if (state.debugFocusIndex === insts.length - 1) {
                state.debugScrollOffset = Math.max(0, insts.length - visibleRows);
            }
            return { hit: false };
        }
        if (key === 'ArrowDown') {
            state.debugFocusIndex = (state.debugFocusIndex + 1) % insts.length;
            // Scroll Down if needed
            if (state.debugFocusIndex >= state.debugScrollOffset + visibleRows) {
                state.debugScrollOffset = state.debugFocusIndex - visibleRows + 1;
            } else if (state.debugFocusIndex === 0) {
                state.debugScrollOffset = 0;
            }
            return { hit: false };
        }
        if (inst) {
            if (key === 'ArrowLeft') {
                setTrackGain(inst.id, Math.max(0, inst.gain - 0.05));
                return { hit: false };
            }
            if (key === 'ArrowRight') {
                setTrackGain(inst.id, Math.min(2.0, inst.gain + 0.05));
                return { hit: false };
            }
            if (key === ' ') {
                toggleTrackManual(inst.id);
                return { hit: false };
            }
        }
        if (key === 'w' || key === 'W') {
            const waves = [1, 3, 5, 7, 10];
            const currIdx = waves.indexOf(diag.wave);
            const nextWave = waves[(currIdx + 1) % waves.length];
            debugForceWave(nextWave);
            return { hit: false };
        }
    }

    // ── TITLE CONSOLE HANDLING ──
    if (state.phase === 'title') {
        if (key === 'Enter') {
            const cmd = state.titleInput.trim().toUpperCase();
            state.titleInput = ""; // Clear input immediately
            
            if (state.titleExitConfirm) {
                if (cmd === 'Y') {
                    state.phase = 'exit';
                } else {
                    state.titleExitConfirm = false;
                }
                return { hit: false };
            }

            if (cmd === 'CLASSIC') {
                startGame(state);
            } else if (cmd === 'EXIT') {
                state.titleExitConfirm = true;
            } else {
                state.titleError = 'ERROR: UNKNOWN COMMAND';
                setTimeout(() => { if (state.phase === 'title') state.titleError = ""; }, 2000);
            }
            return { hit: false };
        }
        
        if (key === 'Backspace') {
            state.titleInput = state.titleInput.slice(0, -1);
            return { hit: false };
        }
        
        if (key.length === 1 && /[a-zA-Z0-9 ]/.test(key) && state.titleInput.length < 12) {
            state.titleInput += key.toUpperCase();
            return { hit: false };
        }
        return { hit: false };
    }

    // ── PAUSE CONSOLE HANDLING ──
    if (state.isPaused) {
        if (key === 'Enter') {
            const cmd = state.pauseInput.trim().toUpperCase();
            state.pauseInput = ""; // Clear for next time
            
            if (state.isPauseConfirm) {
                if (cmd === 'Y') {
                    state.phase = 'exit';
                } else {
                    state.isPauseConfirm = false;
                }
                return { hit: false };
            }

            if (cmd === 'GO') {
                state.isPaused = false;
            } else if (cmd === 'RESET') {
                startGame(state);
                state.isPaused = false;
                state.needsSoundReset = true; // Signal the Scene to restart the clock
            } else if (cmd === 'HOME') {
                state.phase = 'title';
                state.isPaused = false;
            } else if (cmd === 'EXIT') {
                state.isPauseConfirm = true;
            } else if (cmd === 'GOD') {
                state.debugMode = !state.debugMode;
                state.isPaused = false;
            }
            return { hit: false };
        }
        
        if (key === 'Backspace') {
            state.pauseInput = state.pauseInput.slice(0, -1);
            return { hit: false };
        }
        
        if (key.length === 1 && /[a-zA-Z0-9 ]/.test(key)) {
            state.pauseInput += key.toUpperCase();
            return { hit: false };
        }
        return { hit: false };
    }

    // ── GAME OVER CONSOLE HANDLING ──
    if (state.phase === 'gameover') {
        if (key === 'Enter') {
            const cmd = state.gameOverInput.trim().toUpperCase();
            if (cmd === 'RESET') {
                startGame(state);
            } else if (cmd === 'HOME') {
                state.phase = 'title';
            } else {
                state.gameOverError = 'ERROR: UNKNOWN COMMAND';
                setTimeout(() => { if (state.phase === 'gameover') state.gameOverError = ""; }, 2000);
            }
            state.gameOverInput = "";
            return { hit: false };
        }
        
        if (key === 'Backspace') {
            state.gameOverInput = state.gameOverInput.slice(0, -1);
            return { hit: false };
        }
        
        if (key.length === 1 && /[a-zA-Z0-9 ]/.test(key) && state.gameOverInput.length < 12) {
            state.gameOverInput += key.toUpperCase();
            return { hit: false };
        }
        return { hit: false };
    }

    if (state.phase !== 'playing') return { hit: false };

    // Find the enemy with the matching first letter that is closest to center
    const pressedLetter = key.toUpperCase();
    if (!LETTERS.includes(pressedLetter)) return { hit: false };

    // Trigger Firing Animations (Muzzle Flash / Recoil)
    state.shootJuice = 1.0;
    playShoot(); // FIRE!

    // Find the closest enemy whose FIRST letter matches
    const candidates = state.enemies
        .filter(e => e.word[0] === pressedLetter)
        .sort((a, b) => {
            const distA = (a.x - CENTER_X) ** 2 + (a.y - CENTER_Y) ** 2;
            const distB = (b.x - CENTER_X) ** 2 + (b.y - CENTER_Y) ** 2;
            return distA - distB;
        });

    if (candidates.length === 0) {
        // Miss — break streak
        state.streak = 0;
        playMiss(); // CRITICAL: Play miss sound
        updateMusic(state, 0); // Reset BPM immediately
        return { hit: false };
    }

    const closest = candidates[0];

    // Spawn Bullet from the gun tip (physically correct origin)
    const gunOffset = 10 * PX;
    const spawnX = CENTER_X + Math.cos(state.playerRotation) * gunOffset;
    const spawnY = CENTER_Y + Math.sin(state.playerRotation) * gunOffset;

    // ── Deep Voxel Targeting (Identify an active voxel in the grid) ──
    const activeVoxels: {r: number, c: number}[] = [];
    for(let r=0; r<16; r++) {
        for(let c=0; c<16; c++) {
            if (closest.grid[r][c] > 0) activeVoxels.push({r, c});
        }
    }
    
    // Fallback if somehow no voxels left
    const targetP = activeVoxels.length > 0 
        ? activeVoxels[Math.floor(Math.random() * activeVoxels.length)] 
        : {r: 8, c: 8};

    // Calculate World Position of that specific voxel (Relative to center)
    const s = PX;
    const lX = (targetP.c - 8) * s * closest.scale;
    const lY = (targetP.r - 8) * s * closest.scale;
    const targetX = closest.x + lX;
    const targetY = closest.y + lY;

    const bullet: Bullet = {
        id: state.nextBulletId++,
        fromX: spawnX,
        fromY: spawnY,
        toX: targetX,
        toY: targetY,
        progress: 0,
        letter: pressedLetter,
        hitR: targetP.r,
        hitC: targetP.c,
        targetEnemyId: closest.id
    };
    state.bullets.push(bullet);

    // ── Record immediate hit in word state ──
    closest.word = closest.word.substring(1);
    closest.slowTime = 0.5; // Stun alien
    state.streakJuice = 1.0; 

    // (Actual destruction 'carve' is moved to bullet impact in updateGame)
    
    if (closest.word.length > 0) {
        state.score += 2;
    } else {
        // ... (Keep the score logic for the final kill)
        // ── Fully obliterate ──
        obliterateAlien(state, closest);
        const hitEnemy = closest;
        state.enemies = state.enemies.filter(e => e.id !== closest!.id);

        // Combo progression
        state.streak++;
        state.streakJuice = 1.0; 
        if (state.streak > state.bestStreak) state.bestStreak = state.streak;
        
        // Multiplier-Based Scoring
        // 1: 11, 2: 24, 3: 83, 4: 122
        let basePoints = 10;
        if (hitEnemy.originalLength === 1) basePoints = 11;
        else if (hitEnemy.originalLength === 2) basePoints = 24;
        else if (hitEnemy.originalLength === 3) basePoints = 83;
        else if (hitEnemy.originalLength >= 4) basePoints = 122;

        const totalEarned = basePoints * Math.max(1, state.streak);
        state.score += totalEarned;
        state.lastKillTime = state.gameTime;

        return { hit: true, enemy: hitEnemy };
    }

    return { hit: true, enemy: closest };
}

// ─── Voxel Dismemberment Engine ───

function carveAlien(state: GameState, enemy: Enemy, hitR: number, hitC: number, amount: number) {
    const s = PX;
    
    // Set the impact origin for the Ripple FX in Renderer
    enemy.lastHitR = hitR;
    enemy.lastHitC = hitC;
    enemy.lastHitTime = state.gameTime;
    enemy.lastHitStreak = state.streak;

    let removed = 0;
    const goal = 16 * 16 * amount;

    // Destructive blast around specifically targeted voxel
    for (let r = 0; r < 16; r++) {
        for (let c = 0; c < 16; c++) {
            if (enemy.grid[r][c] > 0) {
                const distSq = (r - hitR) ** 2 + (c - hitC) ** 2;
                if (distSq < (3) ** 2) { // 3-voxel radius crater
                    spawnParticlesFromPixel(state, enemy.x + (c-8)*s*enemy.scale, enemy.y + (r-8)*s*enemy.scale, 0, enemy.grid[r][c], enemy.colorMap);
                    enemy.grid[r][c] = 0;
                    removed++;
                    if (removed >= goal) return;
                }
            }
        }
    }
}

function obliterateAlien(state: GameState, enemy: Enemy) {
    const s = PX;
    for (let r = 0; r < 16; r++) {
        for (let c = 0; c < 16; c++) {
            if (enemy.grid[r][c] > 0) {
                // Optimization: skip 50% of voxels for performance during mass explosions
                if (Math.random() < 0.5) {
                    spawnParticlesFromPixel(state, enemy.x + (c-8)*s*enemy.scale, enemy.y + (r-8)*s*enemy.scale, 0, enemy.grid[r][c], enemy.colorMap);
                }
                enemy.grid[r][c] = 0;
            }
        }
    }
}
