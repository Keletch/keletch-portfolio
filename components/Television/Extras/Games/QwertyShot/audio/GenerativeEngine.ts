import { 
    NOTES, currentScale, setScale, setKickRecipe, setKickBaseFreq, 
    setBassRecipe, setArpRecipe, setShootRecipe, setClapRecipe, setHatRecipe, 
    setStabRecipe, setPadRecipe, setActiveFXPool, setFxPoolIndex, setZapPattern, 
    setBassPattern, setArpPattern, setChordStabPattern, setMutationDeck, 
    setCurrentBulletEvolution, setStreakMilestones, setSlowAttackModulatorVolume,
    kickRecipe, bassRecipe, arpRecipe, shootRecipe, clapRecipe, hatRecipe, 
    stabRecipe, padRecipe, activeFXPool, zapPattern, bassPattern, arpPattern, 
    chordStabPattern, mutationDeck, currentBulletEvolution, streakMilestones,
    activeTracks, activeMutations, lastProcessedWave, setLastProcessedWave
} from './AudioState';
import { KickRecipe, BassRecipe, ArpRecipe, ShootRecipe, ClapRecipe, HatRecipe, StabRecipe, PadRecipe, FXRecipe, BulletEvolution } from './AudioTypes';

export function randomizeInstrumentsAndTheory() {
    const root = NOTES.A; 

    const phrygianScale = [0, 1, 3, 5, 7, 8, 10];
    setScale(phrygianScale.map(interval => root * Math.pow(2, (interval - 12) / 12)));

    const kickRecipes: KickRecipe[] = [
        { name: 'dark_sub', wave: 'sine', startFreq: 120, endFreq: 25, decay: 0.5, clickLayer: true, distortion: false, noiseLayer: false, filterCutoff: 400, rumble: 0.8, clickFreq: 250 },
        { name: 'distorted', wave: 'triangle', startFreq: 150, endFreq: 30, decay: 0.3, clickLayer: true, distortion: true, noiseLayer: false, filterCutoff: 3000, rumble: 0.4, clickFreq: 300 },
        { name: 'gabber', wave: 'square', startFreq: 220, endFreq: 20, decay: 0.2, clickLayer: true, distortion: true, noiseLayer: false, filterCutoff: 5000, rumble: 0.2, clickFreq: 450 },
        { name: 'industrial', wave: 'square', startFreq: 120, endFreq: 25, decay: 0.15, clickLayer: true, distortion: true, noiseLayer: true, filterCutoff: 4000, rumble: 0.6, clickFreq: 350 },
        { name: 'punchy_909', wave: 'sine', startFreq: 180, endFreq: 35, decay: 0.25, clickLayer: true, distortion: true, noiseLayer: false, filterCutoff: 2500, rumble: 0.5, clickFreq: 400 },
        { name: 'lofi_dark', wave: 'triangle', startFreq: 90, endFreq: 35, decay: 0.4, clickLayer: false, distortion: false, noiseLayer: true, filterCutoff: 600, rumble: 0.7, clickFreq: 150 },
        { name: 'deep_techno', wave: 'sine', startFreq: 80, endFreq: 28, decay: 0.6, clickLayer: false, distortion: false, noiseLayer: false, filterCutoff: 300, rumble: 0.9, clickFreq: 180 },
    ];
    const kr = kickRecipes[Math.floor(Math.random() * kickRecipes.length)];
    setKickRecipe(kr);
    setKickBaseFreq(kr.startFreq * 0.5);

    const bassRecipes: BassRecipe[] = [
        { name: 'sub_thumper', wave: 'triangle', wave2: 'sine', detuneCents: 5, filterType: 'lowpass', filterQ: 4, filterCutoffStart: 800, filterCutoffEnd: 40, filterDecay: 0.2, decay: 0.4, volume: 0.45, distortion: 20, useFM: false, fmRatio: 1, fmDepth: 0, lfoFreq: 0.5, lfoDepth: 0 },
        { name: 'rubber_acid', wave: 'sawtooth', wave2: null, detuneCents: 0, filterType: 'lowpass', filterQ: 14, filterCutoffStart: 2500, filterCutoffEnd: 80, filterDecay: 0.15, decay: 0.35, volume: 0.38, distortion: 45, useFM: false, fmRatio: 1, fmDepth: 0, lfoFreq: 2.0, lfoDepth: 500 },
        { name: 'industrial', wave: 'square', wave2: 'sawtooth', detuneCents: 12, filterType: 'lowpass', filterQ: 8, filterCutoffStart: 1200, filterCutoffEnd: 150, filterDecay: 0.2, decay: 0.3, volume: 0.35, distortion: 60, useFM: true, fmRatio: 1.5, fmDepth: 800, lfoFreq: 1.0, lfoDepth: 200 },
        { name: 'fm_phantom', wave: 'sine', wave2: 'sine', detuneCents: 15, filterType: 'lowpass', filterQ: 2, filterCutoffStart: 600, filterCutoffEnd: 60, filterDecay: 0.3, decay: 0.6, volume: 0.42, distortion: 10, useFM: true, fmRatio: 0.5, fmDepth: 1200, lfoFreq: 0.2, lfoDepth: 100 },
    ];
    setBassRecipe(bassRecipes[Math.floor(Math.random() * bassRecipes.length)]);

    const arpRecipes: ArpRecipe[] = [
        { name: 'classic', wave: 'square', wave2: null, detuneCents: 0, filterCutoff: 5000, filterQ: 1, filterDecay: 0, useFM: false, fmRatio: 1, fmDepth: 0, volume: 0.14 },
        { name: 'sync_saw', wave: 'sawtooth', wave2: 'sawtooth', detuneCents: 12, filterCutoff: 3500, filterQ: 4, filterDecay: 0.1, useFM: false, fmRatio: 1, fmDepth: 0, volume: 0.12 },
        { name: 'plucky_pulse', wave: 'pulse' as OscillatorType, wave2: null, detuneCents: 0, filterCutoff: 6000, filterQ: 2, filterDecay: 0.05, useFM: true, fmRatio: 2.0, fmDepth: 500, volume: 0.13 },
    ];
    setArpRecipe(arpRecipes[Math.floor(Math.random() * arpRecipes.length)]);

    setShootRecipe({ name: 'laser_fm', wave: 'square', startFreq: 1200, endFreq: 100, duration: 0.12, useFM: true, fmWave: 'sawtooth', fmRatio: 3, fmDepth: 1200, noiseLayer: true, volume: 0.08 });

    const clapRecipes: ClapRecipe[] = [
        { name: 'standard', filterFreq: 1800, filterQ: 1, multiTap: true, tonal: false, tonalFreq: 200, decay: 0.15 },
        { name: 'digital', filterFreq: 2500, filterQ: 3, multiTap: false, tonal: true, tonalFreq: 400, decay: 0.08 },
        { name: 'industrial', filterFreq: 1200, filterQ: 0.5, multiTap: true, tonal: true, tonalFreq: 150, decay: 0.25 },
    ];
    setClapRecipe(clapRecipes[Math.floor(Math.random() * clapRecipes.length)]);

    const hatRecipes: HatRecipe[] = [
        { name: 'crispy', hpFreq: 7500, bpFreq: 9000, bpQ: 1.2, decay: 0.03, tonal: false, tonalFreq: 8000 },
        { name: 'metallic', hpFreq: 6000, bpFreq: 12000, bpQ: 4.0, decay: 0.05, tonal: true, tonalFreq: 9500 },
        { name: 'analog', hpFreq: 5000, bpFreq: 7000, bpQ: 0.8, decay: 0.04, tonal: false, tonalFreq: 2000 },
    ];
    setHatRecipe(hatRecipes[Math.floor(Math.random() * hatRecipes.length)]);

    const stabRecipes: StabRecipe[] = [
        { name: 'detuned', wave: 'sawtooth' as OscillatorType, wave2: 'sawtooth' as OscillatorType, detuneCents: 10, filterCutoff: 3000, filterQ: 2 },
        { name: 'metallic_sq', wave: 'square' as OscillatorType, wave2: 'sine' as OscillatorType, detuneCents: 5, filterCutoff: 4500, filterQ: 10 },
        { name: 'chime', wave: 'triangle' as OscillatorType, wave2: 'square' as OscillatorType, detuneCents: 20, filterCutoff: 6000, filterQ: 1 },
    ];
    setStabRecipe(stabRecipes[Math.floor(Math.random() * stabRecipes.length)]);
    
    const padRecipesPool: PadRecipe[] = [
        { name: 'ghost_mist', wave: 'sine', wave2: 'triangle', wave3: null, detuneCents: 15, filterStart: 400, filterEnd: 800, filterQ: 1, attack: 2, release: 2, noiseMix: 0.25, macroRandom: 0.5, gateRhythm: [1, 2, 3, 4][Math.floor(Math.random() * 4)] as 1|2|3|4 },
        { name: 'void_echo', wave: 'sine', wave2: 'sine', wave3: 'sine', detuneCents: 30, filterStart: 200, filterEnd: 500, filterQ: 0.5, attack: 4, release: 4, noiseMix: 0.4, macroRandom: 0.8, gateRhythm: 1 },
        { name: 'industrial_breathe', wave: 'sawtooth', wave2: 'triangle', wave3: null, detuneCents: 5, filterStart: 100, filterEnd: 1500, filterQ: 2, attack: 1, release: 1, noiseMix: 0.1, macroRandom: 0.2, gateRhythm: 4 },
    ];
    setPadRecipe(padRecipesPool[Math.floor(Math.random() * padRecipesPool.length)]);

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

    const shuffledCatalog = [...DARK_FX_CATALOG].sort(() => Math.random() - 0.5);
    setActiveFXPool(shuffledCatalog.slice(0, 10));
    setFxPoolIndex(0);

    const fxPatterns: (boolean | null)[][] = [
        Array(64).fill(false).map((_, i) => [10].includes(i)),
        Array(64).fill(false).map((_, i) => [2].includes(i)),
        Array(64).fill(false).map((_, i) => [36].includes(i)),
        Array(64).fill(false).map((_, i) => [46].includes(i)),
        Array(64).fill(false).map((_, i) => [63].includes(i)),
        Array(64).fill(false).map((_, i) => [24].includes(i)),
        Array(64).fill(false).map((_, i) => [32].includes(i)),
        Array(64).fill(false).map((_, i) => (Math.random() < 0.01)),
        Array(64).fill(false).map((_, i) => [12].includes(i)),
        Array(64).fill(false).map((_, i) => [60].includes(i)),
    ];

    let patternIdx = 7;
    const fxname = activeFXPool[0]?.name || "";
    if (fxname === 'void_whisper' || fxname === 'abyss_crawler' || fxname === 'deep_vent') patternIdx = 0;
    else if (fxname === 'bio_pulse' || fxname === 'biological_hum') patternIdx = 8;
    else if (fxname === 'neural_spark' || fxname === 'neural_drift') patternIdx = 2;
    else if (fxname === 'circuit_shadow' || fxname === 'circuit_static') patternIdx = 5;
    else if (fxname === 'void_sonar' || fxname === 'dark_sonar') patternIdx = 3;
    else if (fxname === 'industrial_void' || fxname === 'industrial_sigh' || fxname === 'industrial_mist') patternIdx = 6;
    else if (fxname === 'metallic_ghost' || fxname === 'metallic_dist') patternIdx = 1;
    else if (fxname === 'atmospheric_static' || fxname === 'static_swells') patternIdx = 9;
    else if (fxname === 'cold_shiver' || fxname === 'machinery_echo') patternIdx = 4;
    
    setZapPattern(fxPatterns[patternIdx]);

    const newBassPattern: (number|null)[] = [];
    const newArpPattern: (number|null)[] = [];
    const newChordStabPattern: (number|null)[] = [];
    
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
            newBassPattern.push(...bassB);
            newArpPattern.push(...arpB);
            newChordStabPattern.push(...stabGroove);
        } else {
            newBassPattern.push(...bassGroove);
            newArpPattern.push(...arpGroove);
            newChordStabPattern.push(...stabGroove);
        }
    }
    
    setBassPattern(newBassPattern);
    setArpPattern(newArpPattern);
    setChordStabPattern(newChordStabPattern);

    const newMutationDeck = [
        'arpPitchJump', 'arpOscChange', 'arpGateActive', 'arpLFOActive', 'reverbIncrease',
        'percussionSwap', 'melodyChaos', 'fxChaos', 'toggleAcidArp', 'toggleAcidBass', 'toggleAcidStab'
    ];
    for (let i = newMutationDeck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newMutationDeck[i], newMutationDeck[j]] = [newMutationDeck[j], newMutationDeck[i]];
    }
    setMutationDeck(newMutationDeck);

    const chains: BulletEvolution[] = ['echoSniper', 'shatterShot', 'phaserBeam', 'abyssCannon'];
    setCurrentBulletEvolution(chains[Math.floor(Math.random() * chains.length)]);

    setStreakMilestones([
        { threshold: 25, active: false },
        { threshold: 50, active: false },
        { threshold: 100, active: false }
    ]);

    setSlowAttackModulatorVolume(0);
}

export function updateActiveTracks(wave: number) {
    if (wave === lastProcessedWave) return;
    setLastProcessedWave(wave);

    activeTracks.clear();
    activeMutations.clear();

    if (wave >= 1) {
        activeTracks.add('kick');
        activeTracks.add('bassLine');
    }

    if (wave >= 2) {
        activeTracks.add('claps');
        activeTracks.add('closedHats');
        activeTracks.add('openHats');
    }

    if (wave >= 3) {
        activeTracks.add('padEternal');
    }

    if (wave >= 4) {
        activeTracks.add('fxZaps');
        activeTracks.add('shaker');
    }

    if (wave >= 5) {
        activeTracks.add('arpeggiator');
        activeTracks.add('acidBass');
    }

    if (wave >= 6) {
        activeTracks.add('chordStabs');
    }

    if (wave >= 7) {
        const mutationsToApply = Math.max(0, wave - 6);
        for (let i = 0; i < mutationsToApply && i < mutationDeck.length; i++) {
            activeMutations.add(mutationDeck[i]);
        }
    }

    if (wave >= 8) {
        activeTracks.add('acidArp');
    }

    if (wave >= 9) {
        activeTracks.add('acidStab');
    }

    if (wave >= 11) {
        if (activeMutations.has('toggleAcidArp')) {
            if (Math.random() < 0.6) activeTracks.add('acidArp');
            else activeTracks.delete('acidArp');
        }
        if (activeMutations.has('toggleAcidBass')) {
            if (Math.random() < 0.6) activeTracks.add('acidBass');
            else activeTracks.delete('acidBass');
        }
        if (activeMutations.has('toggleAcidStab')) {
            if (Math.random() < 0.6) activeTracks.add('acidStab');
            else activeTracks.delete('acidStab');
        }
    }
}
