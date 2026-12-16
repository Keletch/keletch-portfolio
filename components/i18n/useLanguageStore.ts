import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type Language = 'en' | 'es';

export const LANGUAGES: readonly Language[] = ['en', 'es'];

interface LanguageState {
    language: Language;
    /** True once the visitor picked a language; until then the browser language is used. */
    hasChosen: boolean;
    /** True while the CRT power-off plays before the page reloads in the new language. */
    isRebooting: boolean;
    setLanguage: (language: Language) => void;
    /** Switches language and asks the page to power off and reload (see LanguageReboot). */
    toggleLanguage: () => void;
    detectFromBrowser: () => void;
}

export function isLanguage(value: unknown): value is Language {
    return value === 'en' || value === 'es';
}

export const useLanguageStore = create<LanguageState>()(
    persist(
        (set, get) => ({
            language: 'en',
            hasChosen: false,
            isRebooting: false,
            setLanguage: (language) => set({ language, hasChosen: true }),
            toggleLanguage: () => {
                if (get().isRebooting) return;
                set({ language: get().language === 'en' ? 'es' : 'en', hasChosen: true, isRebooting: true });
            },
            detectFromBrowser: () => {
                if (get().hasChosen || typeof navigator === 'undefined') return;
                const preferred = navigator.languages?.[0] ?? navigator.language ?? 'en';
                set({ language: preferred.toLowerCase().startsWith('es') ? 'es' : 'en' });
            },
        }),
        {
            name: 'keletch-language',
            version: 1,
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({ language: state.language, hasChosen: state.hasChosen }),
            // Never trust what comes back from localStorage blindly.
            merge: (persisted, current) => {
                const stored = persisted as Partial<LanguageState> | undefined;
                return {
                    ...current,
                    language: isLanguage(stored?.language) ? stored.language : current.language,
                    hasChosen: stored?.hasChosen === true,
                };
            },
        }
    )
);
