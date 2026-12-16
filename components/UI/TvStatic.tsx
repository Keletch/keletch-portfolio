'use client';

import { useEffect, useRef } from 'react';

/** Low raster, scaled up by the browser: analog snow is soft, not pixel-sharp. */
const NOISE_WIDTH = 240;
const NOISE_HEIGHT = 135;
/** Odds per row of a bright horizontal tear, like the set hunting for sync. */
const STREAK_CHANCE = 0.025;

interface TvStaticProps {
    className?: string;
    /** Only animates while active, so it costs nothing the rest of the time. */
    isActive: boolean;
}

/** Analog TV snow drawn into a small canvas once per frame. */
export function TvStatic({ className, isActive }: TvStaticProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!isActive) return;
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        canvas.width = NOISE_WIDTH;
        canvas.height = NOISE_HEIGHT;
        const frame = ctx.createImageData(NOISE_WIDTH, NOISE_HEIGHT);
        const data = frame.data;
        let rafId = 0;

        const draw = () => {
            for (let y = 0; y < NOISE_HEIGHT; y++) {
                const rowBoost = Math.random() < STREAK_CHANCE ? 90 : 0;
                for (let x = 0; x < NOISE_WIDTH; x++) {
                    const i = (y * NOISE_WIDTH + x) * 4;
                    const v = Math.min(255, Math.random() * 235 + rowBoost);
                    data[i] = v;
                    data[i + 1] = v;
                    data[i + 2] = v;
                    data[i + 3] = 255;
                }
            }
            ctx.putImageData(frame, 0, 0);
            rafId = requestAnimationFrame(draw);
        };
        draw();
        return () => cancelAnimationFrame(rafId);
    }, [isActive]);

    return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
