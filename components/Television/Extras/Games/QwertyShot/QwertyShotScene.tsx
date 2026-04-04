// ─── QwertyShot Scene ───
// Full-screen R3F component that replaces the room scene.
// Renders the game on a CanvasTexture mapped to a viewport-filling plane.

import { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { useFrame, useThree, createPortal } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { GAME_W, GAME_H } from './QwertyShotTypes';
import { createInitialState, updateGame, handleKeyPress, startGame } from './QwertyShotEngine';
import { drawFrame } from './QwertyShotRenderer';
import { 
    playShoot, playHit, playMiss, playGameOver, playStart, 
    startMusic, stopMusic, updateMusic, startMenuMusic, stopMenuMusic, 
    getMusicPulse, playStreakLossEffect, setMuffled, restartRhythmicClock 
} from './QwertyShotSound';
import QwertyShotDebugOverlay from './QwertyShotDebugOverlay';

interface QwertyShotSceneProps {
    onExit: () => void;
}

export default function QwertyShotScene({ onExit }: QwertyShotSceneProps) {
    const { camera } = useThree();
    const meshRef = useRef<THREE.Mesh>(null);
    const textureRef = useRef<THREE.CanvasTexture | null>(null);
    const gameState = useRef(createInitialState());
    const [debugActive, setDebugActive] = useState(false);

    // ── Create offscreen canvas ──
    const { canvas, ctx } = useMemo(() => {
        const c = document.createElement('canvas');
        c.width = GAME_W;
        c.height = GAME_H;
        const cx = c.getContext('2d');
        if (cx) cx.imageSmoothingEnabled = false;
        return { canvas: c, ctx: cx };
    }, []);

    // ── Create texture ──
    useMemo(() => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.minFilter = THREE.NearestFilter;
        tex.magFilter = THREE.NearestFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        textureRef.current = tex;
    }, [canvas]);

    // ── Global State Exposure (For Sound Engine Sync) ──
    useEffect(() => {
        (window as any).__qwertyGameState = gameState.current;
        return () => { (window as any).__qwertyGameState = null; };
    }, []);

    // ── Focus handling ──
    useEffect(() => {
        const onBlur = () => {
            if (gameState.current.phase === 'playing') {
                gameState.current.isPaused = true;
                gameState.current.debugMode = false; // [NEW] Deactivate God Mode on window blur
            }
        };
        window.addEventListener('blur', onBlur);
        return () => window.removeEventListener('blur', onBlur);
    }, []);

    // ── Keyboard handler ──
    const handleKey = useCallback((e: KeyboardEvent) => {
        const state = gameState.current;
        const key = e.key;

        if (key === 'Escape') {
            if (state.phase === 'playing' && !state.isPaused) {
                state.isPaused = true;
                state.debugMode = false; // [NEW] Deactivate God Mode on pause
            } else if (state.phase === 'title' || state.phase === 'gameover') {
                onExit();
            }
            return;
        }

        // ── Enter handling ──
        if (key === 'Enter') {
            if (state.phase === 'gameover') {
                playStart();
                startGame(state);
                stopMenuMusic();
                startMusic(state.wave);
                return;
            }
        }

        // ── Title → Start ──
        if (state.phase === 'title') {
            playStart();
            startGame(state);
            stopMenuMusic();
            startMusic(state.wave);
            return;
        }

        // ── Gameplay input ──
        const result = handleKeyPress(state, key);

        // ── SECRET CODE INTERCEPTION (Instant Activation) ──
        if (key === 'Enter' && state.isPaused) {
            // Note: handleKeyPress already handles the command logic in the engine,
            // but we explicitly sync the React State here for instant UI pop-up.
            if (!debugActive && state.debugMode) {
                setDebugActive(true);
            }
        }

        if (result.hit) {
            playShoot();
            playHit();
        } else if (state.phase === 'playing' && !state.isPaused && key.length === 1 && /[a-zA-Z]/.test(key)) {
            playMiss();
        }
    }, [onExit]);

    // ── Mount/unmount keyboard listener ──
    useEffect(() => {
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [handleKey]);

    // ── Ambient Music Trigger ──
    useEffect(() => {
        if (gameState.current.phase === 'title') {
            startMenuMusic();
        }
    }, []);

    // Track game-over and streak transitions
    const prevPhaseRef = useRef(gameState.current.phase);
    const prevStreakRef = useRef(0);
    const prevPausedRef = useRef(false);

    // ── Game loop ──
    useFrame((threeState, delta) => {
        if (!ctx || !textureRef.current) return;

        const state = gameState.current;
        const time = threeState.clock.elapsedTime;

        // Update game logic - cap delta to prevent teleporting enemies on hitch/startup
        const isPaused = state.isPaused;
        
        // ── SOUND ENGINE SYNC ──
        
        // 1. Handle Reset Signal (RESET command)
        if (state.needsSoundReset) {
            state.needsSoundReset = false;
            restartRhythmicClock();
        }

        // 2. Handle Phase Transitions (HOME/START)
        if (state.phase !== prevPhaseRef.current) {
            if (state.phase === 'title') {
                stopMusic();
                startMenuMusic();
            } else if (state.phase === 'playing' && prevPhaseRef.current === 'title') {
                stopMenuMusic();
                startMusic();
            }
            prevPhaseRef.current = state.phase;
        }

        // 3. Sync Audio Filter
        if (isPaused !== prevPausedRef.current) {
            setMuffled(isPaused);
            prevPausedRef.current = isPaused;
        }

        // Sync Debug State (Triggered by 'GOD' command)
        if (state.debugMode !== debugActive) {
            setDebugActive(state.debugMode);
        }

        updateMusic(state, state.streak);

        if (!isPaused) {
            updateGame(state, Math.min(delta, 0.05));
            
            // Detect streak loss (High streak to zero)
            if (prevStreakRef.current >= 25 && state.streak === 0) {
                playStreakLossEffect();
            }
            prevStreakRef.current = state.streak;
        }

        // Handle Exit Signal
        if (state.phase === 'exit') {
            onExit();
        }

        // Detect game-over transition from engine update (enemy reached center)
        if (prevPhaseRef.current === 'playing' && state.phase === 'gameover') {
            playGameOver();
            stopMusic();
            startMenuMusic();
        }
        prevPhaseRef.current = state.phase;

        // ── Draw everything ──
        const pulse = getMusicPulse();
        drawFrame(ctx, state, time, pulse);
        textureRef.current.needsUpdate = true;

        // ── Scale plane to fill viewport ──
        if (meshRef.current) {
            const perspCam = camera as THREE.PerspectiveCamera;
            const dist = 1; // distance from camera
            const vFov = THREE.MathUtils.degToRad(perspCam.fov);
            const planeH = 2 * Math.tan(vFov / 2) * dist;
            const planeW = planeH * perspCam.aspect;

            meshRef.current.scale.set(planeW, planeH, 1);
            meshRef.current.position.set(0, 0, -dist);
        }
    });

    // ── Cleanup ──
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
        <group>
            <ambientLight intensity={0.5} />
            {createPortal(
                <mesh ref={meshRef} renderOrder={0}>
                    <planeGeometry args={[1, 1]} />
                    <meshBasicMaterial
                        map={textureRef.current}
                        toneMapped={false}
                        depthTest={false}
                        depthWrite={false}
                    />
                </mesh>,
                camera
            )}
            {debugActive && (
                <Html>
                    <QwertyShotDebugOverlay 
                        state={gameState.current} 
                        onToggleDebug={() => {
                            gameState.current.debugMode = !gameState.current.debugMode;
                            setDebugActive(gameState.current.debugMode);
                        }}
                    />
                </Html>
            )}
        </group>
    );
}
