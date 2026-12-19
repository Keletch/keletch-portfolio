'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState, type AnimationEvent } from 'react';
import { Loader } from '@/components/UI/Loader';
import { OrientationWarning } from '@/components/UI/OrientationWarning';
import { LanguageSync } from '@/components/i18n/LanguageSync';
import { LanguageReboot } from '@/components/i18n/LanguageReboot';
import styles from './page.module.css';

const TVScene = dynamic(() => import('@/components/Scene/TVScene'), {
    ssr: false,
    loading: () => null,
});

/**
 * Boot sequence:
 * - booting: the loader is on screen.
 * - tuningIn: the loader's dead air is over; the room rolls in (page.module.css).
 * - live: the roll-in has finished; the loader is gone and the scene starts.
 */
type BootPhase = 'booting' | 'tuningIn' | 'live';

/**
 * Safety net in case the roll-in never reports its end (reduced motion turns
 * the animation off, or the tab is in the background). Longer than the 420ms
 * roll-in so it never cuts a visible one short.
 */
const TUNE_IN_FALLBACK_MS = 1200;

export default function Home() {
    const [phase, setPhase] = useState<BootPhase>('booting');
    const handleReveal = useCallback(() => setPhase('tuningIn'), []);
    const goLive = useCallback(() => setPhase('live'), []);

    useEffect(() => {
        if (phase !== 'tuningIn') return;
        const fallback = setTimeout(goLive, TUNE_IN_FALLBACK_MS);
        return () => clearTimeout(fallback);
    }, [phase, goLive]);

    // The loader leaves only once the roll-in has actually played, so a slow
    // frame can never skip it.
    const handleTuneInEnd = (event: AnimationEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget) goLive();
    };

    return (
        <>
            <LanguageSync />
            <OrientationWarning />
            {phase !== 'live' && <Loader onReveal={handleReveal} />}
            <div className={phase === 'tuningIn' ? styles.tuneIn : undefined} onAnimationEnd={handleTuneInEnd}>
                {/* Heavy work (physics) starts after the transition, not during it */}
                <TVScene isLoaded={phase === 'live'} />
            </div>
            <LanguageReboot />
        </>
    );
}
