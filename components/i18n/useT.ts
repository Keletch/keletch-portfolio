import { useCallback } from 'react';
import { translations, type TranslationKey } from './translations';
import { useLanguageStore, type Language } from './useLanguageStore';

export type Translate = (key: TranslationKey) => string;

/** Non-hook lookup, for code that already knows the language. */
export function translate(language: Language, key: TranslationKey): string {
    return translations[language][key] ?? translations.en[key];
}

/** Returns a translate function bound to the current language; re-renders on change. */
export function useT(): Translate {
    const language = useLanguageStore((state) => state.language);
    return useCallback((key: TranslationKey) => translate(language, key), [language]);
}

export function useLanguage(): Language {
    return useLanguageStore((state) => state.language);
}

/**
 * Reads the current language at call time. Meant for canvas code that redraws
 * every frame (useFrame loops), where a hook value could be stale.
 */
export function tNow(key: TranslationKey): string {
    return translate(useLanguageStore.getState().language, key);
}
