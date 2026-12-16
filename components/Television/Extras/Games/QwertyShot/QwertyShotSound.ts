import { audioCtx, getCtx } from './audio/AudioContext';
import { initStudio, masterBus, reverbBus, fxBus, delayWet, bulletDelayWet, hyperChorusWet, bulletChorusWet, shimmerWet, bulletShimmerWet, filterLFOWetGain, instrumentBus, globalWashOutFilter, globalTranceGater, bathroomFilter } from './audio/Mixer';
import { 
    isMusicPlaying, setIsMusicPlaying, nextNoteTime, setNextNoteTime,
    currentWave, setCurrentWave, currentStreak, setCurrentStreak, stepCounter, setStepCounter,
    schedulerTimer, setSchedulerTimer, currentBPM, setCurrentBPM, musicStartTime, setMusicStartTime,
    padTriggeredInThisRun, setPadTriggeredInThisRun, activePadGain, setActivePadGain, activePadOscs, setActivePadOscs, activePadRecipeName, setActivePadRecipeName, lastProcessedWave, setLastProcessedWave, activeTracks, debugGains, kickRecipe, bassRecipe, clapRecipe, hatRecipe, padRecipe, activeFXPool, arpRecipe, stabRecipe, manualTrackOverrides, streakMilestones, NOTES,
    isPausedInternally, setIsPausedInternally
} from './audio/AudioState';
import { randomizeInstrumentsAndTheory, updateActiveTracks } from './audio/GenerativeEngine';
import { scheduler, scheduleNote, nextNote } from './audio/Sequencer';
import { playShoot, playStart, playHit, processStreakFX, playMiss, playWaveTransitionEffect, playStreakLossEffect, playGameOver } from './audio/Synthesizers';

const globalWindow = window as any;

export { playShoot, playMiss, playHit, processStreakFX, playStart, playGameOver, playStreakLossEffect } from './audio/Synthesizers';

export function setMuffled(active: boolean): void {
    if (!bathroomFilter) return;
    setIsPausedInternally(active);
    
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
    setStepCounter(0);
    setNextNoteTime(ctx.currentTime + 0.05);
    setIsPausedInternally(false);
    
    // Restart logic
    scheduler();
}

export function startMusic(wave: number = 1): void {
    if (isMusicPlaying) return;
    try {
        const { ctx } = initStudio();
        stopMenuMusic();
        
        // --- SURGICAL SYNC RESET ---
        window.clearTimeout(schedulerTimer);
        setStepCounter(0);
        setNextNoteTime(ctx.currentTime + 0.05);
        setMusicStartTime(ctx.currentTime);
        setIsPausedInternally(false);
        
        randomizeInstrumentsAndTheory();
        setLastProcessedWave(-1); // Reset before update!
        updateActiveTracks(wave);
        setIsMusicPlaying(true);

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

        streakMilestones.forEach((m: any) => {
            m.active = false;
        });

        scheduler();
    } catch {
        setIsMusicPlaying(false);
    }
}

export function updateMusic(state: any, streak: number = 0): void {
    // Store game state reference so scheduler can authorize wave changes
    (window as any).__qwertyGameState = state;
    
    // Sync both Streak and Wave for the Rhythmic Engine
    setCurrentStreak(streak); 
    setCurrentWave(state.wave || 1);

    if (isMusicPlaying) {
        processStreakFX(currentStreak);
    }
}

export function stopMusic(): void {
    if (!isMusicPlaying) return;
    window.clearTimeout(schedulerTimer);
    setIsMusicPlaying(false);
    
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
    setActivePadGain(null);
    setActivePadOscs([]);
    setPadTriggeredInThisRun(false);
    setLastProcessedWave(-1);
}

export function getMusicPulse(): number {
    const gameState = (window as any).__qwertyGameState;
    
    // ── CASE A: Gameplay Sync (Phase Integration) ──
    // Uses the dilated phase from the engine for perfect, flicker-free movement
    if (gameState && (gameState.phase === 'playing' || gameState.phase === 'gameover') && gameState.pulsePhase !== undefined) {
        const progress = gameState.pulsePhase % 1.0;
        return Math.exp(-progress * 5);
    }

    // ── CASE B: Menu/Title Fallback ──
    if (!audioCtx) return 0;
    const now = (audioCtx.currentTime - musicStartTime);
    const activeBPM = 110; 
    const beatDuration = 60 / activeBPM;
    const progress = (now % beatDuration) / beatDuration;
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
            ghosts.forEach((osc: any) => {
                try {
                    osc.stop(getCtx().currentTime + 0.1);
                    setTimeout(() => osc.disconnect(), 150);
                } catch { /* ignore */ }
            });
            globalWindow.__qwertyMenuOscs = [];
        }
    } catch { /* ignore */ }
}

export function getAudioDiagnostic() {
    const tracks = [
        { id: 'kick', name: 'Kick', recipe: kickRecipe?.name || '?', gain: debugGains.kick },
        { id: 'bassLine', name: 'Bass', recipe: bassRecipe?.name || '?', gain: debugGains.bassLine },
        { id: 'claps', name: 'Claps', recipe: clapRecipe?.name || '?', gain: debugGains.claps },
        { id: 'closedHats', name: 'Hats (C)', recipe: hatRecipe?.name || '?', gain: debugGains.closedHats },
        { id: 'openHats', name: 'Hats (O)', recipe: hatRecipe?.name || '?', gain: debugGains.openHats },
        { id: 'shaker', name: 'Shaker', recipe: 'Shaker', gain: debugGains.shaker },
        { id: 'padEternal', name: 'Pad', recipe: padRecipe?.name || '?', gain: debugGains.padEternal },
        { id: 'fxZaps', name: 'FX', fxPool: activeFXPool.map((r: any) => r.name), gain: debugGains.fxZaps },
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
    setCurrentWave(num);
    const gameState = (window as any).__qwertyGameState;
    if (gameState) gameState.wave = num;
    updateActiveTracks(num);
}

