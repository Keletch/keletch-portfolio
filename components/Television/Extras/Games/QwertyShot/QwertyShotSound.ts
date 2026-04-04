// ─── QwertyShot Master-Grade Harmonic Audio Engine ───
// Uses Web Audio API with a Virtual Mixing Desk.

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    return audioCtx;
}

// ─── VIRTUAL MIXING DESK ───
let masterBus: GainNode | null = null;
let masterSaturation: WaveShaperNode | null = null;
let masterEQ: BiquadFilterNode | null = null;
let masterHighShelf: BiquadFilterNode | null = null;
let compressor: DynamicsCompressorNode | null = null;
let reverbBus: ConvolverNode | null = null;
let reverbGain: GainNode | null = null;

// FX Buses for Beautiful Streaks
// Saturation removed by request
let hyperChorusDelay: DelayNode | null = null;
let hyperChorusWet: GainNode | null = null;
let bulletChorusWet: GainNode | null = null;

let globalWashOutFilter: BiquadFilterNode | null = null;
let globalTranceGater: GainNode | null = null;

let shimmerReverbFilter: BiquadFilterNode | null = null;
let shimmerWet: GainNode | null = null;
let bulletShimmerWet: GainNode | null = null;

let delayWet: GainNode | null = null;
let bulletDelayWet: GainNode | null = null;
let delayFeedback: GainNode | null = null;
let pingPongDelay: DelayNode | null = null;

let filterLFO: OscillatorNode | null = null;
let filterLFOWetGain: GainNode | null = null; // Controls depth of LFO
let globalAutoFilter: BiquadFilterNode | null = null;
 
// ─── TECHNOLOGY OF THE "PUMP" (Sidechain & Rumble) ───
let instrumentBus: GainNode | null = null;
let kickBus: GainNode | null = null;
let ambientBus: GainNode | null = null;
let fxBus: GainNode | null = null;          // [NEW] Dedicated FX Bus
let rumbleBus: GainNode | null = null;
let preMaster: GainNode | null = null;
let sidechainCompressor: DynamicsCompressorNode | null = null;
let ambientSidechain: DynamicsCompressorNode | null = null;
let fxSidechain: DynamicsCompressorNode | null = null; // [NEW] Dedicated FX Sidechain

// Scale Definition generator
const NOTES = {
    C: 65.41, Cs: 69.30, D: 73.42, Ds: 77.78, E: 82.41, F: 87.31,
    Fs: 92.50, G: 97.99, Gs: 103.83, A: 110.00, As: 116.54, B: 123.47
};

let currentScale: number[] = [NOTES.G, NOTES.A, NOTES.As, NOTES.C, NOTES.D, NOTES.Ds, NOTES.F];

// ─── ADVANCED DEBUG MIXER STATE ───
const debugGains: Record<string, number> = {
    kick: 1.0,
    bassLine: 1.0,
    claps: 1.0,
    closedHats: 1.0,
    openHats: 1.0,
    shaker: 1.0,
    padEternal: 2.0,
    fxZaps: 0.6,
    arpeggiator: 1.0,
    chordStabs: 1.0,
    acidBass: 2.0,
    acidArp: 2.0,
    acidStab: 2.0
};
const manualTrackOverrides = new Map<string, boolean>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let softClipCurve: any | null = null;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function getSoftClipCurve(amount: number = 20) {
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

function initStudio(): { ctx: AudioContext, masterBus: GainNode, reverbBus: ConvolverNode } {
    const ctx = getCtx();

    if (!masterBus || !reverbBus) {
        // Final Polish Master Chain
        const preMaster = ctx.createGain();
        globalWashOutFilter = ctx.createBiquadFilter();
        globalWashOutFilter.type = 'lowpass';
        globalWashOutFilter.frequency.value = 20000; // Inactive (fully open)

        globalTranceGater = ctx.createGain();
        globalTranceGater.gain.value = 1;

        // --- PROFESSIONAL MASTERING CHAIN (Keeping it Clean) ---

        // 3. MASTER COMPRESSOR (Glue)
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-18, ctx.currentTime);
        compressor.knee.setValueAtTime(20, ctx.currentTime);
        compressor.ratio.setValueAtTime(2.5, ctx.currentTime);
        compressor.attack.setValueAtTime(0.04, ctx.currentTime);
        compressor.release.setValueAtTime(0.15, ctx.currentTime);

        // 4. MASTER SATURATION (Soft Clipper)
        masterSaturation = ctx.createWaveShaper();
        masterSaturation.curve = getSoftClipCurve(10); // Even lower saturation
        masterSaturation.oversample = '4x';

        bathroomFilter = ctx.createBiquadFilter();
        bathroomFilter.type = 'lowpass';
        bathroomFilter.frequency.value = 20000;
        bathroomFilter.Q.value = 1;

        // Chain: 
        // 1. instrumentBus -> Sidechain -> masterBus
        // 2. kickBus -> masterBus
        instrumentBus = ctx.createGain();
        kickBus = ctx.createGain();
 
        // Sidechain compressor for the "Pump"
        sidechainCompressor = ctx.createDynamicsCompressor();
        sidechainCompressor.threshold.setValueAtTime(-14, ctx.currentTime);
        sidechainCompressor.knee.setValueAtTime(30, ctx.currentTime);
        sidechainCompressor.ratio.setValueAtTime(6, ctx.currentTime); 
        sidechainCompressor.attack.setValueAtTime(0.003, ctx.currentTime); 
        sidechainCompressor.release.setValueAtTime(0.12, ctx.currentTime);
 
        instrumentBus.connect(sidechainCompressor).connect(preMaster);
        kickBus.connect(preMaster);
 
        // Ambient Glue Chain (Mist & Mystery)
        ambientBus = ctx.createGain();
        ambientSidechain = ctx.createDynamicsCompressor();
        ambientSidechain.threshold.setValueAtTime(-25, ctx.currentTime); // Deep but soft
        ambientSidechain.knee.setValueAtTime(40, ctx.currentTime);
        ambientSidechain.ratio.setValueAtTime(4, ctx.currentTime); // Gentle ratio
        ambientSidechain.attack.setValueAtTime(0.015, ctx.currentTime); // Slower "fade" duck
        ambientSidechain.release.setValueAtTime(0.25, ctx.currentTime); // Breathier return
 
        ambientBus.connect(ambientSidechain).connect(preMaster);
 
        // 5. FX BUS (Mystery & Distance)
        fxBus = ctx.createGain();
        fxSidechain = ctx.createDynamicsCompressor();
        fxSidechain.threshold.setValueAtTime(-28, ctx.currentTime);
        fxSidechain.knee.setValueAtTime(30, ctx.currentTime);
        fxSidechain.ratio.setValueAtTime(3, ctx.currentTime);
        fxSidechain.attack.setValueAtTime(0.01, ctx.currentTime);
        fxSidechain.release.setValueAtTime(0.2, ctx.currentTime);
        
        // DISTANCE EQ: High-cut at 4000Hz to make sounds feel "inside the walls"
        const fxDistanceEQ = ctx.createBiquadFilter();
        fxDistanceEQ.type = 'lowpass';
        fxDistanceEQ.frequency.setValueAtTime(6000, ctx.currentTime);
        fxDistanceEQ.Q.value = 0.5;

        fxBus.connect(fxSidechain).connect(fxDistanceEQ).connect(preMaster);

        // Rumble Bus
        rumbleBus = ctx.createGain();
        rumbleBus.gain.value = 0.5;
        const rumbleLPF = ctx.createBiquadFilter();
        rumbleLPF.type = 'lowpass';
        rumbleLPF.frequency.value = 60;
        rumbleBus.connect(rumbleLPF).connect(preMaster);
 
        const headRoomGain = ctx.createGain();
        headRoomGain.gain.value = 0.9; 
 
        preMaster.connect(headRoomGain)
            .connect(globalWashOutFilter)
            .connect(globalTranceGater)
            .connect(compressor)
            .connect(masterSaturation)
            .connect(bathroomFilter)
            .connect(ctx.destination);

        masterBus = preMaster;

        reverbBus = ctx.createConvolver();
        const rate = ctx.sampleRate;
        const length = rate * 2.5;
        const impulse = ctx.createBuffer(2, length, rate);
        const left = impulse.getChannelData(0);
        const right = impulse.getChannelData(1);
        for (let i = 0; i < length; i++) {
            const decay = Math.pow(1 - i / length, 4);
            left[i] = (Math.random() * 2 - 1) * decay * 0.5;
            right[i] = (Math.random() * 2 - 1) * decay * 0.5;
        }
        reverbBus.buffer = impulse;
        reverbGain = ctx.createGain();
        reverbGain.gain.value = 0.15; // Lower default reverb for clarity
        reverbBus.connect(reverbGain);
        reverbGain.connect(masterBus);
        
        // --- 2. Ping-Pong Delay Bus (3/16th sync)
        pingPongDelay = ctx.createDelay(1.0);
        pingPongDelay.delayTime.value = 0.375;
        delayFeedback = ctx.createGain();
        delayFeedback.gain.value = 0.4;
        pingPongDelay.connect(delayFeedback);
        delayFeedback.connect(pingPongDelay);
        delayWet = ctx.createGain();
        delayWet.gain.value = 0.12; // Base Beautiful Delay for Music
        bulletDelayWet = ctx.createGain();
        bulletDelayWet.gain.value = 0; // Only for Bullet Streaks

        pingPongDelay.connect(delayWet).connect(masterBus);
        pingPongDelay.connect(bulletDelayWet).connect(masterBus);
        delayWet.connect(reverbBus);
        bulletDelayWet.connect(reverbBus);

        // --- 3. Hyper-Chorus Bus (Wide, Thick)
        hyperChorusDelay = ctx.createDelay();
        hyperChorusDelay.delayTime.value = 0.02;
        hyperChorusWet = ctx.createGain();
        hyperChorusWet.gain.value = 0.05; // Base Width for Music
        bulletChorusWet = ctx.createGain();
        bulletChorusWet.gain.value = 0; // Only for Bullet Streaks

        hyperChorusDelay.connect(hyperChorusWet).connect(masterBus);
        hyperChorusDelay.connect(bulletChorusWet).connect(masterBus);

        // --- 4. Shimmer Reverb Bus
        shimmerReverbFilter = ctx.createBiquadFilter();
        shimmerReverbFilter.type = 'highpass';
        shimmerReverbFilter.frequency.value = 1200;
        shimmerWet = ctx.createGain();
        shimmerWet.gain.value = 0.15; // Base Atmosphere for Music
        bulletShimmerWet = ctx.createGain();
        bulletShimmerWet.gain.value = 0; // Only for Bullet Streaks

        shimmerReverbFilter.connect(shimmerWet).connect(reverbBus);
        shimmerReverbFilter.connect(bulletShimmerWet).connect(reverbBus);

        // --- 5. Auto-Filter LFO
        globalAutoFilter = ctx.createBiquadFilter();
        globalAutoFilter.type = 'lowpass';
        globalAutoFilter.frequency.value = 800;
        globalAutoFilter.Q.value = 4;

        filterLFO = ctx.createOscillator();
        filterLFO.type = 'sine';
        filterLFO.frequency.value = 1.5;
        filterLFO.start();

        filterLFOWetGain = ctx.createGain();
        filterLFOWetGain.gain.value = 0;

        filterLFO.connect(filterLFOWetGain);
        filterLFOWetGain.connect(globalAutoFilter.frequency);

        globalAutoFilter.connect(masterBus);
    }

    return { ctx, masterBus: masterBus as GainNode, reverbBus: reverbBus as ConvolverNode };
}

// ─── PROCEDURAL GENERATIVE ENGINE ───

let nextNoteTime = 0.0;
let currentWave = 1;
let currentStreak = 0;
let isMusicPlaying = false;
let stepCounter = 0;
let schedulerTimer: number;
let currentBPM = 110;
let musicStartTime = 0;

// Generative arrays (64 steps)
let bassPattern: (number | null)[] = [];
let arpPattern: (number | null)[] = [];
let chordStabPattern: (number | null)[] = [];
let zapPattern: (boolean | null)[] = [];

// Synth textures — Full Recipe System for Timbral Variety
type KickRecipe = {
    name: string;
    wave: OscillatorType;
    startFreq: number;
    endFreq: number;
    decay: number;
    clickLayer: boolean;        
    distortion: boolean;        
    noiseLayer: boolean;        
    filterCutoff: number;       
    rumble: number;             // Depth of the sidechained low-end reverb tail
    clickFreq: number;          // Initial transient frequency jump
};

type BassRecipe = {
    name: string;
    wave: OscillatorType;
    wave2: OscillatorType | null;  // Second oscillator for detuned/layered basses
    detuneCents: number;           // Detune of wave2 relative to wave
    filterType: BiquadFilterType;
    filterQ: number;
    filterCutoffStart: number;
    filterCutoffEnd: number;
    filterDecay: number;           // How fast the filter sweeps
    decay: number;
    volume: number;
    useFM: boolean;                
    fmRatio: number;
    fmDepth: number;
    lfoFreq: number;               // Organic movement of the filter
    lfoDepth: number;              // Intensity of the filter breathing
};

type ArpRecipe = {
    name: string;
    wave: OscillatorType;
    wave2: OscillatorType | null;  // For super-saw or layered arps
    detuneCents: number;
    filterCutoff: number;
    filterQ: number;
    filterDecay: number;          // 0 = no filter sweep, >0 = plucky
    useFM: boolean;
    fmRatio: number;
    fmDepth: number;
    volume: number;
};

type ShootRecipe = {
    name: string;
    wave: OscillatorType;
    startFreq: number;
    endFreq: number;
    duration: number;
    useFM: boolean;
    fmWave: OscillatorType;
    fmRatio: number;
    fmDepth: number;
    noiseLayer: boolean;
    volume: number;
};

type ClapRecipe = {
    name: string;
    filterFreq: number;
    filterQ: number;
    multiTap: boolean;   // Classic clap = multiple taps; false = single snap
    tonal: boolean;      // Mix in a pitched component
    tonalFreq: number;
    decay: number;
};

type HatRecipe = {
    name: string;
    hpFreq: number;      // Highpass frequency
    bpFreq: number;      // Bandpass center
    bpQ: number;
    decay: number;       // Envelope decay time constant
    tonal: boolean;      // Add metallic pitched component
    tonalFreq: number;
};

type StabRecipe = {
    name: string;
    wave: OscillatorType;
    wave2: OscillatorType | null;
    detuneCents: number;
    filterCutoff: number;
    filterQ: number;
};

type FXRecipe = {
    name: string;
    wave: OscillatorType;
    fmRatio: number;
    fmDepth: number;
    attack: number;    // Swell time
    decay: number;     // Tail time
    useFilter: boolean;
    filterFreq: number;
    useNoise: boolean;
    useShimmer: boolean;
    volume: number;
};

let activeFXPool: FXRecipe[] = [];
let fxPoolIndex: number = 0;

let fxRecipe: FXRecipe;

type PadRecipe = {
    name: string;
    wave: OscillatorType;
    wave2: OscillatorType | null;
    wave3: OscillatorType | null; // For 3-layered thickness
    detuneCents: number;
    filterStart: number;
    filterEnd: number;
    filterQ: number;
    attack: number;
    release: number;
    useVowels?: boolean; 
    vowelFreq?: number;  
    noiseMix: number;     // Professional mist/breath amount
    macroRandom: number;  // Seed for subtle design variations
    gateRhythm: 1 | 2 | 3 | 4; // Rhythm of the breathing gater
};

let kickRecipe: KickRecipe = { name: '808', wave: 'sine', startFreq: 100, endFreq: 30, decay: 0.35, clickLayer: false, distortion: false, noiseLayer: false, filterCutoff: 2500, rumble: 0.5, clickFreq: 150 };
let bassRecipe: BassRecipe = { name: 'sub', wave: 'sine', wave2: null, detuneCents: 0, filterType: 'lowpass', filterQ: 1, filterCutoffStart: 300, filterCutoffEnd: 100, filterDecay: 0.12, decay: 0.15, volume: 0.45, useFM: false, fmRatio: 1, fmDepth: 0, lfoFreq: 2.0, lfoDepth: 200 };
let arpRecipe: ArpRecipe = { name: 'classic', wave: 'square', wave2: null, detuneCents: 0, filterCutoff: 4000, filterQ: 1, filterDecay: 0, useFM: false, fmRatio: 1, fmDepth: 0, volume: 0.08 };
let shootRecipe: ShootRecipe = { name: 'laser', wave: 'square', startFreq: 800, endFreq: 400, duration: 0.08, useFM: true, fmWave: 'sawtooth', fmRatio: 3, fmDepth: 800, noiseLayer: true, volume: 0.08 };
let clapRecipe: ClapRecipe = { name: 'standard', filterFreq: 1800, filterQ: 1, multiTap: true, tonal: false, tonalFreq: 200, decay: 0.15 };
let hatRecipe: HatRecipe = { name: 'crispy', hpFreq: 7500, bpFreq: 9000, bpQ: 1.2, decay: 0.03, tonal: false, tonalFreq: 8000 };
let stabRecipe: StabRecipe = { name: 'basic', wave: 'triangle', wave2: null, detuneCents: 0, filterCutoff: 4000, filterQ: 1 };
let padRecipe: PadRecipe;
let padRecipes: PadRecipe[] = []; // New collection for variety
let activePadGain: GainNode | null = null; // Track and kill pad on death
let activePadOscs: OscillatorNode[] = []; // Extra safety for cleanup
let activePadRecipeName: string = "";    // One per run guard
let padTriggeredInThisRun: boolean = false; // Persistent run lock
let lastProcessedWave: number = -1;       // Anti-redundancy guard

// Transition Sync Logic
let pendingWave: number | null = null;
let transitionSilenceCounter = 0;

let kickBaseFreq = 50;

// Arrangement AI - Strictly Harmonic
let arrangementDeck: string[] = [];
const activeTracks: Set<string> = new Set();

// Volca Procedural Hit Engine Config
type PitchEnvelope = 'laserDown' | 'thump' | 'static' | 'whip';
let hitSynthConfig = {
    carrier: 'sine' as OscillatorType,
    modulator: 'square' as OscillatorType,
    fmRatio: 2.5,
    fmDepth: 1000,
    attack: 0.05,
    decay: 0.2,
    pitchEnvelopeType: 'laserDown' as PitchEnvelope
};

let slowAttackModulatorVolume = 0;

// Evolving Bullet Chains
type BulletEvolution = 'echoSniper' | 'shatterShot' | 'phaserBeam' | 'abyssCannon';
let currentBulletEvolution: BulletEvolution = 'echoSniper';


// For the Streak Riser (Alarm)
let streakMilestones: { threshold: number, active: boolean }[] = [];

let noiseBufferCache: AudioBuffer | null = null;
function getNoiseBuffer(ctx: AudioContext) {
    if (noiseBufferCache) return noiseBufferCache;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBufferCache = buf;
    return noiseBufferCache;
}

function randomizeInstrumentsAndTheory() {
    const root = NOTES.A; // FIXED ROOT

    // FIXED SCALE (Phrygian - Agresivo/Dark)
    const phrygianScale = [0, 1, 3, 5, 7, 8, 10];
    currentScale = phrygianScale.map(interval => root * Math.pow(2, (interval - 12) / 12));

    // ─── KICK RECIPES (Restored to Classic) ───
    const kickRecipes: KickRecipe[] = [
        { name: 'dark_sub', wave: 'sine', startFreq: 120, endFreq: 25, decay: 0.5, clickLayer: true, distortion: false, noiseLayer: false, filterCutoff: 400, rumble: 0.8, clickFreq: 250 },
        { name: 'distorted', wave: 'triangle', startFreq: 150, endFreq: 30, decay: 0.3, clickLayer: true, distortion: true, noiseLayer: false, filterCutoff: 3000, rumble: 0.4, clickFreq: 300 },
        { name: 'gabber', wave: 'square', startFreq: 220, endFreq: 20, decay: 0.2, clickLayer: true, distortion: true, noiseLayer: false, filterCutoff: 5000, rumble: 0.2, clickFreq: 450 },
        { name: 'industrial', wave: 'square', startFreq: 120, endFreq: 25, decay: 0.15, clickLayer: true, distortion: true, noiseLayer: true, filterCutoff: 4000, rumble: 0.6, clickFreq: 350 },
        { name: 'punchy_909', wave: 'sine', startFreq: 180, endFreq: 35, decay: 0.25, clickLayer: true, distortion: true, noiseLayer: false, filterCutoff: 2500, rumble: 0.5, clickFreq: 400 },
        { name: 'lofi_dark', wave: 'triangle', startFreq: 90, endFreq: 35, decay: 0.4, clickLayer: false, distortion: false, noiseLayer: true, filterCutoff: 600, rumble: 0.7, clickFreq: 150 },
        { name: 'deep_techno', wave: 'sine', startFreq: 80, endFreq: 28, decay: 0.6, clickLayer: false, distortion: false, noiseLayer: false, filterCutoff: 300, rumble: 0.9, clickFreq: 180 },
    ];
    // FIX: Always use Deep Techno as the rhythmic foundation
    kickRecipe = kickRecipes[Math.floor(Math.random() * kickRecipes.length)];
    kickBaseFreq = kickRecipe.startFreq * 0.5;

    // ─── BASS RECIPES (Restored to Classic) ───
    const bassRecipes: BassRecipe[] = [
        { name: 'acid', wave: 'sawtooth', wave2: null, detuneCents: 0, filterType: 'lowpass', filterQ: 12, filterCutoffStart: 3000, filterCutoffEnd: 100, filterDecay: 0.08, decay: 0.15, volume: 0.35, useFM: false, fmRatio: 1, fmDepth: 0, lfoFreq: 4.0, lfoDepth: 800 },
        { name: 'reese', wave: 'sawtooth', wave2: 'sawtooth', detuneCents: 7, filterType: 'lowpass', filterQ: 2, filterCutoffStart: 1200, filterCutoffEnd: 200, filterDecay: 0.15, decay: 0.20, volume: 0.30, useFM: false, fmRatio: 1, fmDepth: 0, lfoFreq: 0.5, lfoDepth: 150 },
    ];
    // FIX: Always use Acid as the identity center
    bassRecipe = bassRecipes[Math.floor(Math.random() * bassRecipes.length)];

    // ─── ARP RECIPES (Restored to Classic) ───
    const arpRecipes: ArpRecipe[] = [
        { name: 'classic', wave: 'square', wave2: null, detuneCents: 0, filterCutoff: 5000, filterQ: 1, filterDecay: 0, useFM: false, fmRatio: 1, fmDepth: 0, volume: 0.14 },
        { name: 'sync_saw', wave: 'sawtooth', wave2: 'sawtooth', detuneCents: 12, filterCutoff: 3500, filterQ: 4, filterDecay: 0.1, useFM: false, fmRatio: 1, fmDepth: 0, volume: 0.12 },
        { name: 'plucky_pulse', wave: 'pulse' as OscillatorType, wave2: null, detuneCents: 0, filterCutoff: 6000, filterQ: 2, filterDecay: 0.05, useFM: true, fmRatio: 2.0, fmDepth: 500, volume: 0.13 },
    ];
    arpRecipe = arpRecipes[Math.floor(Math.random() * arpRecipes.length)];

    // ─── SHOOT SFX RECIPES (Restored to Classic) ───
    shootRecipe = { name: 'laser_fm', wave: 'square', startFreq: 1200, endFreq: 100, duration: 0.12, useFM: true, fmWave: 'sawtooth', fmRatio: 3, fmDepth: 1200, noiseLayer: true, volume: 0.08 };

    // ─── CLAP RECIPES ───
    const clapRecipes: ClapRecipe[] = [
        { name: 'standard', filterFreq: 1800, filterQ: 1, multiTap: true, tonal: false, tonalFreq: 200, decay: 0.15 },
        { name: 'digital', filterFreq: 2500, filterQ: 3, multiTap: false, tonal: true, tonalFreq: 400, decay: 0.08 },
        { name: 'industrial', filterFreq: 1200, filterQ: 0.5, multiTap: true, tonal: true, tonalFreq: 150, decay: 0.25 },
    ];
    clapRecipe = clapRecipes[Math.floor(Math.random() * clapRecipes.length)];

    // ─── HAT RECIPES ───
    const hatRecipes: HatRecipe[] = [
        { name: 'crispy', hpFreq: 7500, bpFreq: 9000, bpQ: 1.2, decay: 0.03, tonal: false, tonalFreq: 8000 },
        { name: 'metallic', hpFreq: 6000, bpFreq: 12000, bpQ: 4.0, decay: 0.05, tonal: true, tonalFreq: 9500 },
        { name: 'analog', hpFreq: 5000, bpFreq: 7000, bpQ: 0.8, decay: 0.04, tonal: false, tonalFreq: 2000 },
    ];
    hatRecipe = hatRecipes[Math.floor(Math.random() * hatRecipes.length)];

    // ─── STAB RECIPES ───
    const stabRecipes: StabRecipe[] = [
        { name: 'detuned', wave: 'sawtooth' as OscillatorType, wave2: 'sawtooth' as OscillatorType, detuneCents: 10, filterCutoff: 3000, filterQ: 2 },
        { name: 'metallic_sq', wave: 'square' as OscillatorType, wave2: 'sine' as OscillatorType, detuneCents: 5, filterCutoff: 4500, filterQ: 10 },
        { name: 'chime', wave: 'triangle' as OscillatorType, wave2: 'square' as OscillatorType, detuneCents: 20, filterCutoff: 6000, filterQ: 1 },
    ];
    stabRecipe = stabRecipes[Math.floor(Math.random() * stabRecipes.length)];
    
    // ─── PAD RECIPES ───
    const padRecipesPool: PadRecipe[] = [
        { name: 'ghost_mist', wave: 'sine', wave2: 'triangle', wave3: null, detuneCents: 15, filterStart: 400, filterEnd: 800, filterQ: 1, attack: 2, release: 2, noiseMix: 0.25, macroRandom: 0.5, gateRhythm: [1, 2, 3, 4][Math.floor(Math.random() * 4)] as 1|2|3|4 },
        { name: 'void_echo', wave: 'sine', wave2: 'sine', wave3: 'sine', detuneCents: 30, filterStart: 200, filterEnd: 500, filterQ: 0.5, attack: 4, release: 4, noiseMix: 0.4, macroRandom: 0.8, gateRhythm: 1 },
        { name: 'industrial_breathe', wave: 'sawtooth', wave2: 'triangle', wave3: null, detuneCents: 5, filterStart: 100, filterEnd: 1500, filterQ: 2, attack: 1, release: 1, noiseMix: 0.1, macroRandom: 0.2, gateRhythm: 4 },
    ];
    padRecipe = padRecipesPool[Math.floor(Math.random() * padRecipesPool.length)];

    // ─── 20 DARK & MYSTERIOUS INDUSTRIAL FX (The Shadow Catalog) ───
    const DARK_FX_CATALOG: FXRecipe[] = [
        { name: 'void_whisper',     wave: 'sine',     fmRatio: 0.5,   fmDepth: 100,  attack: 2.5, decay: 5.0, useFilter: true,  filterFreq: 400,  useNoise: true,  useShimmer: true,  volume: 0.05 },
        { name: 'metallic_ghost',    wave: 'sine',     fmRatio: 12.1,  fmDepth: 3000, attack: 1.2, decay: 3.5, useFilter: true,  filterFreq: 6000, useNoise: false, useShimmer: true,  volume: 0.04 },
        { name: 'industrial_sigh',   wave: 'triangle', fmRatio: 1.4,   fmDepth: 800,  attack: 3.0, decay: 4.0, useFilter: true,  filterFreq: 800,  useNoise: true,  useShimmer: false, volume: 0.045 },
        { name: 'bio_pulse',        wave: 'sine',     fmRatio: 0.2,   fmDepth: 200,  attack: 1.5, decay: 4.5, useFilter: true,  filterFreq: 1200, useNoise: true,  useShimmer: false, volume: 0.05 },
        { name: 'circuit_shadow',   wave: 'square',   fmRatio: 4.5,   fmDepth: 6000, attack: 0.8, decay: 2.0, useFilter: true,  filterFreq: 8000, useNoise: false, useShimmer: true,  volume: 0.035 },
        { name: 'abyss_crawler',    wave: 'sine',     fmRatio: 0.05,  fmDepth: 50,   attack: 4.0, decay: 6.0, useFilter: true,  filterFreq: 250,  useNoise: true,  useShimmer: true,  volume: 0.055 },
        { name: 'neural_spark',     wave: 'sawtooth', fmRatio: 11.4,  fmDepth: 5000, attack: 0.5, decay: 1.5, useFilter: true,  filterFreq: 9000, useNoise: false, useShimmer: false, volume: 0.03 },
        { name: 'machinery_echo',   wave: 'sine',     fmRatio: 2.3,   fmDepth: 1500, attack: 2.0, decay: 4.0, useFilter: true,  filterFreq: 1500, useNoise: true,  useShimmer: true,  volume: 0.04 },
        { name: 'cold_shiver',      wave: 'triangle', fmRatio: 0.7,   fmDepth: 400,  attack: 1.8, decay: 3.8, useFilter: true,  filterFreq: 2000, useNoise: true,  useShimmer: false, volume: 0.04 },
        { name: 'static_swells',    wave: 'square',   fmRatio: 7.1,   fmDepth: 3000, attack: 0.4, decay: 1.0, useFilter: true,  filterFreq: 11000,useNoise: true,  useShimmer: false, volume: 0.03 },
        { name: 'deep_vent',        wave: 'sine',     fmRatio: 0.1,   fmDepth: 80,   attack: 5.0, decay: 7.0, useFilter: true,  filterFreq: 150,  useNoise: true,  useShimmer: true,  volume: 0.06 },
        { name: 'metallic_dist',    wave: 'sawtooth', fmRatio: 1.414, fmDepth: 4500, attack: 1.0, decay: 2.5, useFilter: true,  filterFreq: 3000, useNoise: false, useShimmer: true,  volume: 0.035 },
        { name: 'biological_hum',   wave: 'sine',     fmRatio: 5.5,   fmDepth: 300,  attack: 2.5, decay: 5.0, useFilter: true,  filterFreq: 1200, useNoise: true,  useShimmer: false, volume: 0.05 },
        { name: 'ghost_freq',       wave: 'sine',     fmRatio: 19.1,  fmDepth: 500,  attack: 1.2, decay: 3.5, useFilter: true,  filterFreq: 4500, useNoise: false, useShimmer: true,  volume: 0.04 },
        { name: 'industrial_mist',  wave: 'triangle', fmRatio: 0.4,   fmDepth: 600,  attack: 3.5, decay: 6.5, useFilter: true,  filterFreq: 600,  useNoise: true,  useShimmer: true,  volume: 0.055 },
        { name: 'void_sonar',       wave: 'sine',     fmRatio: 0.33,  fmDepth: 120,  attack: 4.5, decay: 8.0, useFilter: true,  filterFreq: 3500, useNoise: false, useShimmer: true,  volume: 0.045 },
        { name: 'circuit_static',   wave: 'square',   fmRatio: 9.8,   fmDepth: 7000, attack: 0.6, decay: 0.8, useFilter: true,  filterFreq: 12000,useNoise: true,  useShimmer: false, volume: 0.025 },
        { name: 'abyss_pulse',      wave: 'triangle', fmRatio: 0.15,  fmDepth: 180,  attack: 2.0, decay: 5.5, useFilter: true,  filterFreq: 500,  useNoise: true,  useShimmer: true,  volume: 0.05 },
        { name: 'neural_drift',     wave: 'sine',     fmRatio: 0.8,   fmDepth: 250,  attack: 3.0, decay: 4.5, useFilter: true,  filterFreq: 2500, useNoise: true,  useShimmer: true,  volume: 0.04 },
        { name: 'final_ghost',      wave: 'sine',     fmRatio: 1.0,   fmDepth: 1000, attack: 1.5, decay: 3.5, useFilter: true,  filterFreq: 1800, useNoise: true,  useShimmer: true,  volume: 0.05 },
        { name: 'acid_glitch',      wave: 'sawtooth', fmRatio: 2.1,   fmDepth: 400,  attack: 1.5, decay: 4.5, useFilter: true,  filterFreq: 1200, useNoise: false, useShimmer: true,  volume: 0.057 }
    ];

    // Pick 10 unique from 20
    const shuffledCatalog = [...DARK_FX_CATALOG].sort(() => Math.random() - 0.5);
    activeFXPool = shuffledCatalog.slice(0, 10);
    fxPoolIndex = 0;

    // ─── 10 HARMONIC FX PATTERNS (64-Step Rhythmic Library) ───
    const fxPatterns: (boolean | null)[][] = [
        // 0: Sparse Anchor (Abyssal/Atmospheric) - 1 hit in 64 steps
        Array(64).fill(false).map((_, i) => [10].includes(i)),
        // 1: Mechanical Sync (Industrial/Bio) - 1 hit
        Array(64).fill(false).map((_, i) => [2].includes(i)),
        // 2: Glitch Cluster (Neural/Pulse) - 1 hit 
        Array(64).fill(false).map((_, i) => [36].includes(i)),
        // 3: Offbeat Ghost (Sonar/Shimmer) - 1 hit
        Array(64).fill(false).map((_, i) => [46].includes(i)),
        // 4: The 16th Crawler (Static/Machinery) - 1 hit
        Array(64).fill(false).map((_, i) => [63].includes(i)),
        // 5: Double Tap (Flare/Snap) - 1 hit
        Array(64).fill(false).map((_, i) => [24].includes(i)),
        // 6: Abrupt Industrial (Void) - 1 hit
        Array(64).fill(false).map((_, i) => [32].includes(i)),
        // 7: Random Sparse (Default) - Disciplined probability (1% per step)
        Array(64).fill(false).map((_, i) => (Math.random() < 0.01)),
        // 8: Poly-Rhythm (Organic) - 1 hit
        Array(64).fill(false).map((_, i) => [12].includes(i)),
        // 9: Frequency Swells (Static) - 1 hit per cycle
        Array(64).fill(false).map((_, i) => [60].includes(i)),
    ];

    // THE HARMONY SELECTOR (Vibe Matcher)
    // Match the first recipe in the pool to a specifically curated pattern
    let patternIdx = 7; // Default
    const name = activeFXPool[0]?.name || "";
    if (name === 'void_whisper' || name === 'abyss_crawler' || name === 'deep_vent') patternIdx = 0;
    else if (name === 'bio_pulse' || name === 'biological_hum') patternIdx = 8;
    else if (name === 'neural_spark' || name === 'neural_drift') patternIdx = 2;
    else if (name === 'circuit_shadow' || name === 'circuit_static') patternIdx = 5;
    else if (name === 'void_sonar' || name === 'dark_sonar') patternIdx = 3;
    else if (name === 'industrial_void' || name === 'industrial_sigh' || name === 'industrial_mist') patternIdx = 6;
    else if (name === 'metallic_ghost' || name === 'metallic_dist') patternIdx = 1;
    else if (name === 'atmospheric_static' || name === 'static_swells') patternIdx = 9;
    else if (name === 'cold_shiver' || name === 'machinery_echo') patternIdx = 4;
    
    zapPattern = fxPatterns[patternIdx];

    bassPattern = [];
    arpPattern = [];
    chordStabPattern = [];
    
    const rootSub = currentScale[0] / 2;
    const rootNorm = currentScale[0];
    const tenseNote = currentScale[1];

    const bassGroove = Array(16).fill(null);
    const arpGroove = Array(16).fill(null);
    const stabGroove = Array(16).fill(null);

    const grooveType = Math.floor(Math.random() * 8);

    for (let i = 0; i < 16; i++) {
        const isKick = (i % 4 === 0);
        if (grooveType === 0 && !isKick) bassGroove[i] = (i % 2 === 0) ? rootSub : rootNorm;
        else if (grooveType === 1 && i % 4 === 2) bassGroove[i] = rootSub;
        else if (grooveType === 2 && (i === 3 || i === 7 || i === 10 || i === 14)) bassGroove[i] = rootSub;
        else if (grooveType === 3 && (i === 2 || i === 3 || i === 6 || i === 10)) bassGroove[i] = rootSub;
        else if (grooveType === 4 && (i % 4 !== 0 && i % 2 !== 0)) bassGroove[i] = tenseNote;
        else if (grooveType === 5 && (i === 14 || i === 15)) bassGroove[i] = rootNorm;
        else if (grooveType === 6 && (i % 3 === 0 && !isKick)) bassGroove[i] = rootSub;
        else if (grooveType === 7 && (i === 2 || i === 6 || i === 10 || i === 14)) bassGroove[i] = currentScale[0] * 1.5;
    }

    for (let i = 0; i < 16; i++) {
        const chordNote = currentScale[Math.floor(Math.random() * 3)];
        if (grooveType % 3 === 0 && (i === 6 || i === 14)) arpGroove[i] = chordNote * 2;
        if (grooveType % 3 === 1 && (i === 3 || i === 11)) arpGroove[i] = tenseNote * 2;
        if (grooveType % 3 === 2 && (i === 2 || i === 12)) arpGroove[i] = rootNorm * 4;
        if (Math.random() < 0.05) arpGroove[i] = currentScale[Math.floor(Math.random() * 5)] * 4;
    }

    for (let i = 0; i < 16; i++) {
        if (Math.random() < 0.15 && i % 4 !== 0) stabGroove[i] = rootNorm * 2;
    }

    const bassB = [...bassGroove];
    const arpB = [...arpGroove];
    bassB[14] = rootNorm * 2;
    arpB[10] = currentScale[2] * 4;

    for (let loop = 0; loop < 4; loop++) {
        if (loop === 3) {
            bassPattern.push(...bassB);
            arpPattern.push(...arpB);
            chordStabPattern.push(...stabGroove);
        } else {
            bassPattern.push(...bassGroove);
            arpPattern.push(...arpGroove);
            chordStabPattern.push(...stabGroove);
        }
    }

    // Wave 7+ Mutations Deck
    mutationDeck = [
        'arpPitchJump',
        'arpOscChange',
        'arpGateActive',
        'arpLFOActive',
        'reverbIncrease',
        'percussionSwap',
        'melodyChaos',
        'fxChaos',
        'toggleAcidArp',
        'toggleAcidBass',
        'toggleAcidStab'
    ];
    // Shuffle mutations
    for (let i = mutationDeck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [mutationDeck[i], mutationDeck[j]] = [mutationDeck[j], mutationDeck[i]];
    }


    // Randomize the Bullet Evolution Chain for this run
    const chains: BulletEvolution[] = ['echoSniper', 'shatterShot', 'phaserBeam', 'abyssCannon'];
    currentBulletEvolution = chains[Math.floor(Math.random() * chains.length)];

    streakMilestones = [
        { threshold: 25, active: false },
        { threshold: 50, active: false },
        { threshold: 100, active: false }
    ];

    slowAttackModulatorVolume = 0;
}

// ─── STRUCTURED ARRANGEMENT ───
// Wave 1: Bassline + Kick (The Foundation)
// Wave 2: Percussion (claps, hats, shaker)
// Wave 3: Pad (atmospheric texture)
// Wave 4: FX (sci-fi zaps, risers)
// Wave 5: Synth Arpeggiator (melodic lead)
// Wave 6: Complement Bass (fills space, chord stabs)

// Wave 7+: Randomized mutations & effects chaos

let mutationDeck: string[] = [];
let activeMutations: Set<string> = new Set();

function updateActiveTracks(wave: number) {
    // DEDUPLICATION: Don't process the same wave twice 
    // (Prevents Double-Triggers from sync events)
    if (wave === lastProcessedWave) return;
    lastProcessedWave = wave;

    activeTracks.clear();
    activeMutations.clear();

    // Wave 1: Foundation (Now explicitly added for the Mixer UI)
    if (wave >= 1) {
        activeTracks.add('kick');
        activeTracks.add('bassLine');
    }

    // Wave 2: Percussion enters
    if (wave >= 2) {
        activeTracks.add('claps');
        activeTracks.add('closedHats');
        activeTracks.add('openHats');
    }

    // Wave 3: Atmospheric pad (Now handled in scheduler for Ghost Kick effect)
    if (wave >= 3) {
        activeTracks.add('padEternal');
    }

    // Wave 4: FX sounds & Shaker
    if (wave >= 4) {
        activeTracks.add('fxZaps');
        activeTracks.add('shaker');
    }

    // Wave 5+: Synth arpeggiator & Acid Bass join the permanent lead
    if (wave >= 5) {
        activeTracks.add('arpeggiator');
        activeTracks.add('acidBass');
    }

    // Wave 6: Complement bass (chord stabs fill the harmonic space)
    if (wave >= 6) {
        activeTracks.add('chordStabs');
    }

    // Wave 7+: Progressive randomized mutations/effects chaos
    if (wave >= 7) {
        const mutationsToApply = Math.max(0, wave - 6);
        for (let i = 0; i < mutationsToApply && i < mutationDeck.length; i++) {
            activeMutations.add(mutationDeck[i]);
        }
    }

    // Wave 8: Acid Arp enters permanently
    if (wave >= 8) {
        activeTracks.add('acidArp');
    }

    // Wave 9: Acid Stab enters permanently
    if (wave >= 9) {
        activeTracks.add('acidStab');
    }

    // Wave 11+: THE CHAOS POOL (Acid tracks can now be toggled randomly)
    if (wave >= 11) {
        // Arp Toggle
        if (activeMutations.has('toggleAcidArp')) {
            if (Math.random() < 0.6) activeTracks.add('acidArp');
            else activeTracks.delete('acidArp');
        }
        // Bass Toggle
        if (activeMutations.has('toggleAcidBass')) {
            if (Math.random() < 0.6) activeTracks.add('acidBass');
            else activeTracks.delete('acidBass');
        }
        // Stab Toggle
        if (activeMutations.has('toggleAcidStab')) {
            if (Math.random() < 0.6) activeTracks.add('acidStab');
            else activeTracks.delete('acidStab');
        }
    }
}



function processStreakFX(streak: number): void {
    if (!streakMilestones) return;
    
    // ── Milestone Chimes ──
    streakMilestones.forEach(m => {
        if (streak >= m.threshold && !m.active) {
            m.active = true;
            playStreakRiser(m.threshold);
        } else if (streak < m.threshold) {
             m.active = false; // Reset if streak lost
        }
    });

    // ── Sonic Evolution (Bullet Transformation) ──
    if (streak >= 100) {
        shootRecipe = { name: 'god_gun', wave: 'square', startFreq: 2200, endFreq: 40, duration: 0.25, useFM: true, fmWave: 'sawtooth', fmRatio: 9.5, fmDepth: 8000, noiseLayer: true, volume: 0.12 };
    } else if (streak >= 50) {
        shootRecipe = { name: 'industrial_heavy', wave: 'square', startFreq: 1200, endFreq: 60, duration: 0.18, useFM: true, fmWave: 'square', fmRatio: 4, fmDepth: 4000, noiseLayer: true, volume: 0.10 };
    } else if (streak >= 25) {
        shootRecipe = { name: 'laser_overload', wave: 'square', startFreq: 1500, endFreq: 120, duration: 0.14, useFM: true, fmWave: 'sawtooth', fmRatio: 3, fmDepth: 2000, noiseLayer: true, volume: 0.08 };
    } else {
         // Return to standard if streak lost or low
         if (shootRecipe && (shootRecipe.name === 'god_gun' || shootRecipe.name === 'industrial_heavy' || shootRecipe.name === 'laser_overload')) {
              shootRecipe = { name: 'standard_laser', wave: 'square', startFreq: 800, endFreq: 100, duration: 0.10, useFM: true, fmWave: 'sine', fmRatio: 2, fmDepth: 800, noiseLayer: true, volume: 0.07 };
         }
    }
}

// ── Instruments ──

function playKick(ctx: AudioContext, masterBus: AudioNode, time: number, wave: number) {
    const r = kickRecipe;
    if (!r) return;

    const dGain = (debugGains.kick ?? 1.0);
    const muffled = wave === 1;
    const vol = (muffled ? 0.6 : 0.9) * dGain;

    // ─── 1. DYNAMIC COMPRESSION (Sidechain Trigger) ───
    // Now gated by dGain: if Kick is muted, sidechain is SILENT
    if (sidechainCompressor && dGain > 0.01) {
        const trigger = ctx.createOscillator();
        const tGain = ctx.createGain();
        trigger.frequency.setValueAtTime(10, time); 
        tGain.gain.setValueAtTime(0, time);
        tGain.gain.linearRampToValueAtTime(1.0 * dGain, time + 0.005);
        tGain.gain.linearRampToValueAtTime(0, time + 0.08); 
        trigger.connect(tGain).connect(sidechainCompressor);
        trigger.start(time); trigger.stop(time + 0.1);
    }

    const osc = ctx.createOscillator();
    const mainGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(muffled ? Math.min(180, r.filterCutoff) : r.filterCutoff, time);

    // ─── 2. 2-STAGE PITCH ENVELOPE (The "Thump") ───
    osc.type = r.wave;
    osc.frequency.setValueAtTime(r.clickFreq || r.startFreq * 2, time); 
    osc.frequency.exponentialRampToValueAtTime(r.startFreq, time + 0.02); 
    osc.frequency.exponentialRampToValueAtTime(r.endFreq, time + r.decay); 

    mainGain.gain.setValueAtTime(vol, time);
    mainGain.gain.exponentialRampToValueAtTime(0.001, time + r.decay);

    const kickOutput = kickBus || masterBus;

    if (r.distortion) {
        const ws = ctx.createWaveShaper();
        ws.curve = getSoftClipCurve(40);
        osc.connect(filter).connect(ws).connect(mainGain).connect(kickOutput);
    } else {
        osc.connect(filter).connect(mainGain).connect(kickOutput);
    }

    osc.start(time);
    osc.stop(time + r.decay + 0.1);

    // ─── 3. THE RUMBLE (Dark Techno Soul) ───
    if (rumbleBus && r.rumble > 0) {
        const rSrc = ctx.createBufferSource();
        rSrc.buffer = getNoiseBuffer(ctx);
        const rFilter = ctx.createBiquadFilter();
        const rGain = ctx.createGain();
        
        rFilter.type = 'lowpass';
        rFilter.frequency.setValueAtTime(60, time); 
        rFilter.Q.value = 5;
        
        rGain.gain.setValueAtTime(0, time);
        rGain.gain.linearRampToValueAtTime(r.rumble * 0.3 * dGain, time + 0.05);
        rGain.gain.exponentialRampToValueAtTime(0.001, time + r.decay * 1.5);
        
        rSrc.connect(rFilter).connect(rGain).connect(rumbleBus);
        rSrc.start(time); rSrc.stop(time + r.decay * 2);
    }

    // Click transient layer
    if (r.clickLayer) {
        const click = ctx.createOscillator();
        const clickGain = ctx.createGain();
        click.type = r.wave; // Use recipe wave for click consistency
        click.frequency.setValueAtTime(r.clickFreq * 4 || 2000, time);
        click.frequency.exponentialRampToValueAtTime(400, time + 0.01);
        clickGain.gain.setValueAtTime(0.25 * dGain, time); // Gated by dGain!
        clickGain.gain.linearRampToValueAtTime(0.001, time + 0.015);
        click.connect(clickGain).connect(kickOutput);
        click.start(time);
        click.stop(time + 0.02);
    }

    // Noise layer
    if (r.noiseLayer) {
        const noise = getNoiseBuffer(ctx);
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = noise;
        const nFilter = ctx.createBiquadFilter();
        nFilter.type = 'lowpass';
        nFilter.frequency.value = r.filterCutoff * 0.5;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.15 * dGain, time); // Gated by dGain!
        nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
        nSrc.connect(nFilter).connect(nGain).connect(kickOutput); // Connected to kickOutput instead of Master!
        nSrc.start(time);
        nSrc.stop(time + 0.08);
    }
}

function playBassSynth(ctx: AudioContext, masterBus: AudioNode, time: number, freq: number) {
    const r = bassRecipe;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = r.wave;
    osc.frequency.setValueAtTime(freq, time);

    filter.type = r.filterType;
    filter.frequency.setValueAtTime(r.filterCutoffStart, time);
    filter.frequency.exponentialRampToValueAtTime(r.filterCutoffEnd, time + r.filterDecay);
    filter.Q.value = r.filterQ;

    // ─── 1. ORGANIC MOVEMENT (LFO Breathing) ───
    if (r.lfoDepth > 0) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(r.lfoFreq, time);
        lfoGain.gain.setValueAtTime(r.lfoDepth, time);
        lfo.connect(lfoGain).connect(filter.frequency);
        lfo.start(time); lfo.stop(time + r.decay);
    }

    gain.gain.setValueAtTime(r.volume * (debugGains.bassLine ?? 1.0), time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + r.decay);

    osc.connect(filter).connect(gain).connect(instrumentBus || masterBus);

    if (r.wave2) {
        const osc2 = ctx.createOscillator();
        osc2.type = r.wave2;
        osc2.frequency.setValueAtTime(freq, time);
        osc2.detune.setValueAtTime(r.detuneCents, time);
        osc2.connect(filter);
        osc2.start(time);
        osc2.stop(time + r.decay);
    }

    if (r.useFM) {
        const mod = ctx.createOscillator();
        const modGain = ctx.createGain();
        mod.frequency.setValueAtTime(freq * r.fmRatio, time);
        modGain.gain.setValueAtTime(r.fmDepth, time);
        modGain.gain.exponentialRampToValueAtTime(r.fmDepth * 2, time + r.decay); // FM Warping
        mod.connect(modGain).connect(osc.frequency);
        mod.start(time);
        mod.stop(time + r.decay);
    }

    osc.start(time);
    osc.stop(time + r.decay);
}

function playZapFX(ctx: AudioContext, fxBus: AudioNode, reverbBus: AudioNode, time: number) {
    if (activeFXPool.length === 0) return;
    const r = activeFXPool[fxPoolIndex];
    fxPoolIndex = (fxPoolIndex + 1) % activeFXPool.length;

    const gain = ctx.createGain();
    const attack = r.attack || 2.0; 
    const decay = r.decay || 4.0;
    
    gain.gain.setValueAtTime(0.001, time);
    // Restoration: Return to natural volume (removed 2.5x multiplier)
    const vol = (r.volume || 0.05) * (debugGains.fxZaps ?? 1.0); 
    gain.gain.linearRampToValueAtTime(vol, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, time + attack + decay);

    const osc = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();

    osc.type = r.wave || 'sine';
    const baseFreq = 50 + Math.random() * 150;
    osc.frequency.setValueAtTime(baseFreq, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.5, time + attack + decay);

    mod.frequency.setValueAtTime(baseFreq * r.fmRatio, time);
    modGain.gain.setValueAtTime(r.fmDepth, time);
    mod.connect(modGain).connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(r.filterFreq || 2000, time);
    filter.frequency.exponentialRampToValueAtTime(20, time + attack + decay);
    filter.Q.value = 5;

    osc.connect(filter).connect(gain).connect(fxBus);
    gain.connect(reverbBus);
    
    // --- TIMBRAL RANDOMIZATION (ONLY for Acid-Glitch) ---
    if (r.name === 'acid_glitch') {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const lfoRate = 3.0 + Math.random() * 9.0; // Randomized "bubbling" speed
        const lfoDepth = 400 + Math.random() * 800; // Randomized depth
        
        lfo.frequency.setValueAtTime(lfoRate, time);
        lfoGain.gain.setValueAtTime(lfoDepth, time);
        
        lfo.connect(lfoGain).connect(filter.frequency);
        lfo.start(time);
        lfo.stop(time + attack + decay + 0.5);
    }

    if (r.useNoise) {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = getNoiseBuffer(ctx);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0, time);
        nGain.gain.linearRampToValueAtTime(0.02, time + attack);
        nGain.gain.exponentialRampToValueAtTime(0.001, time + attack + decay * 0.5);
        nSrc.connect(nGain).connect(fxBus);
        nSrc.start(time); nSrc.stop(time + attack + decay);
    }

    osc.start(time);
    osc.stop(time + attack + decay + 0.5);
    mod.start(time);
    mod.stop(time + attack + decay + 0.5);
}

function playClap(ctx: AudioContext, masterBus: AudioNode, reverbBus: AudioNode, time: number) {
    const r = clapRecipe;
    const noise = getNoiseBuffer(ctx);
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = r.filterFreq;
    filter.Q.value = r.filterQ;

    // Panning distribution
    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(0.2, time);

    // Calibration Bake-in: Boosted base volume significantly (Matches User Gain 10 @ 1.0)
    const baseMult = (r.multiTap ? 0.6 : 0.8) * 5.0; 
    const finalGain = baseMult * (debugGains.claps ?? 1.0);
    gain.gain.setValueAtTime(0.001, time);
    if (r.multiTap) {
        gain.gain.linearRampToValueAtTime(finalGain, time + 0.01);
        gain.gain.setValueAtTime(0.01, time + 0.01);
        gain.gain.setValueAtTime(finalGain * 0.8, time + 0.02);
    } else {
        // Single snap
        gain.gain.setValueAtTime(finalGain, time);
    }
    gain.gain.exponentialRampToValueAtTime(0.001, time + r.decay);

    source.connect(filter).connect(gain).connect(panner).connect(instrumentBus || masterBus);
    gain.connect(reverbBus);
    source.start(time); source.stop(time + r.decay + 0.05);

    // Optional tonal body
    if (r.tonal) {
        const toneOsc = ctx.createOscillator();
        const toneGain = ctx.createGain();
        toneOsc.type = 'triangle';
        toneOsc.frequency.value = r.tonalFreq;
        toneGain.gain.setValueAtTime(0.1, time);
        toneGain.gain.exponentialRampToValueAtTime(0.001, time + r.decay * 0.7);
        toneOsc.connect(toneGain).connect(instrumentBus || masterBus);
        toneOsc.start(time); toneOsc.stop(time + r.decay);
    }
}

function playHats(ctx: AudioContext, masterBus: AudioNode, time: number, isOffbeat: boolean, isShaker: boolean) {
    const r = hatRecipe;
    const noise = getNoiseBuffer(ctx);
    const source = ctx.createBufferSource();
    source.buffer = noise;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = isShaker ? r.bpFreq * 1.2 : r.bpFreq;
    bp.Q.value = r.bpQ;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = r.hpFreq;

    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner();
    const baseVol = isShaker ? 0.08 : (isOffbeat ? 0.12 : (Math.random() * 0.02 + 0.01));
    const trackKey = isShaker ? 'shaker' : (isOffbeat ? 'closedHats' : 'openHats');
    // Calibration Bake-in: Boosted Open Hats (x4) and Shaker (x5) internally
    const multi = isShaker ? 5.0 : (isOffbeat ? 1.0 : 4.0);
    const vol = baseVol * multi * (debugGains[trackKey] ?? 1.0);
    const decayTime = isOffbeat ? r.decay : r.decay * 0.5;

    gain.gain.setValueAtTime(vol, time);
    gain.gain.setTargetAtTime(0, time, decayTime);

    // Spread hats across the stereo field
    panner.pan.setValueAtTime(isOffbeat ? 0.3 : -0.3, time);

    source.connect(bp).connect(hp).connect(gain).connect(panner).connect(instrumentBus || masterBus);

    // Add slight PingPong delay to hats for groove if active
    if (pingPongDelay && isOffbeat) gain.connect(pingPongDelay);

    // Metallic tonal layer
    if (r.tonal && !isShaker) {
        const toneOsc = ctx.createOscillator();
        const toneGain = ctx.createGain();
        toneOsc.type = 'square';
        toneOsc.frequency.value = r.tonalFreq;
        toneGain.gain.setValueAtTime(0.03, time);
        toneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.02);
        toneOsc.connect(toneGain).connect(panner).connect(instrumentBus || masterBus);
        toneOsc.start(time); toneOsc.stop(time + 0.03);
    }

    source.start(time); source.stop(time + 0.15);
}

function playChordStab(ctx: AudioContext, masterBus: AudioNode, reverbBus: AudioNode, time: number, rootNote: number, gainMult: number = 1.0) {
    const r = stabRecipe;
    const gain = ctx.createGain();
    const attackPhase = slowAttackModulatorVolume > 0 ? slowAttackModulatorVolume : 0.001;

    const dGain = (debugGains.chordStabs ?? 1.0);
    gain.gain.setValueAtTime(0.001, time);
    // Increased base volume factor from 0.08 to 0.15 for more "poke"
    gain.gain.linearRampToValueAtTime(0.15 * gainMult * dGain, time + attackPhase);
    gain.gain.exponentialRampToValueAtTime(0.001, time + attackPhase + 0.3);

    const stabFilter = ctx.createBiquadFilter();
    stabFilter.type = 'lowpass';
    stabFilter.frequency.value = r.filterCutoff;
    stabFilter.Q.value = r.filterQ;

    // Play Root, 3rd, 5th
    [rootNote, rootNote * 1.189, rootNote * 1.498].forEach(freq => {
        const osc = ctx.createOscillator();
        osc.type = r.wave;
        osc.frequency.value = freq;

        osc.connect(stabFilter);

        // Optional second oscillator for detuned sounds
        if (r.wave2) {
            const osc2 = ctx.createOscillator();
            osc2.type = r.wave2;
            osc2.frequency.value = freq;
            osc2.detune.value = r.detuneCents;
            osc2.connect(stabFilter);
            osc2.start(time); osc2.stop(time + 0.35);
        }

        osc.start(time); osc.stop(time + 0.35);
    });

    // Connect through AutoFilter if active, else master
    if (globalAutoFilter) {
        stabFilter.connect(gain).connect(globalAutoFilter);
    } else {
        stabFilter.connect(gain).connect(instrumentBus || masterBus);
    }

    gain.connect(reverbBus);
    if (pingPongDelay) gain.connect(pingPongDelay);
}


function playGatedPad(ctx: AudioContext, masterBus: AudioNode, reverbBus: AudioNode, time: number, beatDuration: number) {
    const r = padRecipe;
    if (!r || !activeTracks.has('padEternal')) return;

    // 1. DYNAMIC MIXER SYNC
    const mainGain = ctx.createGain();
    const padVol = 0.44 * (debugGains.padEternal ?? 1.0); // 2.0x Boost (from user feedback)
    
    // 2. THE "PUMPING WIND" ENVELOPE (Ducked Reverb Tail)
    // 0.0s (Kick Impact): Silent
    // 0.25s (The Push): Peak Swell (Exactly between 16th 1 and 2)
    // 0.50s (The Tail): Fast cleanup for the next beat
    mainGain.gain.setValueAtTime(0, time);
    mainGain.gain.setTargetAtTime(padVol, time + beatDuration * 0.25, 0.08); 
    mainGain.gain.setTargetAtTime(0, time + beatDuration * 0.5, 0.1); 

    // 3. LAYERED SYNTHESIS
    const oscStack = [r.wave, r.wave2, r.wave3].filter(w => w !== null) as OscillatorType[];
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-12, time);
    limiter.ratio.setValueAtTime(4, time);

    oscStack.forEach((type, i) => {
        const osc = ctx.createOscillator();
        const oGain = ctx.createGain();
        osc.type = type;
        const octave = i === 0 ? 0.5 : (i === 1 ? 1 : 2);
        osc.frequency.setValueAtTime(currentScale[0] * octave, time);
        const microDetune = (r.detuneCents + (r.macroRandom * 4)) * (i % 2 === 0 ? 1 : -1);
        osc.detune.setValueAtTime(microDetune, time);
        
        oGain.gain.setValueAtTime(0.08, time); 
        osc.connect(oGain).connect(limiter);
        osc.start(time);
        osc.stop(time + beatDuration + 0.1);
    });

    // 4. SUBTRACTIVE FILTERS (24dB slope)
    const f1 = ctx.createBiquadFilter();
    const f2 = ctx.createBiquadFilter();
    [f1, f2].forEach(f => {
        f.type = 'lowpass';
        f.frequency.setValueAtTime(r.filterStart, time);
        f.frequency.exponentialRampToValueAtTime(r.filterEnd, time + beatDuration);
        f.Q.value = r.filterQ;
    });

    const isolatorHPF = ctx.createBiquadFilter();
    isolatorHPF.type = 'highpass';
    isolatorHPF.frequency.setValueAtTime(120, time);

    // 5. NOISE LAYER
    if (r.noiseMix > 0) {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = getNoiseBuffer(ctx);
        const nFilter = ctx.createBiquadFilter();
        nFilter.type = 'lowpass';
        nFilter.frequency.setValueAtTime(1200, time);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(r.noiseMix * 0.05, time);
        nSrc.connect(nFilter).connect(nGain).connect(limiter);
        nSrc.start(time); nSrc.stop(time + beatDuration);
    }

    // 6. FINAL CHAIN
    if (r.useVowels) {
        const peak = ctx.createBiquadFilter();
        peak.type = 'peaking';
        peak.frequency.setValueAtTime(r.vowelFreq || 1200, time);
        peak.Q.value = 5;
        peak.gain.value = 3;
        limiter.connect(peak).connect(f1);
    } else {
        limiter.connect(f1);
    }

    f1.connect(f2).connect(isolatorHPF).connect(mainGain).connect(ambientBus || masterBus);
    mainGain.connect(reverbBus);
}


// ── MACRO-STATE COMPOSER ──

function scheduleNote(beatNumber: number, time: number) {
    try {
        const { ctx, masterBus, reverbBus } = initStudio();
        const cycleLength = (currentWave < 3) ? 128 : 256;
        const stepInCycle = beatNumber % cycleLength;
        const step = beatNumber % 64; 
        const subStep = beatNumber % 4; // 16th note timing
        const isDownbeat = subStep === 0; // The Kick (1, 2, 3, 4)
        const isOffbeat = subStep === 2;  // The 'And' (&)

        // ─── HARMONIC QUANTIZATION (Professional Tempo Sync) ───
        // Read external game state reference
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const gameState = (window as any).__qwertyGameState;

        // Ensure we are working with a valid state object (Avoids "Stuck in Wave 1" bugs)
        const isStateValid = gameState && typeof gameState === 'object';

        // EMERGENCY SYNC: If the audio engine and game state disagree (e.g. on restart), 
        // the audio engine MUST follow the game state.
        if (isStateValid && gameState.wave !== currentWave) {
            currentWave = gameState.wave;
            updateActiveTracks(currentWave);
        }

        // Apply Wave Transition exactly on Step 0 of the rhythmic cycle
        if (isStateValid && stepInCycle === 0 && beatNumber > 0) {
            // ONLY increment wave automatically if NOT in God Mode
            if (!gameState.debugMode) {
                currentWave++;
                gameState.wave = currentWave; // Master update to Game State!
                updateActiveTracks(currentWave);
                try { playWaveTransitionEffect(); } catch(e) {}
            }
        }

        // ─── THE BREATHER (Mute kick/bass in the LAST compás of the level) ───
        const isMutedForTransition = stepInCycle >= (cycleLength - 16);

        // 0. Pumping Pad Trigger (Every Beat)
        if (isDownbeat) {
            const beatDur = (60 / currentBPM);
            playGatedPad(ctx, masterBus, reverbBus, time, beatDur);
        }

        // Ensure delay stays quantized to new tempo

        if (reverbGain && activeMutations.has('reverbIncrease')) {
            reverbGain.gain.setTargetAtTime(0.5, time, 0.1);
        } else if (reverbGain && reverbGain.gain.value > 0.3) {
            reverbGain.gain.setTargetAtTime(0.3, time, 0.1);
        }

        // 1. Driving Kick (Skipped during transitions)
        if (isDownbeat && !isMutedForTransition && activeTracks.has('kick')) {
            playKick(ctx, masterBus, time, currentWave);
        }

        // 2. Strict Rhythm Grid (No messy clashes)
        let clapStep = (step % 16 === 4 || step % 16 === 12);
        if (activeMutations.has('percussionSwap') && Math.random() < 0.2) {
            clapStep = (step % 16 === 0 || step % 16 === 8); // Shift to 1 and 3 for a breakbeat feel
        }

        if (activeTracks.has('claps') && clapStep) {
            playClap(ctx, masterBus, reverbBus, time);
        }

        if (activeTracks.has('closedHats') && isOffbeat) {
            playHats(ctx, masterBus, time, true, false);
        }

        // Open hats only on downbeats to interlock with closed hats
        if (activeTracks.has('openHats') && isDownbeat) {
            playHats(ctx, masterBus, time, false, false);
        }

        // Shaker (Restored to the rhythmic engine)
        if (activeTracks.has('shaker') && (step % 2 === 1)) {
            playHats(ctx, masterBus, time, false, true); // isShaker = true
        }

        if (activeTracks.has('bassLine') && !isMutedForTransition) {
            let bassNote = bassPattern[step];
            
            // Independent Acid Bass: High probability on random 16ths
            if (activeTracks.has('acidBass') && currentWave >= 5 && step % 4 === 3) {
                const intensity = 2.0 * (debugGains.acidBass ?? 1.0);
                if (Math.random() < intensity * 0.2) {
                    bassNote = currentScale[0] * 2; 
                }
            }

            if (bassNote) {
                playBassSynth(ctx, (instrumentBus || masterBus)!, time, bassNote);
            }
        }

        // Eternal Pad logic is now handled in updateActiveTracks / wave transitions
        // to avoid redundant triggers and ensure a constant, non-clipping floor.

        if (activeTracks.has('fxZaps') && zapPattern[step % 64]) {
            if (ctx && fxBus && reverbBus) {
                playZapFX(ctx, fxBus!, reverbBus!, time);
                
                // Add a ghost trigger to the FX Sidechain for this hit
                if (fxSidechain) {
                    const tGain = ctx.createGain();
                    const trigger = ctx.createOscillator();
                    trigger.frequency.setValueAtTime(12, time);
                    tGain.gain.setValueAtTime(0, time);
                    tGain.gain.linearRampToValueAtTime(0.3, time + 0.005);
                    tGain.gain.linearRampToValueAtTime(0, time + 0.15);
                    trigger.connect(tGain).connect(fxSidechain);
                    trigger.start(time); trigger.stop(time + 0.2);
                }
            }
        }


        // Arp (Melodic)
        if (activeTracks.has('arpeggiator')) {
            let skipStep = false;
            if (activeMutations.has('arpGateActive')) {
                // Rhythmic gate: skip certain 16ths (e.g., only play on 1, 2, 4)
                if (subStep === 2) skipStep = true;
            }

            const arpNoteRaw = arpPattern[step];
            if (arpNoteRaw !== null && !skipStep) {
                const ar = arpRecipe;
                let arpNote = arpNoteRaw;

                // Mutation: Pitch Jump
                if (activeMutations.has('arpPitchJump') && Math.random() < 0.3) {
                    arpNote *= 2; // Octave up
                }

                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                const arpFilter = ctx.createBiquadFilter();
                arpFilter.type = 'lowpass';
                arpFilter.frequency.setValueAtTime(ar.filterCutoff, time);
                arpFilter.Q.value = ar.filterQ;

                // Mutation: Arp LFO intensity
                if (activeMutations.has('arpLFOActive')) {
                    arpFilter.Q.setTargetAtTime(ar.filterQ + 10, time, 0.1);
                }

                if (ar.filterDecay > 0) {
                    arpFilter.frequency.exponentialRampToValueAtTime(Math.max(20, ar.filterCutoff * 0.1), time + ar.filterDecay);
                }

                // Independent Acid Arp: Random Pitch Jumps
                if (activeTracks.has('acidArp') && currentWave >= 5) {
                    const intensity = 2.0 * (debugGains.acidArp ?? 1.0);
                    if (Math.random() < intensity * 0.15) {
                        arpNote *= 2; // Octave Jump
                        arpFilter.Q.setTargetAtTime(ar.filterQ + 15, time, 0.05); // Resonant Spike
                    }
                }

                osc.type = (activeMutations.has('arpOscChange') && Math.random() < 0.2) ? 'sawtooth' : ar.wave;
                osc.frequency.setValueAtTime(arpNote, time);

                const attackPhase = slowAttackModulatorVolume > 0 ? slowAttackModulatorVolume : 0.001;

                gain.gain.setValueAtTime(0.001, time);
                const arpVol = ar.volume * 5.0 * (debugGains.arpeggiator ?? 1.0);
                gain.gain.linearRampToValueAtTime(arpVol, time + attackPhase); 
                gain.gain.exponentialRampToValueAtTime(0.001, time + attackPhase + 0.12);

                osc.connect(arpFilter);

                // Second oscillator for super-saw or layered arps
                if (ar.wave2) {
                    const osc2 = ctx.createOscillator();
                    osc2.type = ar.wave2;
                    osc2.frequency.setValueAtTime(arpNote, time);
                    osc2.detune.value = ar.detuneCents;
                    osc2.connect(arpFilter);
                    osc2.start(time); osc2.stop(time + 0.2);
                }

                // FM synthesis for bell/metallic arps
                if (ar.useFM) {
                    const mod = ctx.createOscillator();
                    const modGain = ctx.createGain();
                    mod.frequency.setValueAtTime(arpNote * ar.fmRatio, time);
                    modGain.gain.setValueAtTime(ar.fmDepth, time);
                    modGain.gain.exponentialRampToValueAtTime(1, time + 0.12);
                    mod.connect(modGain).connect(osc.frequency);
                    mod.start(time); mod.stop(time + 0.2);
                }

                // Route through AutoFilter if Active Streak OR if melodyLFO unlocked from deck!
                if (globalAutoFilter && (activeTracks.has('melodyLFO') || activeMutations.has('arpLFOActive') || slowAttackModulatorVolume > 0)) {
                    arpFilter.connect(gain).connect(globalAutoFilter);
                    if (filterLFOWetGain && (activeTracks.has('melodyLFO') || activeMutations.has('arpLFOActive'))) {
                        filterLFOWetGain.gain.setValueAtTime(activeMutations.has('arpLFOActive') ? 1200 : 800, time);
                    }
                } else {
                    arpFilter.connect(gain).connect((instrumentBus || masterBus)!);
                }

                gain.connect(reverbBus);
                if (pingPongDelay) gain.connect(pingPongDelay);
                if (shimmerReverbFilter) gain.connect(shimmerReverbFilter);

                osc.start(time); osc.stop(time + 0.2);
            }
        }

        // Mutation: Melody Chaos (Sparkles)
        if (activeMutations.has('melodyChaos') && Math.random() < 0.15) {
            const sparkleOsc = ctx.createOscillator();
            const sparkleGain = ctx.createGain();
            const freq = currentScale[Math.floor(Math.random() * currentScale.length)] * 16; // 4 octaves up
            sparkleOsc.type = 'triangle';
            sparkleOsc.frequency.setValueAtTime(freq, time);
            sparkleGain.gain.setValueAtTime(0.001, time);
            sparkleGain.gain.linearRampToValueAtTime(0.015, time + 0.05); // Much quieter sparkles
            sparkleGain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
            sparkleOsc.connect(sparkleGain).connect(reverbBus);
            sparkleOsc.start(time); sparkleOsc.stop(time + 0.2);
        }


        // Chords strictly synced
        if (activeTracks.has('chordStabs')) {
            const stabNote = chordStabPattern[step];
            if (stabNote !== null) {
                // Independent Acid Stabs: Harmonic Clusters
                let gainMult = 0.45;
                if (activeTracks.has('acidStab') && currentWave >= 5) {
                    const intensity = 2.0 * (debugGains.acidStab ?? 1.0);
                    if (Math.random() < intensity * 0.25) {
                        // Play a cluster by adding a second chord stab hit slightly detuned or offset
                        playChordStab(ctx, masterBus, reverbBus, time + 0.02, stabNote * 1.05, 0.3); 
                        gainMult = 0.6; // Slightly more power for the primary hit
                    }
                }
                playChordStab(ctx, masterBus, reverbBus, time, stabNote, gainMult);
            }
        }

    } catch (e) {
        console.error("Music Engine Error:", e);
    }
    // Trance Gater Effect (Rhythmic volume modulation)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((window as any).__qwertyTranceGaterActive && globalTranceGater) {
        const isMuted = stepCounter % 4 === 2 || stepCounter % 4 === 3;
        globalTranceGater.gain.setTargetAtTime(isMuted ? 0.05 : 1, nextNoteTime, 0.02);
    } else if (globalTranceGater && globalTranceGater.gain.value < 1) {
        globalTranceGater.gain.setTargetAtTime(1, nextNoteTime, 0.05);
    }
}

let bathroomFilter: BiquadFilterNode | null = null;
let isPausedInternally = false;

export function setMuffled(active: boolean): void {
    if (!bathroomFilter) return;
    isPausedInternally = active;
    
    const now = bathroomFilter.context.currentTime;
    if (active) {
        bathroomFilter.frequency.exponentialRampToValueAtTime(500, now + 0.8);
    } else {
        bathroomFilter.frequency.exponentialRampToValueAtTime(20000, now + 0.6);
    }
}

export function restartRhythmicClock(): void {
    const { ctx } = initStudio();
    window.clearTimeout(schedulerTimer);
    
    // Reset all internal pointers
    randomizeInstrumentsAndTheory(); 
    stepCounter = 0;
    nextNoteTime = ctx.currentTime + 0.05;
    isPausedInternally = false;
    
    // Restart logic
    scheduler();
}

function nextNote() {
    const startBPM = 110;
    const streakAdrenaline = currentStreak * 0.05; // 3x slower speed growth per kill
    const waveFactor = Math.min(currentWave, 10); // Cap wave speed at Wave 10
    const waveAdrenaline = (waveFactor - 1) * 1.8; // Smooth progression to Wave 10
    currentBPM = startBPM + streakAdrenaline + waveAdrenaline;

    // Music Evolution: Always check if tracks need updating based on wave
    if (stepCounter % 16 === 0) {
        updateActiveTracks(currentWave);
    }

    const bps = currentBPM / 60;
    const sixteenthsPerSec = bps * 4;
    nextNoteTime += (1 / sixteenthsPerSec);
    
    // --- ARCADE PAUSE SYNC: Loop the current bar (16 steps) if paused ---
    if (isPausedInternally && (stepCounter + 1) % 16 === 0) {
        stepCounter -= 15; // Jumps back 15 steps to the start of the current bar
    } else {
        stepCounter++;
    }
}

function scheduler() {
    try {
        const { ctx } = initStudio();
        while (nextNoteTime < ctx.currentTime + 0.1) {
            scheduleNote(stepCounter, nextNoteTime);
            nextNote();
        }
        schedulerTimer = window.setTimeout(scheduler, 25);
    } catch {
        isMusicPlaying = false;
    }
}

export function startMusic(wave: number = 1): void {
    if (isMusicPlaying) return;
    try {
        const { ctx } = initStudio();
        stopMenuMusic();
        
        // --- SURGICAL SYNC RESET ---
        window.clearTimeout(schedulerTimer);
        stepCounter = 0;
        nextNoteTime = ctx.currentTime + 0.05;
        musicStartTime = ctx.currentTime;
        isPausedInternally = false;
        
        randomizeInstrumentsAndTheory();
        lastProcessedWave = -1; // Reset before update!
        updateActiveTracks(wave);
        isMusicPlaying = true;

        // BUGFIX: Totally reset the streaks upon ANY start!
        const now = ctx.currentTime;
        if (shimmerWet) { shimmerWet.gain.cancelScheduledValues(now); shimmerWet.gain.setValueAtTime(0.15, now); }
        if (delayWet) { delayWet.gain.cancelScheduledValues(now); delayWet.gain.setValueAtTime(0.12, now); }
        if (hyperChorusWet) { hyperChorusWet.gain.cancelScheduledValues(now); hyperChorusWet.gain.setValueAtTime(0.05, now); }

        if (bulletShimmerWet) { bulletShimmerWet.gain.cancelScheduledValues(now); bulletShimmerWet.gain.setValueAtTime(0, now); }
        if (bulletDelayWet) { bulletDelayWet.gain.cancelScheduledValues(now); bulletDelayWet.gain.setValueAtTime(0, now); }
        if (bulletChorusWet) { bulletChorusWet.gain.cancelScheduledValues(now); bulletChorusWet.gain.setValueAtTime(0, now); }

        if (filterLFOWetGain) { filterLFOWetGain.gain.cancelScheduledValues(now); filterLFOWetGain.gain.setValueAtTime(0, now); }
        if (globalWashOutFilter) { globalWashOutFilter.frequency.cancelScheduledValues(now); globalWashOutFilter.frequency.setValueAtTime(20000, now); }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).__qwertyTranceGaterActive = false;
        if (globalTranceGater) globalTranceGater.gain.value = 1;

        streakMilestones.forEach(m => {
            m.active = false;
        });

        scheduler();
    } catch {
        isMusicPlaying = false;
    }
}

export function updateMusic(state: any, streak: number = 0): void {
    // Store game state reference so scheduler can authorize wave changes
    (window as any).__qwertyGameState = state;
    
    // Sync both Streak and Wave for the Rhythmic Engine
    currentStreak = streak; 
    currentWave = state.wave || 1;

    if (isMusicPlaying) {
        processStreakFX(currentStreak);
    }
}

export function stopMusic(): void {
    if (!isMusicPlaying) return;
    window.clearTimeout(schedulerTimer);
    isMusicPlaying = false;
    
    // Cleanly kill any active master bus nodes or pending notes
    const { ctx } = initStudio();
    
    // FADE OUT PAD ON DEATH (Robust Lifecycle Fix)
    if (activePadGain) {
        try {
            const now = ctx.currentTime || 0;
            activePadGain.gain.cancelScheduledValues(now);
            activePadGain.gain.setTargetAtTime(0, now, 0.1); // Immediate 100ms fade
            
            // Hard Stop all oscillators to guarantee silence
            activePadOscs.forEach(osc => {
                try { 
                    osc.stop(now + 0.1); 
                    osc.disconnect();
                } catch(e) {}
            });
        } catch(e) {}
    }
    
    // EXPLICIT CLEANUP: Free memory and clear guards for next run
    activePadGain = null;
    activePadOscs = [];
    padTriggeredInThisRun = false;
    lastProcessedWave = -1;
}

// ─── AMBIENT SPACE MENU PAD (BUGFIXED FOR VITE HMR) ───
// We use a global window object to store oscillators so that Vite Hot Reloading 
// modifying the local React module state doesn't wipe our ability to stop the audio.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const globalWindow = window as any;

export function getMusicPulse(): number {
    if (!audioCtx) return 0;
    const now = audioCtx.currentTime;

    // If not playing a game, use the menu pad BPM (110)
    const activeBPM = isMusicPlaying ? currentBPM : 110;
    const bps = activeBPM / 60;
    const beatDuration = 1 / bps;

    // Smooth pulse based on absolute time since start (or 0 for menu)
    // Using simple modulo logic for the "dance"
    const timeSinceStart = isMusicPlaying ? (now - musicStartTime) : now;
    const progress = (timeSinceStart % beatDuration) / beatDuration;

    // Sharp impact at the start of the beat, then decay
    return Math.exp(-progress * 5);
}

export function startMenuMusic(): void {
    // If already playing menu music OR an active game song is playing, don't restart/interrupt
    if (globalWindow.__qwertyMenuPlaying || isMusicPlaying) return;

    try {
        const { ctx, masterBus, reverbBus } = initStudio();
        // Force cleanup before restart, hitting global ghosts
        stopMenuMusic();

        globalWindow.__qwertyMenuPlaying = true;
        globalWindow.__qwertyMenuOscs = [];

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-26, ctx.currentTime); // Ligeramente más bajo para dejar aire
        compressor.knee.setValueAtTime(40, ctx.currentTime); // Más suave todavía
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.06, ctx.currentTime);
        compressor.release.setValueAtTime(0.25, ctx.currentTime);
        
        const preMaster = ctx.createGain();
        const headRoomGainNode = ctx.createGain();
        headRoomGainNode.gain.setValueAtTime(0.58, ctx.currentTime); // More headroom for pads
        const gainNode = ctx.createGain();
        globalWindow.__qwertyMenuGain = gainNode;

        gainNode.gain.setValueAtTime(0.001, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 3.0); // Beautiful slow fade in
        gainNode.connect(instrumentBus || masterBus);
        gainNode.connect(reverbBus);

        const filter = ctx.createBiquadFilter();
        globalWindow.__qwertyMenuFilter = filter;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(600, ctx.currentTime); // Brighter baseline (less "deep" sludge)
        filter.Q.value = 1.2;
        filter.connect(gainNode);

        const padWave: OscillatorType = 'sawtooth';

        // Option 2 Chord (Sus-style stability with Buzz)
        const st = [NOTES.G, NOTES.C, NOTES.D, NOTES.G * 2]; // Original first proposal chord with Sawtooth
        [-5, 0, 5, 2].forEach((detuneVal, index) => {
            const osc = ctx.createOscillator();
            osc.type = padWave;
            osc.frequency.setValueAtTime(st[index], ctx.currentTime);
            osc.detune.setValueAtTime(detuneVal, ctx.currentTime);

            const oscGain = ctx.createGain();
            oscGain.gain.value = index === 3 ? 0.1 : 0.25; // Gentler high octave
            osc.connect(oscGain).connect(filter);

            osc.start();
            globalWindow.__qwertyMenuOscs.push(osc);
        });

        let time = 0;
        globalWindow.__qwertyMenuTimer = window.setInterval(() => {
            try {
                time += 0.1;
                const cutoff = 600 + Math.sin(time * 0.25) * 350; // Stable breathing filter (350-950Hz)
                if (globalWindow.__qwertyMenuFilter) {
                    globalWindow.__qwertyMenuFilter.frequency.setTargetAtTime(cutoff, getCtx().currentTime, 0.15);
                }
            } catch { /* ignore */ }
        }, 100);

    } catch {
        globalWindow.__qwertyMenuPlaying = false;
    }
}

export function stopMenuMusic(): void {
    globalWindow.__qwertyMenuPlaying = false;
    if (globalWindow.__qwertyMenuTimer) {
        window.clearInterval(globalWindow.__qwertyMenuTimer);
        globalWindow.__qwertyMenuTimer = null;
    }

    try {
        const mGain = globalWindow.__qwertyMenuGain;
        if (mGain) {
            const ctx = getCtx();
            const now = ctx.currentTime;

            // Immediately drop volume to prevent ghost hangovers
            mGain.gain.cancelScheduledValues(now);
            mGain.gain.setTargetAtTime(0.001, now, 0.05); // immediate 50ms fade
            setTimeout(() => {
                try { mGain.disconnect(); } catch { /* ignore */ }
            }, 100);
            globalWindow.__qwertyMenuGain = null;
        }

        if (globalWindow.__qwertyMenuFilter) {
            try { globalWindow.__qwertyMenuFilter.disconnect(); } catch { /* ignore */ }
            globalWindow.__qwertyMenuFilter = null;
        }

        // Hard disconnect globally tracked nodes to absolutely guarantee silence against HMR
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ghosts = globalWindow.__qwertyMenuOscs as any[];
        if (ghosts && ghosts.length > 0) {
            ghosts.forEach(osc => {
                try {
                    osc.stop(getCtx().currentTime + 0.1);
                    setTimeout(() => osc.disconnect(), 150);
                } catch { /* ignore */ }
            });
            globalWindow.__qwertyMenuOscs = [];
        }
    } catch { /* ignore */ }
}

// ─── PROCEDURAL FM HIT SYNTH & SFX ───

function playWaveTransitionEffect(): void {
    try {
        const { ctx, masterBus, reverbBus } = initStudio();

        // PURE ORIGINAL AIR SWEEP
        const noise = getNoiseBuffer(ctx);
        const source = ctx.createBufferSource();
        source.buffer = noise;
        const filter = ctx.createBiquadFilter();

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(100, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(8000, ctx.currentTime + 1.8);
        filter.Q.value = 1.0;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 1.0);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.2);

        source.connect(filter).connect(gain).connect(masterBus);
        gain.connect(reverbBus);

        source.start(); source.stop(ctx.currentTime + 2.5);
    } catch { /* ignore */ }
}

export function playStreakLossEffect(): void {
    try {
        const { ctx, masterBus } = initStudio();
        const now = ctx.currentTime;

        // 1. POWER DOWN (Slumping frequency)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine'; // More deep and clean drowning drop
        osc.frequency.setValueAtTime(150, now); // Deepened per feedback
        osc.frequency.exponentialRampToValueAtTime(20, now + 1.2);

        gain.gain.setValueAtTime(0.3, now); // Slightly louder since sine is less aggressive
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

        osc.connect(gain).connect(masterBus);
        osc.start(); osc.stop(now + 1.0);

        // 2. WASH OUT (Underwater "Drowning" sweep)
        if (globalWashOutFilter) {
            globalWashOutFilter.frequency.cancelScheduledValues(now);
            globalWashOutFilter.frequency.setValueAtTime(20000, now);
            // Slower sinking drop per feedback
            globalWashOutFilter.frequency.exponentialRampToValueAtTime(150, now + 0.45);
            // Slowly resurface
            globalWashOutFilter.frequency.exponentialRampToValueAtTime(20000, now + 2.0);
        }

        // 3. UNDERWATER BUBBLE/BLOOP
        const bloop = ctx.createOscillator();
        const bloopGain = ctx.createGain();
        bloop.type = 'sine';
        bloop.frequency.setValueAtTime(400, now);
        bloop.frequency.exponentialRampToValueAtTime(40, now + 0.4); // Sinking bloop

        bloopGain.gain.setValueAtTime(0.15, now);
        bloopGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

        bloop.connect(bloopGain).connect(masterBus);
        bloop.start(now); bloop.stop(now + 0.5);

        // 4. GLITCH NOISE (Bubble texture)
        const noise = getNoiseBuffer(ctx);
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = noise;
        const nGain = ctx.createGain();
        const nFilter = ctx.createBiquadFilter();
        nFilter.type = 'lowpass';
        nFilter.frequency.value = 400; // Deep muffle
        nFilter.Q.value = 10; // Resonant bubble feel
        nGain.gain.setValueAtTime(0.08, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        nSrc.connect(nFilter).connect(nGain).connect(masterBus);
        nSrc.start(); nSrc.stop(now + 0.7);

    } catch { /* ignore */ }
}

export function playShoot(): void {
    try {
        const r = shootRecipe;
        const { ctx, masterBus, reverbBus } = initStudio();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();

        panner.pan.setValueAtTime((Math.random() * 2 - 1) * 0.3, ctx.currentTime);

        osc.type = r.wave;
        osc.frequency.setValueAtTime(r.startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, r.endFreq), ctx.currentTime + r.duration * 0.6);

        // Lower shooting volume for better music integration
        gain.gain.setValueAtTime(r.volume * 0.6, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + r.duration);

        // Aggressive Metallic FM synthesis
        if (r.useFM) {
            const mod = ctx.createOscillator();
            const modGain = ctx.createGain();
            mod.type = r.fmWave;
            mod.frequency.setValueAtTime(r.startFreq * r.fmRatio, ctx.currentTime);
            modGain.gain.setValueAtTime(r.fmDepth, ctx.currentTime);
            modGain.gain.exponentialRampToValueAtTime(1, ctx.currentTime + r.duration);
            mod.connect(modGain).connect(osc.frequency);
            mod.start(ctx.currentTime);
            mod.stop(ctx.currentTime + r.duration + 0.02);
        }

        osc.connect(gain).connect(panner).connect(masterBus);
        gain.connect(reverbBus); // Shoot reverb for dark presence
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + r.duration + 0.02);

        // Industrial Noise burst layer (Crucial for Dark Techno)
        if (r.noiseLayer) {
            const noise = getNoiseBuffer(ctx);
            const nSrc = ctx.createBufferSource();
            nSrc.buffer = noise;
            const nFilter = ctx.createBiquadFilter();
            nFilter.type = 'highpass';
            nFilter.frequency.value = 4000;
            const nGain = ctx.createGain();
            nGain.gain.setValueAtTime(r.volume * 1.2, ctx.currentTime); // Louder noise
            nGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + r.duration * 0.4);
            nSrc.connect(nFilter).connect(nGain).connect(masterBus);
            nSrc.start(ctx.currentTime);
            nSrc.stop(ctx.currentTime + r.duration);
        }
    } catch { /* ignore */ }
}


export function playMiss(): void {
    try {
        const { ctx, masterBus } = initStudio();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain).connect(masterBus);

        osc.type = 'triangle'; // Smoother miss sound
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.1);

        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.15);
    } catch { /* ignore */ }
}

function playStreakRiser(multiplier: number) {
    try {
        const { ctx, masterBus, reverbBus } = initStudio();
        const now = ctx.currentTime;

        // Dark Techno Milestone Chime
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(multiplier * 10, now);
        osc.frequency.exponentialRampToValueAtTime(multiplier * 20, now + 1.0);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

        osc.connect(gain).connect(masterBus);
        gain.connect(reverbBus);

        // Noise Sweep accompaniment
        const noise = getNoiseBuffer(ctx);
        const source = ctx.createBufferSource();
        source.buffer = noise;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2000, now);
        filter.frequency.exponentialRampToValueAtTime(8000, now + 0.8);
        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.08, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

        source.connect(filter).connect(noiseGain).connect(masterBus);
        source.start(now); source.stop(now + 1.2);

        osc.start(now); osc.stop(now + 1.6);
    } catch { /* ignore */ }
}

 export function playGameOver(): void {
    try {
        const { ctx, masterBus, reverbBus } = initStudio();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain).connect(masterBus);
        gain.connect(reverbBus);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 1.2);

        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 1.5);
    } catch { /* ignore */ }
}

export function playStart(): void {
    try {
        const { ctx, masterBus, reverbBus } = initStudio();
        const now = ctx.currentTime;
        [440, 554, 659].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain).connect(masterBus);
            gain.connect(reverbBus);

            osc.type = 'sine'; // More angelic start sound
            osc.frequency.setValueAtTime(freq, now + i * 0.1);

            gain.gain.setValueAtTime(0.15, now + i * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.2);

            osc.start(now + i * 0.1);
            osc.stop(now + i * 0.1 + 0.25);
        });
    } catch { /* ignore */ }
}

export function playHit(): void {
    try {
        const { ctx, masterBus, reverbBus } = initStudio();

        // VOLCA FM SYNTHESIS - Harmonic Melodic Hit
        const carrier = ctx.createOscillator();
        const modulator = ctx.createOscillator();
        const modulatorGain = ctx.createGain();
        const mainGain = ctx.createGain();
        const panner = ctx.createStereoPanner();

        // Base Synth Config (cloned to allow mutation per hit)
        const config = { ...hitSynthConfig };
        let note = currentScale[Math.floor(Math.random() * currentScale.length)];

        // Randomize octave: 50% deep, 50% clicky
        const octMult = Math.random() < 0.5 ? 2 : (Math.random() < 0.5 ? 4 : 8);
        note *= octMult;

        let sendToDelay = false;
        let sendToShimmer = false;
        let sendToChorus = false;

        // ─── BULLET EVOLUTION CHAINS ───
        if (currentBulletEvolution === 'echoSniper') {
            if (currentStreak >= 25) {
                sendToDelay = true;
            }
            if (currentStreak >= 50) {
                config.decay += 0.3; // Much longer echoing tail
                config.fmRatio = 1.5; // Harmonic fifth ratio
            }
            if (currentStreak >= 100) {
                config.carrier = 'sawtooth'; // Extremely sharp laser
                config.attack = 0.001;
                note *= 1.5; // Up a perfect fifth for that "super shot" feel
                config.fmDepth = 8000;
            }
        }
        else if (currentBulletEvolution === 'abyssCannon') {
            if (currentStreak >= 25) {
                sendToShimmer = true; // Washes out into massive space
            }
            if (currentStreak >= 50) {
                note *= 0.25; // 2 octaves down, deep sub cannon
                config.carrier = 'sine';
                config.pitchEnvelopeType = 'whip';
                config.decay = 0.4;
            }
            if (currentStreak >= 100) {
                config.attack = 0.05;
                config.decay = 0.8; // Endless abyssal tail
                config.fmDepth += 5000;
                // Add a second harmonic layer logic via note multiplication
                note *= 0.5; // Even deeper
            }
        }
        else if (currentBulletEvolution === 'shatterShot') {
            if (currentStreak >= 25) {
                // We add a literal burst of white noise
                const noise = getNoiseBuffer(ctx);
                const noiseSrc = ctx.createBufferSource();
                noiseSrc.buffer = noise;
                const noiseFilter = ctx.createBiquadFilter();
                noiseFilter.type = 'highpass';
                noiseFilter.frequency.value = 5000;
                const noiseGain = ctx.createGain();
                noiseGain.gain.value = 0.15;
                noiseSrc.connect(noiseFilter).connect(noiseGain).connect(mainGain);
                noiseSrc.start(ctx.currentTime);
                noiseSrc.stop(ctx.currentTime + 0.1);
            }
            if (currentStreak >= 50) {
                config.fmRatio = 3.1415; // Pi ratio = Inharmonic "Digital Shatter"
                config.pitchEnvelopeType = 'static'; // No pitch bend = metallic crash
            }
            if (currentStreak >= 100) {
                config.fmDepth = 18000; // Literal destruction
                config.attack = 0.001;
                config.decay = 0.2;
                config.carrier = 'square';
                // Randomize note per shot for a "chaotic glitch" feel at 100x
                note *= (0.9 + Math.random() * 0.2);
            }
        }
        else if (currentBulletEvolution === 'phaserBeam') {
            if (currentStreak >= 25) {
                sendToChorus = true; // Widens the beam significantly
            }
            if (currentStreak >= 50) {
                config.modulator = 'triangle';
                config.pitchEnvelopeType = 'static'; // Removed bloopUp
                config.decay = Math.max(0.4, config.decay);
                config.fmRatio = 0.25; // Vocal-like phaser gurgle
            }
            if (currentStreak >= 100) {
                config.fmDepth = 6000;
                note *= 0.5; // Drop octave
                // At 100x, add a rapid LFO to the FM depth locally
                const lfo = ctx.createOscillator();
                lfo.frequency.value = 20; // 20Hz rapid buzz
                const lfoGain = ctx.createGain();
                lfoGain.gain.value = 2000;
                lfo.connect(lfoGain).connect(modulatorGain.gain);
                lfo.start(ctx.currentTime);
                lfo.stop(ctx.currentTime + config.decay);
            }
        }

        carrier.type = config.carrier;
        carrier.frequency.setValueAtTime(note, ctx.currentTime);

        const env = config.pitchEnvelopeType;
        if (env === 'laserDown') {
            carrier.frequency.exponentialRampToValueAtTime(note * 0.3, ctx.currentTime + config.attack + config.decay);
        } else if (env === 'thump') {
            // Aggressive pitch drop for impact
            carrier.frequency.exponentialRampToValueAtTime(note * 0.05, ctx.currentTime + 0.02);
            carrier.frequency.exponentialRampToValueAtTime(20, ctx.currentTime + config.attack + config.decay);
        } else if (env === 'whip') {
            carrier.frequency.linearRampToValueAtTime(note * 4, ctx.currentTime + config.attack);
            carrier.frequency.exponentialRampToValueAtTime(note * 0.1, ctx.currentTime + config.attack + config.decay);
        } else if (env === 'static') {
            // No pitch bend, pure FM tone
        }

        modulator.type = config.modulator;
        modulator.frequency.setValueAtTime(note * config.fmRatio, ctx.currentTime);

        modulatorGain.gain.setValueAtTime(config.fmDepth, ctx.currentTime);
        modulatorGain.gain.exponentialRampToValueAtTime(1, ctx.currentTime + config.decay);

        modulator.connect(modulatorGain);
        modulatorGain.connect(carrier.frequency);

        mainGain.gain.setValueAtTime(0.001, ctx.currentTime);
        mainGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + config.attack); // Reduced from 0.1
        mainGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + config.attack + config.decay);

        panner.pan.setValueAtTime((Math.random() * 2 - 1) * 0.4, ctx.currentTime);

        carrier.connect(mainGain).connect(panner).connect(masterBus);
        mainGain.connect(reverbBus);

        // Apply Streak Routing 
        const now = ctx.currentTime;
        if (sendToDelay && pingPongDelay && bulletDelayWet && delayFeedback) {
            delayFeedback.gain.value = 0.6;
            bulletDelayWet.gain.setValueAtTime(0.45, now);
            mainGain.connect(pingPongDelay);
        }
        if (sendToChorus && hyperChorusDelay && bulletChorusWet) {
            bulletChorusWet.gain.setValueAtTime(0.7, now);
            mainGain.connect(hyperChorusDelay);
        }
        if (sendToShimmer && shimmerReverbFilter && bulletShimmerWet) {
            bulletShimmerWet.gain.setValueAtTime(0.8, now);
            mainGain.connect(shimmerReverbFilter);
        }

        const stopTime = ctx.currentTime + config.attack + config.decay + 0.1;
        modulator.start(ctx.currentTime);
        carrier.start(ctx.currentTime);
        modulator.stop(stopTime);
        carrier.stop(stopTime);

    } catch { /* ignore */ }
}

// ─── AUDIO DIAGNOSTIC API ───
// ─── AUDIO DIAGNOSTIC API ───

export function getAudioDiagnostic() {
    const tracks = [
        { id: 'kick', name: 'Kick', recipe: kickRecipe?.name || '?', gain: debugGains.kick },
        { id: 'bassLine', name: 'Bass', recipe: bassRecipe?.name || '?', gain: debugGains.bassLine },
        { id: 'claps', name: 'Claps', recipe: clapRecipe?.name || '?', gain: debugGains.claps },
        { id: 'closedHats', name: 'Hats (C)', recipe: hatRecipe?.name || '?', gain: debugGains.closedHats },
        { id: 'openHats', name: 'Hats (O)', recipe: hatRecipe?.name || '?', gain: debugGains.openHats },
        { id: 'shaker', name: 'Shaker', recipe: 'Shaker', gain: debugGains.shaker },
        { id: 'padEternal', name: 'Pad', recipe: padRecipe?.name || '?', gain: debugGains.padEternal },
        { id: 'fxZaps', name: 'FX', fxPool: activeFXPool.map(r => r.name), gain: debugGains.fxZaps },
        { id: 'arpeggiator', name: 'Arp', recipe: arpRecipe?.name || '?', gain: debugGains.arpeggiator },
        { id: 'chordStabs', name: 'Stabs', recipe: stabRecipe?.name || '?', gain: debugGains.chordStabs },
        { id: 'acidBass', name: 'Acid Bass', recipe: 'Mutation', gain: debugGains.acidBass },
        { id: 'acidArp', name: 'Acid Arp', recipe: 'Mutation', gain: debugGains.acidArp },
        { id: 'acidStab', name: 'Acid Stab', recipe: 'Mutation', gain: debugGains.acidStab }
    ];

    return {
        wave: currentWave,
        bpm: currentBPM,
        activeTracks: Array.from(activeTracks),
        instruments: tracks,
        gains: debugGains,
        isGodMode: (window as any).__qwertyGameState?.debugMode || false
    };
}

export function setTrackGain(id: string, value: number) {
    if (debugGains[id] !== undefined) {
        debugGains[id] = value;
    }
}

export function toggleTrackManual(id: string, force?: boolean) {
    const current = activeTracks.has(id);
    const next = force !== undefined ? force : !current;
    
    if (next) {
        activeTracks.add(id);
        manualTrackOverrides.set(id, true);
    } else {
        activeTracks.delete(id);
        manualTrackOverrides.set(id, false);
    }
}

export function debugForceWave(num: number) {
    currentWave = num;
    const gameState = (window as any).__qwertyGameState;
    if (gameState) gameState.wave = num;
    updateActiveTracks(num);
}
