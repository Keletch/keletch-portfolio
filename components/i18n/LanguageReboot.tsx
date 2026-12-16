'use client';

import { useEffect } from 'react';
import { CrtFrame } from '@/components/UI/CrtFrame';
import loaderStyles from '@/components/UI/Loader.module.css';
import { REBOOT_FLAG_KEY } from '@/components/UI/Loader';
import { useLanguageStore } from './useLanguageStore';

/** Matches the loader's power-off collapse, plus a beat on the afterglow dot. */
const RELOAD_AFTER_MS = 900;

/**
 * Changing language powers the TV off and reloads the page, so the whole
 * site (3D canvases included) comes back up cleanly in the new language:
 * the tube powers back on and a channel change brings the room in.
 */
export function LanguageReboot() {
    const isRebooting = useLanguageStore((state) => state.isRebooting);

    useEffect(() => {
        if (!isRebooting) return;
        try {
            // Tells the next boot it can be short: everything is cached
            sessionStorage.setItem(REBOOT_FLAG_KEY, '1');
        } catch {
            // Storage blocked: the next boot just runs at its regular length
        }
        const timer = setTimeout(() => window.location.reload(), RELOAD_AFTER_MS);
        return () => clearTimeout(timer);
    }, [isRebooting]);

    if (!isRebooting) return null;

    return (
        <div className={`${loaderStyles.crt} ${loaderStyles.isOff}`} aria-hidden="true">
            <div className={loaderStyles.tube} />
            <CrtFrame />
            <div className={loaderStyles.afterglow} />
        </div>
    );
}
