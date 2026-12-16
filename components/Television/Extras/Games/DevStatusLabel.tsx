import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSettingsStore, SettingsState } from '@/components/store/useSettingsStore';
import { drawGhostlyText } from './GamesHelpers';
import { tNow } from '@/components/i18n/useT';

interface DevStatusLabelProps {
    isVisible: boolean;
    position: [number, number, number];
}

const CANVAS_WIDTH = 512;
const CANVAS_HEIGHT = 140;
// Small enough to read as a label on the cartridge, not a headline
const PLANE_WIDTH = 0.12;
const PLANE_HEIGHT = PLANE_WIDTH * (CANVAS_HEIGHT / CANVAS_WIDTH);
const FADE_SPEED = 0.1;
const MIN_VISIBLE_OPACITY = 0.01;

/**
 * Floating "in development" label drawn with the same ghostly CRT text
 * as the games menu. Used next to items that are shown but not playable yet.
 */
export function DevStatusLabel({
    isVisible,
    position,
}: DevStatusLabelProps) {
    const premiumGlowIntensity = useSettingsStore((state: SettingsState) => state.premiumGlowIntensity);
    const materialRef = useRef<THREE.MeshBasicMaterial>(null);
    const opacity = useRef(0);

    const { ctx, texture } = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = CANVAS_WIDTH;
        canvas.height = CANVAS_HEIGHT;
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return { ctx: canvas.getContext('2d'), texture: tex };
    }, []);

    useFrame((state) => {
        if (!ctx || !materialRef.current) return;

        opacity.current = THREE.MathUtils.lerp(opacity.current, isVisible ? 1 : 0, FADE_SPEED);
        materialRef.current.opacity = opacity.current;
        materialRef.current.visible = opacity.current > MIN_VISIBLE_OPACITY;
        if (!materialRef.current.visible) return;

        const time = state.clock.getElapsedTime();
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        drawGhostlyText(ctx, tNow('games.devTitle'), CANVAS_WIDTH / 2, 50, 'bold 56px "Courier New", Courier, monospace', time, premiumGlowIntensity);
        drawGhostlyText(ctx, tNow('games.devSubtitle'), CANVAS_WIDTH / 2, 108, 'bold 28px "Courier New", Courier, monospace', time, premiumGlowIntensity);
        texture.needsUpdate = true;
    });

    return (
        <mesh position={position} renderOrder={997}>
            <planeGeometry args={[PLANE_WIDTH, PLANE_HEIGHT]} />
            <meshBasicMaterial
                ref={materialRef}
                map={texture}
                transparent
                opacity={0}
                depthTest={false}
                depthWrite={false}
                toneMapped={false}
            />
        </mesh>
    );
}
