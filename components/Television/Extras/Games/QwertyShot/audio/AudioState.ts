import { KickRecipe, BassRecipe, ArpRecipe, ShootRecipe, ClapRecipe, HatRecipe, StabRecipe, FXRecipe, PadRecipe, BulletEvolution } from './AudioTypes';

// Scale Definition generator
export const NOTES = {
    C: 65.41, Cs: 69.30, D: 73.42, Ds: 77.78, E: 82.41, F: 87.31,
    Fs: 92.50, G: 97.99, Gs: 103.83, A: 110.00, As: 116.54, B: 123.47
};

export let currentScale: number[] = [NOTES.G, NOTES.A, NOTES.As, NOTES.C, NOTES.D, NOTES.Ds, NOTES.F];

export const debugGains: Record<string, number> = {
    kick: 1.0, bassLine: 1.0, claps: 1.0, closedHats: 1.0, openHats: 1.0, shaker: 1.0,
    padEternal: 2.0, fxZaps: 0.6, arpeggiator: 1.0, chordStabs: 1.0, acidBass: 2.0, acidArp: 2.0, acidStab: 2.0
};
export const manualTrackOverrides = new Map<string, boolean>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export let softClipCurve: any | null = null;
export function getSoftClipCurve(amount: number = 20) {
    if (softClipCurve) return softClipCurve;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const k = amount, n = 44100, curve = new Float32Array(n) as any, deg = Math.PI / 180;
    for (let i = 0; i < n; ++i) {
        const x = i * 2 / n - 1;
        // Smoother, warmer saturation curve
        curve[i] = (3 + k) * Math.atan(x * 0.8) * 20 * deg / (Math.PI + k * Math.abs(Math.sin(x)));
    }
    softClipCurve = curve;
    return softClipCurve;
}

export let nextNoteTime = 0.0;
export let currentWave = 1;
export let currentStreak = 0;
export let isMusicPlaying = false;
export let stepCounter = 0;
export let schedulerTimer: number;
export let currentBPM = 110;
export let musicStartTime = 0;
export let isPausedInternally = false;
export const setIsPausedInternally = (v: boolean) => { isPausedInternally = v; };

export let bassPattern: (number | null)[] = Array(64).fill(null);
export let arpPattern: (number | null)[] = Array(64).fill(null);
export let chordStabPattern: (number | null)[] = Array(64).fill(null);
export let zapPattern: (boolean | null)[] = Array(64).fill(null);

export let activeFXPool: FXRecipe[] = [];
export let fxPoolIndex: number = 0;
export let fxRecipe: FXRecipe;

export let kickRecipe: KickRecipe = { name: '808', wave: 'sine', startFreq: 100, endFreq: 30, decay: 0.35, clickLayer: false, distortion: false, noiseLayer: false, filterCutoff: 2500, rumble: 0.5, clickFreq: 150 };
export let bassRecipe: BassRecipe = { name: 'sub', wave: 'sine', wave2: null, detuneCents: 0, filterType: 'lowpass', filterQ: 1, filterCutoffStart: 300, filterCutoffEnd: 100, filterDecay: 0.12, decay: 0.15, volume: 0.45, useFM: false, fmRatio: 1, fmDepth: 0, lfoFreq: 2.0, lfoDepth: 200 };
export let arpRecipe: ArpRecipe = { name: 'classic', wave: 'square', wave2: null, detuneCents: 0, filterCutoff: 4000, filterQ: 1, filterDecay: 0, useFM: false, fmRatio: 1, fmDepth: 0, volume: 0.08 };
export let shootRecipe: ShootRecipe = { name: 'laser', wave: 'square', startFreq: 800, endFreq: 400, duration: 0.08, useFM: true, fmWave: 'sawtooth', fmRatio: 3, fmDepth: 800, noiseLayer: true, volume: 0.08 };
export let clapRecipe: ClapRecipe = { name: 'standard', filterFreq: 1800, filterQ: 1, multiTap: true, tonal: false, tonalFreq: 200, decay: 0.15 };
export let hatRecipe: HatRecipe = { name: 'crispy', hpFreq: 7500, bpFreq: 9000, bpQ: 1.2, decay: 0.03, tonal: false, tonalFreq: 8000 };
export let stabRecipe: StabRecipe = { name: 'basic', wave: 'triangle', wave2: null, detuneCents: 0, filterCutoff: 4000, filterQ: 1 };
export let padRecipe: PadRecipe;
export let padRecipes: PadRecipe[] = []; 
export let activePadGain: GainNode | null = null; 
export let activePadOscs: OscillatorNode[] = []; 
export let activePadRecipeName: string = "";    
export let padTriggeredInThisRun: boolean = false; 
export let lastProcessedWave: number = -1;       

export let pendingWave: number | null = null;
export let transitionSilenceCounter = 0;

export let kickBaseFreq = 50;

export let arrangementDeck: string[] = [];
export const activeTracks: Set<string> = new Set();
export let mutationDeck: string[] = [];
export let activeMutations: Set<string> = new Set();

export let currentBulletEvolution: BulletEvolution = 'echoSniper';
export let streakMilestones: { threshold: number, active: boolean }[] = [];

export let slowAttackModulatorVolume = 0;

// Setters to interact with state safely
export function setNextNoteTime(val: number) { nextNoteTime = val; }
export function setCurrentWave(val: number) { currentWave = val; }
export function setCurrentStreak(val: number) { currentStreak = val; }
export function setIsMusicPlaying(val: boolean) { isMusicPlaying = val; }
export function setStepCounter(val: number) { stepCounter = val; }
export function setSchedulerTimer(val: number) { schedulerTimer = val; }
export function setCurrentBPM(val: number) { currentBPM = val; }
export function setMusicStartTime(val: number) { musicStartTime = val; }
export function setKickBaseFreq(val: number) { kickBaseFreq = val; }
export function setSlowAttackModulatorVolume(val: number) { slowAttackModulatorVolume = val; }
export function setLastProcessedWave(val: number) { lastProcessedWave = val; }
export function setPendingWave(val: number | null) { pendingWave = val; }
export function setTransitionSilenceCounter(val: number) { transitionSilenceCounter = val; }
export function setPadTriggeredInThisRun(val: boolean) { padTriggeredInThisRun = val; }
export function setActivePadGain(val: GainNode | null) { activePadGain = val; }
export function setActivePadOscs(val: OscillatorNode[]) { activePadOscs = val; }
export function setActivePadRecipeName(val: string) { activePadRecipeName = val; }

export function setScale(val: number[]) { currentScale = val; }
export function setBassPattern(val: (number | null)[]) { bassPattern = val; }
export function setArpPattern(val: (number | null)[]) { arpPattern = val; }
export function setChordStabPattern(val: (number | null)[]) { chordStabPattern = val; }
export function setZapPattern(val: (boolean | null)[]) { zapPattern = val; }
export function setFxPoolIndex(val: number) { fxPoolIndex = val; }
export function setActiveFXPool(val: FXRecipe[]) { activeFXPool = val; }

export function setKickRecipe(val: KickRecipe) { kickRecipe = val; }
export function setBassRecipe(val: BassRecipe) { bassRecipe = val; }
export function setArpRecipe(val: ArpRecipe) { arpRecipe = val; }
export function setShootRecipe(val: ShootRecipe) { shootRecipe = val; }
export function setClapRecipe(val: ClapRecipe) { clapRecipe = val; }
export function setHatRecipe(val: HatRecipe) { hatRecipe = val; }
export function setStabRecipe(val: StabRecipe) { stabRecipe = val; }
export function setPadRecipe(val: PadRecipe) { padRecipe = val; }
export function setMutationDeck(val: string[]) { mutationDeck = val; }
export function setCurrentBulletEvolution(val: BulletEvolution) { currentBulletEvolution = val; }
export function setStreakMilestones(val: { threshold: number, active: boolean }[]) { streakMilestones = val; }

export let hitSynthConfig = { carrier: 'square' as OscillatorType, modulator: 'sine' as OscillatorType, fmRatio: 2, fmDepth: 400, attack: 0.05, decay: 0.15, pitchEnvelopeType: 'whip' as import('./AudioTypes').PitchEnvelope };
