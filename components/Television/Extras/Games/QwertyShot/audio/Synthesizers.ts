import { audioCtx } from './AudioContext';
import {
    debugGains, kickRecipe, getSoftClipCurve, 
    bassRecipe, activeFXPool, fxPoolIndex, setFxPoolIndex, 
    arpRecipe, shootRecipe, clapRecipe, hatRecipe, stabRecipe, 
    padRecipe, activePadOscs, activePadGain, padTriggeredInThisRun,
    setPadTriggeredInThisRun, setActivePadGain, currentScale, currentStreak,
    streakMilestones, currentBulletEvolution, setStreakMilestones, hitSynthConfig, setShootRecipe, slowAttackModulatorVolume, activeTracks
} from './AudioState';
import { masterBus, kickBus, ambientBus, reverbBus, rumbleBus,
    shimmerWet, bulletShimmerWet, delayWet, bulletDelayWet, instrumentBus,
    hyperChorusWet, bulletChorusWet, sidechainCompressor, pingPongDelay, hyperChorusDelay, shimmerReverbFilter, delayFeedback, initStudio, preMaster, fxSidechain, fxBus, globalWashOutFilter, globalAutoFilter } from './Mixer';
import { updateActiveTracks } from './GenerativeEngine';

export function getNoiseBuffer(ctx: AudioContext) {
    if ((globalThis as any).noiseBufferCache) return (globalThis as any).noiseBufferCache;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    (globalThis as any).noiseBufferCache = buf;
    return buf;
}

export function processStreakFX(streak: number): void {
    if (!streakMilestones) return;
    
    // ── Milestone Chimes ──
    streakMilestones.forEach((m: any) => {
        if (streak >= m.threshold && !m.active) {
            m.active = true;
            playStreakRiser(m.threshold);
        } else if (streak < m.threshold) {
             m.active = false; // Reset if streak lost
        }
    });

    // ── Sonic Evolution (Bullet Transformation) ──
    if (streak >= 100) {
        setShootRecipe({ name: 'god_gun', wave: 'square', startFreq: 2200, endFreq: 40, duration: 0.25, useFM: true, fmWave: 'sawtooth', fmRatio: 9.5, fmDepth: 8000, noiseLayer: true, volume: 0.12 });
    } else if (streak >= 50) {
        setShootRecipe({ name: 'industrial_heavy', wave: 'square', startFreq: 1200, endFreq: 60, duration: 0.18, useFM: true, fmWave: 'square', fmRatio: 4, fmDepth: 4000, noiseLayer: true, volume: 0.10 });
    } else if (streak >= 25) {
        setShootRecipe({ name: 'laser_overload', wave: 'square', startFreq: 1500, endFreq: 120, duration: 0.14, useFM: true, fmWave: 'sawtooth', fmRatio: 3, fmDepth: 2000, noiseLayer: true, volume: 0.08 });
    } else {
         // Return to standard if streak lost or low
         if (shootRecipe && (shootRecipe.name === 'god_gun' || shootRecipe.name === 'industrial_heavy' || shootRecipe.name === 'laser_overload')) {
              setShootRecipe({ name: 'standard_laser', wave: 'square', startFreq: 800, endFreq: 100, duration: 0.10, useFM: true, fmWave: 'sine', fmRatio: 2, fmDepth: 800, noiseLayer: true, volume: 0.07 });
         }
    }
}

export function playKick(ctx: AudioContext, masterBus: AudioNode, time: number, wave: number) {
    const r = kickRecipe;
    if (!r) return;

    const dGain = (debugGains.kick ?? 1.0);
    const muffled = wave === 1;
    const vol = (muffled ? 0.6 : 1.0) * dGain; // Standardized volume

    // ─── 1. DYNAMIC COMPRESSION (Sidechain Trigger) ───
    if (sidechainCompressor && dGain > 0.01) {
        const trigger = ctx.createOscillator();
        const tGain = ctx.createGain();
        trigger.frequency.setValueAtTime(10, time); 
        tGain.gain.setValueAtTime(0, time);
        tGain.gain.linearRampToValueAtTime(1.0, time + 0.005);
        tGain.gain.linearRampToValueAtTime(0, time + 0.06); 
        trigger.connect(tGain).connect(sidechainCompressor);
        trigger.start(time); trigger.stop(time + 0.1);
    }

    const osc = ctx.createOscillator();
    const mainGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(muffled ? Math.min(180, r.filterCutoff) : r.filterCutoff, time);

    // ─── 2. IMPROVED PITCH ENVELOPE (The Monolith Thump) ───
    osc.type = r.wave;
    const startFreq = r.startFreq;
    const clickFreq = r.clickFreq || startFreq * 4;
    
    osc.frequency.setValueAtTime(clickFreq, time);
    osc.frequency.exponentialRampToValueAtTime(startFreq, time + 0.015); // Fast drop to body 
    osc.frequency.exponentialRampToValueAtTime(r.endFreq, time + r.decay); // Body to sub 

    mainGain.gain.setValueAtTime(vol, time);
    mainGain.gain.exponentialRampToValueAtTime(0.001, time + r.decay);

    const kickOutput = kickBus || masterBus;

    // Connect chain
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
        rFilter.frequency.setValueAtTime(45, time); // Extremely deep rubble
        rFilter.Q.value = 8;
        
        rGain.gain.setValueAtTime(0, time);
        rGain.gain.linearRampToValueAtTime(r.rumble * 0.45 * dGain, time + 0.06); // Heavier rumble
        rGain.gain.exponentialRampToValueAtTime(0.001, time + r.decay * 1.8);
        
        rSrc.connect(rFilter).connect(rGain).connect(rumbleBus);
        rSrc.start(time); rSrc.stop(time + r.decay * 2);
    }

    // Industrial click transient layer
    if (r.clickLayer) {
        const click = ctx.createOscillator();
        const clickGain = ctx.createGain();
        click.type = 'square'; // Sharper industrial click
        click.frequency.setValueAtTime(2500, time);
        click.frequency.exponentialRampToValueAtTime(800, time + 0.008);
        clickGain.gain.setValueAtTime(0.18 * dGain, time); 
        clickGain.gain.linearRampToValueAtTime(0.001, time + 0.01);
        click.connect(clickGain).connect(kickOutput);
        click.start(time);
        click.stop(time + 0.015);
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
        nSrc.connect(nFilter).connect(nGain).connect(kickOutput); 
        nSrc.start(time);
        nSrc.stop(time + 0.08);
    }
}

export function playBassSynth(ctx: AudioContext, masterBus: AudioNode, time: number, freq: number) {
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

    // Dynamic Connection Chain
    let head: AudioNode = filter;
    if (r.distortion && r.distortion > 0) {
        const ws = ctx.createWaveShaper();
        ws.curve = getSoftClipCurve(r.distortion);
        filter.connect(ws);
        head = ws;
    }
    head.connect(gain).connect(instrumentBus || masterBus);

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

export function playZapFX(ctx: AudioContext, fxBus: AudioNode, reverbBus: AudioNode, time: number) {
    if (activeFXPool.length === 0) return;
    const r = activeFXPool[fxPoolIndex];
    setFxPoolIndex((fxPoolIndex + 1) % activeFXPool.length);

    const gain = ctx.createGain();
    const attack = r.attack || 0.05; 
    const decay = r.decay || 0.3;
    
    gain.gain.setValueAtTime(0.001, time);
    const vol = (r.volume || 0.05) * (debugGains.fxZaps ?? 1.0); 
    gain.gain.linearRampToValueAtTime(vol, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, time + attack + decay);

    const osc = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();

    osc.type = r.wave || 'sine';
    const baseFreq = 50 + Math.random() * 150;
    osc.frequency.setValueAtTime(baseFreq, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.2, time + attack + decay);

    mod.frequency.setValueAtTime(baseFreq * r.fmRatio, time);
    modGain.gain.setValueAtTime(r.fmDepth, time);
    mod.connect(modGain).connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(r.filterFreq || 2000, time);
    filter.frequency.exponentialRampToValueAtTime(40, time + attack + decay);
    filter.Q.value = 8;

    osc.connect(filter).connect(gain).connect(fxBus);
    gain.connect(reverbBus);
    
    if (r.name === 'acid_glitch') {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const lfoRate = 3.0 + Math.random() * 12.0; 
        const lfoDepth = 600 + Math.random() * 1200; 
        
        lfo.frequency.setValueAtTime(lfoRate, time);
        lfoGain.gain.setValueAtTime(lfoDepth, time);
        
        lfo.connect(lfoGain).connect(filter.frequency);
        lfo.start(time);
        lfo.stop(time + attack + decay + 0.1);
    }

    if (r.useNoise) {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = getNoiseBuffer(ctx);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0, time);
        nGain.gain.linearRampToValueAtTime(0.04, time + attack * 0.5);
        nGain.gain.exponentialRampToValueAtTime(0.001, time + attack + decay * 0.5);
        nSrc.connect(nGain).connect(fxBus);
        nSrc.start(time); nSrc.stop(time + attack + decay);
    }

    osc.start(time);
    osc.stop(time + attack + decay + 0.1);
    mod.start(time);
    mod.stop(time + attack + decay + 0.1);
}

export function playClap(ctx: AudioContext, masterBus: AudioNode, reverbBus: AudioNode, time: number) {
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

export function playHats(ctx: AudioContext, masterBus: AudioNode, time: number, isOffbeat: boolean, isShaker: boolean) {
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

export function playChordStab(ctx: AudioContext, masterBus: AudioNode, reverbBus: AudioNode, time: number, rootNote: number, gainMult: number = 1.0) {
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

export function playGatedPad(ctx: AudioContext, masterBus: AudioNode, reverbBus: AudioNode, time: number, beatDuration: number) {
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

export function playWaveTransitionEffect(): void {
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

export function playStreakRiser(multiplier: number) {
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

