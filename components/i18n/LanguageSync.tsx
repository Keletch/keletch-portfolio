'use client';

import { useEffect } from 'react';
import { useLanguageStore } from './useLanguageStore';

/**
 * Picks the browser language on the first visit and keeps <html lang> in sync,
 * so screen readers and search engines get the right language.
 */
export function LanguageSync() {
    const language = useLanguageStore((state) => state.language);
    const detectFromBrowser = useLanguageStore((state) => state.detectFromBrowser);

    useEffect(() => {
        const runDetection = () => detectFromBrowser();
        if (useLanguageStore.persist.hasHydrated()) {
            runDetection();
            return;
        }
        return useLanguageStore.persist.onFinishHydration(runDetection);
    }, [detectFromBrowser]);

    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    return null;
}
