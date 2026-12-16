'use client';

import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import { Loader } from '@/components/UI/Loader';
import { OrientationWarning } from '@/components/UI/OrientationWarning';
import { LanguageSync } from '@/components/i18n/LanguageSync';
import { LanguageReboot } from '@/components/i18n/LanguageReboot';
import styles from './page.module.css';

const TVScene = dynamic(() => import('@/components/Scene/TVScene'), {
    ssr: false,
    loading: () => null,
});

export default function Home() {
    // The room starts when the loader uncovers it; the loader unmounts a bit later
    const [isLoaded, setIsLoaded] = useState(false);
    const [isLoaderDone, setIsLoaderDone] = useState(false);
    const handleReveal = useCallback(() => setIsLoaded(true), []);
    const handleLoaderFinished = useCallback(() => setIsLoaderDone(true), []);

    return (
        <>
            <LanguageSync />
            <OrientationWarning />
            {!isLoaderDone && <Loader onReveal={handleReveal} onFinished={handleLoaderFinished} />}
            <div className={isLoaded && !isLoaderDone ? styles.tuneIn : undefined}>
                <TVScene isLoaded={isLoaded} />
            </div>
            <LanguageReboot />
        </>
    );
}
