import { getCtx } from './AudioContext';
import { getSoftClipCurve } from './AudioState';

export let masterBus: GainNode | null = null;
export let masterSaturation: WaveShaperNode | null = null;
export let masterEQ: BiquadFilterNode | null = null;
export let masterHighShelf: BiquadFilterNode | null = null;
export let compressor: DynamicsCompressorNode | null = null;
export let reverbBus: ConvolverNode | null = null;
export let reverbGain: GainNode | null = null;

export let hyperChorusDelay: DelayNode | null = null;
export let hyperChorusWet: GainNode | null = null;
export let bulletChorusWet: GainNode | null = null;

export let globalWashOutFilter: BiquadFilterNode | null = null;
export let globalTranceGater: GainNode | null = null;

export let shimmerReverbFilter: BiquadFilterNode | null = null;
export let shimmerWet: GainNode | null = null;
export let bulletShimmerWet: GainNode | null = null;

export let delayWet: GainNode | null = null;
export let bulletDelayWet: GainNode | null = null;
export let delayFeedback: GainNode | null = null;
export let pingPongDelay: DelayNode | null = null;

export let filterLFO: OscillatorNode | null = null;
export let filterLFOWetGain: GainNode | null = null; 
export let globalAutoFilter: BiquadFilterNode | null = null;
 
export let instrumentBus: GainNode | null = null;
export let kickBus: GainNode | null = null;
export let ambientBus: GainNode | null = null;
export let fxBus: GainNode | null = null;          
export let rumbleBus: GainNode | null = null;
export let preMaster: GainNode | null = null;
export let sidechainCompressor: DynamicsCompressorNode | null = null;
export let ambientSidechain: DynamicsCompressorNode | null = null;
export let fxSidechain: DynamicsCompressorNode | null = null; 

export let bathroomFilter: BiquadFilterNode | null = null;

export function initStudio(): { ctx: AudioContext, masterBus: GainNode, reverbBus: ConvolverNode } {
    const ctx = getCtx();

    if (!masterBus || !reverbBus) {
        preMaster = ctx.createGain();
        globalWashOutFilter = ctx.createBiquadFilter();
        globalWashOutFilter.type = 'lowpass';
        globalWashOutFilter.frequency.value = 20000; 

        globalTranceGater = ctx.createGain();
        globalTranceGater.gain.value = 1;

        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-18, ctx.currentTime);
        compressor.knee.setValueAtTime(20, ctx.currentTime);
        compressor.ratio.setValueAtTime(2.5, ctx.currentTime);
        compressor.attack.setValueAtTime(0.04, ctx.currentTime);
        compressor.release.setValueAtTime(0.15, ctx.currentTime);

        masterSaturation = ctx.createWaveShaper();
        masterSaturation.curve = getSoftClipCurve(10); 
        masterSaturation.oversample = '4x';

        bathroomFilter = ctx.createBiquadFilter();
        bathroomFilter.type = 'lowpass';
        bathroomFilter.frequency.value = 20000;
        bathroomFilter.Q.value = 1;

        instrumentBus = ctx.createGain();
        kickBus = ctx.createGain();
 
        sidechainCompressor = ctx.createDynamicsCompressor();
        sidechainCompressor.threshold.setValueAtTime(-20, ctx.currentTime); // Lower threshold for deeper ducking
        sidechainCompressor.knee.setValueAtTime(30, ctx.currentTime);
        sidechainCompressor.ratio.setValueAtTime(12, ctx.currentTime); // Stronger ratio for "pumping" effect
        sidechainCompressor.attack.setValueAtTime(0.003, ctx.currentTime); 
        sidechainCompressor.release.setValueAtTime(0.08, ctx.currentTime); // Faster release for rhythmic precision
 
        instrumentBus.connect(sidechainCompressor).connect(preMaster);
        kickBus.connect(preMaster);
 
        ambientBus = ctx.createGain();
        ambientSidechain = ctx.createDynamicsCompressor();
        ambientSidechain.threshold.setValueAtTime(-25, ctx.currentTime); 
        ambientSidechain.knee.setValueAtTime(40, ctx.currentTime);
        ambientSidechain.ratio.setValueAtTime(4, ctx.currentTime); 
        ambientSidechain.attack.setValueAtTime(0.015, ctx.currentTime); 
        ambientSidechain.release.setValueAtTime(0.25, ctx.currentTime); 
 
        ambientBus.connect(ambientSidechain).connect(preMaster);
 
        fxBus = ctx.createGain();
        fxSidechain = ctx.createDynamicsCompressor();
        fxSidechain.threshold.setValueAtTime(-28, ctx.currentTime);
        fxSidechain.knee.setValueAtTime(30, ctx.currentTime);
        fxSidechain.ratio.setValueAtTime(3, ctx.currentTime);
        fxSidechain.attack.setValueAtTime(0.01, ctx.currentTime);
        fxSidechain.release.setValueAtTime(0.2, ctx.currentTime);
        
        const fxDistanceEQ = ctx.createBiquadFilter();
        fxDistanceEQ.type = 'lowpass';
        fxDistanceEQ.frequency.setValueAtTime(6000, ctx.currentTime);
        fxDistanceEQ.Q.value = 0.5;

        fxBus.connect(fxSidechain).connect(fxDistanceEQ).connect(preMaster);

        rumbleBus = ctx.createGain();
        rumbleBus.gain.value = 0.5;
        const rumbleLPF = ctx.createBiquadFilter();
        rumbleLPF.type = 'lowpass';
        rumbleLPF.frequency.value = 60;
        rumbleBus.connect(rumbleLPF).connect(preMaster);
 
        const headRoomGain = ctx.createGain();
        headRoomGain.gain.value = 0.9; 
 
        globalAutoFilter = ctx.createBiquadFilter();
        globalAutoFilter.type = 'lowpass';
        globalAutoFilter.frequency.value = 20000;
        globalAutoFilter.Q.value = 4;

        preMaster.connect(headRoomGain)
            .connect(globalWashOutFilter)
            .connect(globalTranceGater)
            .connect(globalAutoFilter)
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
        reverbGain.gain.value = 0.15; 
        reverbBus.connect(reverbGain);
        reverbGain.connect(masterBus);
        
        pingPongDelay = ctx.createDelay(1.0);
        pingPongDelay.delayTime.value = 0.375;
        delayFeedback = ctx.createGain();
        delayFeedback.gain.value = 0.4;
        pingPongDelay.connect(delayFeedback);
        delayFeedback.connect(pingPongDelay);
        delayWet = ctx.createGain();
        delayWet.gain.value = 0.12; 
        bulletDelayWet = ctx.createGain();
        bulletDelayWet.gain.value = 0; 

        pingPongDelay.connect(delayWet).connect(masterBus);
        pingPongDelay.connect(bulletDelayWet).connect(masterBus);
        delayWet.connect(reverbBus);
        bulletDelayWet.connect(reverbBus);

        hyperChorusDelay = ctx.createDelay();
        hyperChorusDelay.delayTime.value = 0.02;
        hyperChorusWet = ctx.createGain();
        hyperChorusWet.gain.value = 0.05; 
        bulletChorusWet = ctx.createGain();
        bulletChorusWet.gain.value = 0; 

        hyperChorusDelay.connect(hyperChorusWet).connect(masterBus);
        hyperChorusDelay.connect(bulletChorusWet).connect(masterBus);

        shimmerReverbFilter = ctx.createBiquadFilter();
        shimmerReverbFilter.type = 'highpass';
        shimmerReverbFilter.frequency.value = 1200;
        shimmerWet = ctx.createGain();
        shimmerWet.gain.value = 0.15; 
        bulletShimmerWet = ctx.createGain();
        bulletShimmerWet.gain.value = 0; 

        shimmerReverbFilter.connect(shimmerWet).connect(reverbBus);
        shimmerReverbFilter.connect(bulletShimmerWet).connect(reverbBus);

        filterLFO = ctx.createOscillator();
        filterLFO.type = 'sine';
        filterLFO.frequency.value = 1.5;
        filterLFO.start();

        filterLFOWetGain = ctx.createGain();
        filterLFOWetGain.gain.value = 0;

        filterLFO.connect(filterLFOWetGain);
        filterLFOWetGain.connect(globalAutoFilter.frequency);
    }

    return { ctx, masterBus: masterBus as GainNode, reverbBus: reverbBus as ConvolverNode };
}
