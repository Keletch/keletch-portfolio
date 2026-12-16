'use client';

import { useEffect, useRef } from 'react';
import { useSettingsStore } from '@/components/store/useSettingsStore';
import { paintCrtShape } from './crtScreenShape';
import styles from './CrtFrame.module.css';

const RESIZE_DEBOUNCE_MS = 120;

/**
 * Glass layers for full-screen HTML "screens": scanlines, a soft specular on
 * the bulged glass, and the bezel/vignette computed with the same formula as
 * the room's CRT shader, using the visitor's curve and vignette settings.
 */
export function CrtFrame() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const curveIntensity = useSettingsStore((state) => state.curveIntensity);
    const vignetteStrength = useSettingsStore((state) => state.vignetteStrength);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const paint = () => {
            if (!canvasRef.current) return;
            paintCrtShape(canvasRef.current, window.innerWidth / window.innerHeight, curveIntensity, vignetteStrength);
        };
        const onResize = () => {
            clearTimeout(timer);
            timer = setTimeout(paint, RESIZE_DEBOUNCE_MS);
        };
        paint();
        window.addEventListener('resize', onResize);
        return () => {
            clearTimeout(timer);
            window.removeEventListener('resize', onResize);
        };
    }, [curveIntensity, vignetteStrength]);

    return (
        <>
            <div className={styles.scanlines} aria-hidden="true" />
            <div className={styles.specular} aria-hidden="true" />
            <canvas ref={canvasRef} className={styles.shape} aria-hidden="true" />
        </>
    );
}
