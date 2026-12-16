// ─── QwertyShot Type Definitions ───

export interface Enemy {
    id: number;
    word: string;      // Sequence of remaining letters to type
    originalLength: number; // For scoring
    x: number;
    y: number;
    speed: number;
    angle: number;
    spawnTime: number;
    scale: number;     // spawn-in animation 0→1
    grid: number[][];  // Voxel data (0 = empty, >0 = color index)
    colorMap: Record<number, string>; // Maps numeric grid values to hex colors
    slowTime: number;  // >0 when recently hit
    lastHitR: number; // Row index of first impact
    lastHitC: number; // Col index of first impact
    lastHitTime: number; 
    lastHitStreak: number;
}

export interface Bullet {
    id: number;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    progress: number; // 0→1 travel animation
    letter: string;
    hitR: number;     // Targeted voxel row
    hitC: number;     // Targeted voxel col
    targetEnemyId: number; // ID of the alien this bullet is hitting
}

export interface Particle {
    x: number;
    y: number;
    z: number;        // Height off the ground (for bouncing)
    dx: number;       // Ground velocity X
    dy: number;       // Ground velocity Y
    dz: number;       // Vertical velocity
    life: number;
    maxLife: number;
    color: string;
    size: number;
    bounce: number;   // 0-1 multiplier when hitting ground (z=0)
}

export type GamePhase = 'title' | 'playing' | 'gameover' | 'exit';

export interface GameState {
    phase: GamePhase;
    score: number;
    highScore: number;
    wave: number;
    enemies: Enemy[];
    bullets: Bullet[];
    particles: Particle[];
    spawnTimer: number;
    spawnInterval: number;
    playerRotation: number;
    streak: number;
    bestStreak: number;
    gameTime: number;
    nextEnemyId: number;
    nextBulletId: number;
    lastKillTime: number;
    baseSpeed: number;
    spawnCount: number;
    isPauseConfirm: boolean;
    streakJuice: number;
    shootJuice: number; 
    rotationLockTimer: number; 
    isPaused: boolean;
    pauseInput: string;
    timeScale: number; 
    needsSoundReset: boolean;
    titleInput: string;
    titleError: string;
    gameOverInput: string;
    gameOverError: string;
    debugFocusIndex: number; // For Sound Lab Mixer navigation
    debugScrollOffset: number; // Scroll index for tracks
    pendingWaveSync?: number | null;
    debugMode: boolean; // [NEW] For testing and audio analysis
    titleExitConfirm: boolean; // Confirmation before exiting from title
}

// Game canvas dimensions (retro resolution)
export const GAME_W = 512;
export const GAME_H = 384;
export const CENTER_X = GAME_W / 2;
export const CENTER_Y = GAME_H / 2;
export const PX = 2; // pixel scale for retro feel
export const KILL_RADIUS = 18;
export const SPAWN_RADIUS = 240;
export const LETTERS = 'ABCDEFGHIJKLMNOPRSTUVWXYZ'; // excludes Q
