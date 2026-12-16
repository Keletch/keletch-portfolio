import type * as THREE from 'three';
import { canvasToTexture, createFloorCanvas, mulberry32, type Rand } from './floorCanvas';
import {
    drawChecker, drawGlitchTiles, drawOctagonMosaic, drawRubberStuds, drawServerPanels, type FloorColors,
} from './tilePatterns';
import { drawArcadeCarpet, drawDecoMarble, drawHoloPlate, drawVelvetCarpet, drawWoodPlanks } from './surfacePatterns';

export type { FloorColors } from './tilePatterns';

export type FloorPattern =
    | 'checker'
    | 'woodPlanks'
    | 'arcadeCarpet'
    | 'rubberStuds'
    | 'glitchTiles'
    | 'decoMarble'
    | 'holoPlate'
    | 'serverPanels'
    | 'octagonMosaic'
    | 'velvetCarpet';

export interface FloorSpec extends FloorColors {
    pattern: FloorPattern;
}

export interface FloorMaterial {
    roughness: number;
    metalness: number;
    bumpScale: number;
    /** Self-light so the pattern still reads in the dim room (0 = lit by the lamps only). */
    glow: number;
    /** Times the 1024px canvas repeats across the 50-unit floor. */
    repeat: number;
}

interface PatternEntry {
    draw: (ctx: CanvasRenderingContext2D, rand: Rand, colors: FloorColors) => void;
    material: FloorMaterial;
}

/** How each surface reacts to the room's lights: carpet is dull, marble and steel shine. */
const PATTERNS: Record<FloorPattern, PatternEntry> = {
    checker: { draw: drawChecker, material: { roughness: 0.62, metalness: 0.05, bumpScale: 0.015, glow: 0, repeat: 8 } },
    woodPlanks: { draw: drawWoodPlanks, material: { roughness: 0.55, metalness: 0.05, bumpScale: 0.02, glow: 0.32, repeat: 6 } },
    arcadeCarpet: { draw: drawArcadeCarpet, material: { roughness: 0.95, metalness: 0, bumpScale: 0.03, glow: 0.4, repeat: 7 } },
    rubberStuds: { draw: drawRubberStuds, material: { roughness: 0.78, metalness: 0, bumpScale: 0.06, glow: 0.35, repeat: 6 } },
    glitchTiles: { draw: drawGlitchTiles, material: { roughness: 0.45, metalness: 0.1, bumpScale: 0.01, glow: 0.35, repeat: 5 } },
    decoMarble: { draw: drawDecoMarble, material: { roughness: 0.28, metalness: 0.25, bumpScale: 0.004, glow: 0.3, repeat: 6 } },
    holoPlate: { draw: drawHoloPlate, material: { roughness: 0.35, metalness: 0.65, bumpScale: 0.06, glow: 0.42, repeat: 8 } },
    serverPanels: { draw: drawServerPanels, material: { roughness: 0.55, metalness: 0.35, bumpScale: 0.03, glow: 0.6, repeat: 10 } },
    octagonMosaic: { draw: drawOctagonMosaic, material: { roughness: 0.42, metalness: 0.05, bumpScale: 0.015, glow: 0.22, repeat: 10 } },
    velvetCarpet: { draw: drawVelvetCarpet, material: { roughness: 1, metalness: 0, bumpScale: 0.025, glow: 0.38, repeat: 7 } },
};

/** Same seed for every visit, so a theme's floor never changes. */
const FLOOR_SEED = 1984;

export function getFloorMaterial(pattern: FloorPattern): FloorMaterial {
    return PATTERNS[pattern].material;
}

/** Draws the floor once into a canvas; null outside the browser. */
export function createFloorTexture(spec: FloorSpec): THREE.CanvasTexture | null {
    const surface = createFloorCanvas();
    if (!surface) return null;
    PATTERNS[spec.pattern].draw(surface.ctx, mulberry32(FLOOR_SEED), spec);
    return canvasToTexture(surface.canvas);
}
