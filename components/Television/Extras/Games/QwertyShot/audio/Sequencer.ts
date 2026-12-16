import { audioCtx, getCtx } from './AudioContext';
import {
    isMusicPlaying, currentBPM, setStepCounter, stepCounter, nextNoteTime,
    setNextNoteTime, bassPattern, arpPattern, chordStabPattern, zapPattern,
    activeTracks, transitionSilenceCounter, setTransitionSilenceCounter,
    pendingWave, setPendingWave, kickBaseFreq, padTriggeredInThisRun,
    schedulerTimer, setSchedulerTimer, currentWave, setCurrentWave, currentScale, currentStreak, setCurrentBPM, setCurrentStreak, debugGains, activeMutations, arpRecipe, slowAttackModulatorVolume, setIsMusicPlaying, isPausedInternally
} from './AudioState';
import { initStudio, masterBus, fxBus, reverbBus, ambientBus, pingPongDelay, shimmerReverbFilter, globalAutoFilter, instrumentBus, filterLFOWetGain, fxSidechain, globalTranceGater, reverbGain } from './Mixer';
import { updateActiveTracks } from './GenerativeEngine';
import {
    playKick, playBassSynth, playZapFX,
    playClap, playHats, playGatedPad, playChordStab, playWaveTransitionEffect
} from './Synthesizers';


export function scheduleNote(beatNumber: number, time: number) {
    try {
        const { ctx, masterBus, reverbBus } = initStudio();
        const cycleLength = (currentWave < 3) ? 128 : 256;
        const stepInCycle = beatNumber % cycleLength;
        const step = beatNumber % 64; 
        const subStep = beatNumber % 4; // 16th note timing
        const isDownbeat = subStep === 0; // The Kick (1, 2, 3, 4)
        const isOffbeat = subStep === 2;  // The 'And' (&)

        // ─── HARMONIC QUANTIZATION (Professional Tempo Sync) ───
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const gameState = (window as any).__qwertyGameState;

        // EMERGENCY SYNC: If the audio engine and game state disagree, follow the game state
        if (gameState && typeof gameState === 'object' && gameState.wave !== currentWave) {
            setCurrentWave(gameState.wave);
            updateActiveTracks(currentWave);
        }

        // Apply Wave Transition exactly on Step 0 of the rhythmic cycle
        if (gameState && stepInCycle === 0 && beatNumber > 0) {
            if (!gameState.debugMode && currentWave < (gameState.wave || 1)) {
                // We shouldn't auto-increment here if the engine already did it
            } else if (!gameState.debugMode) {
                const nextW = currentWave + 1;
                setCurrentWave(nextW);
                gameState.wave = nextW; 
                updateActiveTracks(nextW);
                try { playWaveTransitionEffect(); } catch(e) {}
            }
        }

        // ─── THE BREATHER (Mute kick/bass in the LAST bar to signal phase end) ───
        const isMutedForTransition = stepInCycle >= (cycleLength - 8); 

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

export function nextNote() {
    const startBPM = 110;
    const streakAdrenaline = currentStreak * 0.05; // 3x slower speed growth per kill
    const waveFactor = Math.min(currentWave, 10); // Cap wave speed at Wave 10
    const waveAdrenaline = (waveFactor - 1) * 1.8; // Smooth progression to Wave 10
    setCurrentBPM(startBPM + streakAdrenaline + waveAdrenaline);

    // Music Evolution: Always check if tracks need updating based on wave
    if (stepCounter % 16 === 0) {
        updateActiveTracks(currentWave);
    }

    const bps = currentBPM / 60;
    const sixteenthsPerSec = bps * 4;
    setNextNoteTime(nextNoteTime + (1 / sixteenthsPerSec));
    
    // --- ARCADE PAUSE SYNC: Loop the current bar (16 steps) if paused ---
    if (isPausedInternally && (stepCounter + 1) % 16 === 0) {
        setStepCounter(stepCounter - 15); // Jumps back 15 steps to the start of the current bar
    } else {
        setStepCounter(stepCounter + 1);
    }
}

export function scheduler() {
    try {
        const { ctx } = initStudio();
        while (nextNoteTime < ctx.currentTime + 0.1) {
            scheduleNote(stepCounter, nextNoteTime);
            nextNote();
        }
        setSchedulerTimer(window.setTimeout(scheduler, 25));
    } catch {
        setIsMusicPlaying(false);
    }
}

