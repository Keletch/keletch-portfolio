// ─── QwertyShot Audio Types ───

export type KickRecipe = {
    name: string;
    wave: OscillatorType;
    startFreq: number;
    endFreq: number;
    decay: number;
    clickLayer: boolean;        
    distortion: boolean;        
    noiseLayer: boolean;        
    filterCutoff: number;       
    rumble: number;
    clickFreq: number;
};

export type BassRecipe = {
    name: string;
    wave: OscillatorType;
    wave2: OscillatorType | null;
    detuneCents: number;
    filterType: BiquadFilterType;
    filterQ: number;
    filterCutoffStart: number;
    filterCutoffEnd: number;
    filterDecay: number;
    decay: number;
    volume: number;
    useFM: boolean;                
    fmRatio: number;
    fmDepth: number;
    lfoFreq: number;
    lfoDepth: number;
    distortion?: number; // 0-100 range for WaveShaper saturation
};

export type ArpRecipe = {
    name: string;
    wave: OscillatorType;
    wave2: OscillatorType | null;
    detuneCents: number;
    filterCutoff: number;
    filterQ: number;
    filterDecay: number;
    useFM: boolean;
    fmRatio: number;
    fmDepth: number;
    volume: number;
};

export type ShootRecipe = {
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

export type ClapRecipe = {
    name: string;
    filterFreq: number;
    filterQ: number;
    multiTap: boolean;
    tonal: boolean;
    tonalFreq: number;
    decay: number;
};

export type HatRecipe = {
    name: string;
    hpFreq: number;
    bpFreq: number;
    bpQ: number;
    decay: number;
    tonal: boolean;
    tonalFreq: number;
};

export type StabRecipe = {
    name: string;
    wave: OscillatorType;
    wave2: OscillatorType | null;
    detuneCents: number;
    filterCutoff: number;
    filterQ: number;
};

export type FXRecipe = {
    name: string;
    wave: OscillatorType;
    fmRatio: number;
    fmDepth: number;
    attack: number;
    decay: number;
    useFilter: boolean;
    filterFreq: number;
    useNoise: boolean;
    useShimmer: boolean;
    volume: number;
};

export type PadRecipe = {
    name: string;
    wave: OscillatorType;
    wave2: OscillatorType | null;
    wave3: OscillatorType | null;
    detuneCents: number;
    filterStart: number;
    filterEnd: number;
    filterQ: number;
    attack: number;
    release: number;
    useVowels?: boolean; 
    vowelFreq?: number;  
    noiseMix: number;
    macroRandom: number;
    gateRhythm: 1 | 2 | 3 | 4;
};

export type PitchEnvelope = 'laserDown' | 'thump' | 'static' | 'whip';
export type BulletEvolution = 'echoSniper' | 'shatterShot' | 'phaserBeam' | 'abyssCannon';
