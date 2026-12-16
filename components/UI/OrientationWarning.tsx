'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/components/i18n/useT';
import { CrtFrame } from './CrtFrame';
import styles from './OrientationWarning.module.css';

/** Shown on portrait screens: the room is built for landscape. */
export function OrientationWarning() {
    const t = useT();
    const [isPortrait, setIsPortrait] = useState(false);

    useEffect(() => {
        const checkOrientation = () => setIsPortrait(window.innerHeight > window.innerWidth);
        checkOrientation();
        window.addEventListener('resize', checkOrientation);
        return () => window.removeEventListener('resize', checkOrientation);
    }, []);

    if (!isPortrait) return null;

    return (
        <div className={styles.screen} role="alert">
            <div className={styles.content}>
                <div className={styles.phone} aria-hidden="true" />
                <h2 className={styles.title}>{t('orientation.title')}</h2>
                <p className={styles.body}>{t('orientation.body')}</p>
            </div>
            <CrtFrame />
        </div>
    );
}
