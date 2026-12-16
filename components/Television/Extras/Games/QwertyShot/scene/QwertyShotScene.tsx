import { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GAME_W, GAME_H } from '../types/QwertyShotTypes';
import { createInitialState, updateGame, handleKeyPress } from '../engine/QwertyShotEngine';
import { drawFrame } from '../renderer/QwertyShotRenderer';
import { 
    startMusic, stopMusic, updateMusic, getMusicPulse,
    startMenuMusic, stopMenuMusic, setMuffled, 
    playGameOver, playStreakLossEffect 
} from '../QwertyShotSound';

interface QwertyShotSceneProps {
    onExit: () => void;
}

export default function QwertyShotScene({ onExit }: QwertyShotSceneProps) {
    const { camera } = useThree();
    
    // ── Game State (Mutable ref for performance, State for React sync) ──
    const gameState = useRef(createInitialState());
    const [isPaused, setIsPaused] = useState(false);

    // ── Low-Level Performance Setup ──
    const canvas = useMemo(() => {
        const c = document.createElement('canvas');
        c.width = GAME_W;
        c.height = GAME_H;
        return c;
    }, []);

    const ctx = useMemo(() => canvas.getContext('2d', { alpha: false }), [canvas]);
    const textureRef = useRef(new THREE.CanvasTexture(canvas));
    const meshRef = useRef<THREE.Mesh>(null!);

    const prevPhaseRef = useRef(gameState.current.phase);
    const prevPausedRef = useRef(false);
    const prevStreakRef = useRef(0);
    const prevHighScoreRef = useRef(0);

    // ── Optimization: Pixel-perfect scaling ──
    textureRef.current.minFilter = THREE.NearestFilter;
    textureRef.current.magFilter = THREE.NearestFilter;
    textureRef.current.generateMipmaps = false;

    // ── Keyboard Input ──
    const onKeyDown = useCallback((e: KeyboardEvent) => {
        const state = gameState.current;

        // Prevent browser scroll for navigation keys in God Mode
        if (state.debugMode && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
            e.preventDefault();
        }

        // Toggle Escape / God Mode Exit
        if (e.key === 'Escape') {
            if (state.debugMode) {
                state.debugMode = false;
                state.isPaused = true;
                setIsPaused(true);
            } else if (state.phase === 'playing') {
                state.isPaused = !state.isPaused;
                setIsPaused(state.isPaused);
            }
            return;
        }

        // Pass everything else to engine
        handleKeyPress(state, e.key);
    }, []);

    useEffect(() => {
        // Load high score from localStorage
        const saved = localStorage.getItem('qwerty_highscore');
        if (saved) {
            const val = parseInt(saved, 10);
            if (!isNaN(val)) {
                gameState.current.highScore = val;
                prevHighScoreRef.current = val;
            }
        }

        window.addEventListener('keydown', onKeyDown);
        if (gameState.current.phase === 'title') {
            startMenuMusic();
        }
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onKeyDown]);

    // ── Main Render Loop ──
    useFrame((_, delta) => {
        const state = gameState.current;
        const time = performance.now() / 1000;

        if (!ctx || !textureRef.current) return;

        // 1. Sync Phase specific transitions
        if (state.phase !== prevPhaseRef.current) {
            if (state.phase === 'playing') {
                stopMenuMusic();
                startMusic(state.wave);
            }
            if (state.phase === 'title') {
                stopMusic();
                startMenuMusic();
            }
        }

        // 2. Sync Pause state visibility for React
        if (state.isPaused !== isPaused) {
            setIsPaused(state.isPaused);
        }

        // 3. Sync Audio Filter
        if (isPaused !== prevPausedRef.current) {
            setMuffled(isPaused);
            prevPausedRef.current = isPaused;
        }

        // 4. Handle Surgical Sound Reset
        if (state.needsSoundReset) {
            stopMusic();
            startMusic(state.wave);
            state.needsSoundReset = false;
        }

        updateMusic(state, state.streak);

        if (!isPaused) {
            updateGame(state, Math.min(delta, 0.05));
            if (prevStreakRef.current >= 25 && state.streak === 0) {
                playStreakLossEffect();
            }
            prevStreakRef.current = state.streak;
        }

        if (state.phase === 'exit') {
            onExit();
        }

        if (prevPhaseRef.current === 'playing' && state.phase === 'gameover') {
            playGameOver();
            stopMusic();
            startMenuMusic();
            
            // Persistent High Score Save
            if (state.score > state.highScore) {
                state.highScore = state.score;
            }
            if (state.highScore > prevHighScoreRef.current) {
                localStorage.setItem('qwerty_highscore', state.highScore.toString());
                prevHighScoreRef.current = state.highScore;
            }
        }
        prevPhaseRef.current = state.phase;

        // ── Draw everything ──
        const pulse = getMusicPulse();
        drawFrame(ctx, state, time, pulse);
        textureRef.current.needsUpdate = true;

        // ── Scale plane to fill viewport & Sync to Camera ──
        if (meshRef.current) {
            const perspCam = camera as THREE.PerspectiveCamera;
            const dist = 1;

            // 1. Match Camera position/rotation
            meshRef.current.position.copy(perspCam.position);
            meshRef.current.quaternion.copy(perspCam.quaternion);

            // 2. Push forward
            const forward = new THREE.Vector3(0, 0, -dist).applyQuaternion(perspCam.quaternion);
            meshRef.current.position.add(forward);

            // 3. Dynamic Scaling based on FOV/Aspect
            const vFov = THREE.MathUtils.degToRad(perspCam.fov);
            const planeH = 2 * Math.tan(vFov / 2) * dist;
            const planeW = planeH * perspCam.aspect;
            meshRef.current.scale.set(planeW, planeH, 1);
        }
    });

    useEffect(() => {
        return () => {
            stopMusic();
            stopMenuMusic();
            if (textureRef.current) {
                textureRef.current.dispose();
            }
        };
    }, []);

    return (
        <group onUpdate={(self) => self.layers.set(10)}>
            <mesh 
                ref={meshRef} 
                onUpdate={(self) => self.layers.set(10)} 
                renderOrder={0}
            >
                <planeGeometry args={[1, 1]} />
                <meshBasicMaterial
                    map={textureRef.current}
                    toneMapped={false}
                    depthTest={false}
                    depthWrite={false}
                    transparent={true}
                />
            </mesh>
        </group>
    );
}
