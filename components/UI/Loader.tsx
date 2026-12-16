import { useProgress } from '@react-three/drei';
import { useEffect, useState } from 'react';
import { CrtFrame } from './CrtFrame';
import { TvStatic } from './TvStatic';
import { useT } from '@/components/i18n/useT';
import styles from './Loader.module.css';

interface LoaderProps {
    /** The room is uncovered (end of the dead air): start the scene. */
    onReveal: () => void;
    /** The channel change is over: unmount the loader. */
    onFinished: () => void;
}

const MIN_BOOT_MS = 2400;
/** After a language reboot the assets are cached: a short boot is enough. */
const REBOOT_MIN_BOOT_MS = 1100;
export const REBOOT_FLAG_KEY = 'keletch-reboot';
/**
 * Channel change, after the analog-TV transition model: the outgoing picture
 * loses sync, a stretch of dead air (snow over black), then the new channel
 * rolls in and locks. Keep these in sync with Loader.module.css.
 */
export const CHANNEL_REVEAL_MS = 480;
const CHANNEL_TOTAL_MS = 900;
/** Lets the last letter finish most of its strike before the channel flips. */
const LAST_STRIKE_SHARE = 0.6;
const PROGRESS_TICK_MS = 20;

const TITLE = 'KELETCH';
/** Progress (0-100) at which the first and the last letter ignite. */
const FIRST_IGNITION = 8;
const LAST_IGNITION = 100;
const MAX_LAG_MS = 160;
const MIN_STRIKE_MS = 460;
const MAX_STRIKE_MS = 800;

interface Lamp {
    /** Ignition rank: 0 lights first. */
    order: number;
    lagMs: number;
    strikeMs: number;
}

/** Placeholder until the client shuffles: nothing is lit yet at that point anyway. */
const INITIAL_LAMPS: Lamp[] = TITLE.split('').map((_, i) => ({ order: i, lagMs: 0, strikeMs: 600 }));

/**
 * Each letter is its own lamp: a new random ignition order, lag and flicker
 * length on every load, so the name never lights up the same way twice.
 */
function shuffleLamps(): Lamp[] {
    const order = TITLE.split('').map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }
    return order.map((rank) => ({
        order: rank,
        lagMs: Math.round(Math.random() * MAX_LAG_MS),
        strikeMs: Math.round(MIN_STRIKE_MS + Math.random() * (MAX_STRIKE_MS - MIN_STRIKE_MS)),
    }));
}

function ignitionPoint(order: number): number {
    return FIRST_IGNITION + (order / (TITLE.length - 1)) * (LAST_IGNITION - FIRST_IGNITION);
}

function isMobileDevice(): boolean {
    const userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent;
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent) || window.innerWidth <= 1024;
}

async function requestFullscreen(): Promise<void> {
    const elem = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
        msRequestFullscreen?: () => Promise<void>;
    };
    try {
        if (elem.requestFullscreen) await elem.requestFullscreen();
        else if (elem.webkitRequestFullscreen) await elem.webkitRequestFullscreen(); /* Safari */
        else if (elem.msRequestFullscreen) await elem.msRequestFullscreen(); /* IE11 */
    } catch (err) {
        // Fullscreen is a nice-to-have: the site still works without it.
        console.warn('Fullscreen request failed or was denied.', err);
    }
}

/**
 * Boot screen: a CRT tube powering on (dot, horizontal line, raster opening
 * with a brightness surge). The name doubles as the progress meter: each
 * letter strikes like a xenon lamp as loading passes its ignition point.
 * Once ready, an analog channel change hands over to the room, which is
 * already drawn underneath, so there is never a black gap.
 */
export function Loader({ onReveal, onFinished }: LoaderProps) {
    const t = useT();
    const { active, progress } = useProgress();
    const [displayedProgress, setDisplayedProgress] = useState(0);
    const [minTimeElapsed, setMinTimeElapsed] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [needsManualStart, setNeedsManualStart] = useState(false);
    const [isSwitching, setIsSwitching] = useState(false);
    const [lamps, setLamps] = useState<Lamp[]>(INITIAL_LAMPS);
    const [minBootMs, setMinBootMs] = useState(MIN_BOOT_MS);

    // Client-only setup, after mount so server and client first renders match:
    // random lamps, and a shorter boot when coming back from a language change
    useEffect(() => {
        setLamps(shuffleLamps());
        try {
            if (sessionStorage.getItem(REBOOT_FLAG_KEY)) {
                sessionStorage.removeItem(REBOOT_FLAG_KEY);
                setMinBootMs(REBOOT_MIN_BOOT_MS);
            }
        } catch {
            // Storage blocked (privacy mode): keep the regular boot length
        }
    }, []);

    useEffect(() => {
        const update = () => setIsMobile(isMobileDevice());
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);

    // Minimum boot duration so the power-on can play out
    useEffect(() => {
        const timer = setTimeout(() => setMinTimeElapsed(true), minBootMs);
        return () => clearTimeout(timer);
    }, [minBootMs]);

    // Progress calculation with smooth interpolation
    useEffect(() => {
        const interval = setInterval(() => {
            setDisplayedProgress((old) => {
                const realTarget = !active && progress === 0 ? 0 : progress;

                let effectiveTarget = realTarget;
                if (!minTimeElapsed) {
                    effectiveTarget = Math.min(realTarget, 99);
                    if (effectiveTarget < 40) effectiveTarget = 40;
                }

                if (old >= 100 && effectiveTarget >= 100) return 100;
                if (effectiveTarget - old <= 0) return old;

                const speed = minTimeElapsed ? 2.0 : 0.5;
                return Math.min(effectiveTarget, old + speed);
            });
        }, PROGRESS_TICK_MS);
        return () => clearInterval(interval);
    }, [progress, active, minTimeElapsed]);

    const isReady = displayedProgress >= 100 && minTimeElapsed;

    useEffect(() => {
        if (!isReady) return;
        if (isMobile) {
            setNeedsManualStart(true);
            return;
        }
        // Flip as soon as the last letter has mostly settled
        const lastLamp = lamps.reduce((a, b) => (b.order > a.order ? b : a));
        const settleMs = lastLamp.lagMs + lastLamp.strikeMs * LAST_STRIKE_SHARE;
        const timeout = setTimeout(() => setIsSwitching(true), settleMs);
        return () => clearTimeout(timeout);
    }, [isReady, isMobile, lamps]);

    // Channel change: uncover the room after the dead air, unmount at the end
    useEffect(() => {
        if (!isSwitching) return;
        const reveal = setTimeout(onReveal, CHANNEL_REVEAL_MS);
        const finish = setTimeout(onFinished, CHANNEL_TOTAL_MS);
        return () => {
            clearTimeout(reveal);
            clearTimeout(finish);
        };
    }, [isSwitching, onReveal, onFinished]);

    const handleManualStart = () => {
        // Not awaited: some browsers never settle the request, and the TV must still start
        void requestFullscreen();
        setIsSwitching(true);
    };

    const percent = Math.round(displayedProgress);

    return (
        <div className={`${styles.crt} ${isSwitching ? styles.isSwitching : ''}`} role="status" aria-live="polite">
            <div className={styles.tube}>
                <div className={styles.content}>
                    <h1
                        className={styles.title}
                        role="progressbar"
                        aria-label={TITLE}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percent}
                    >
                        {TITLE.split('').map((letter, i) => {
                            const lamp = lamps[i];
                            const isLit = displayedProgress >= ignitionPoint(lamp.order);
                            return (
                                <span
                                    key={i}
                                    aria-hidden="true"
                                    className={`${styles.letter} ${isLit ? styles.lit : ''}`}
                                    style={{
                                        animationDelay: `${lamp.lagMs}ms`,
                                        animationDuration: `${lamp.strikeMs}ms`,
                                    }}
                                >
                                    {letter}
                                </span>
                            );
                        })}
                    </h1>

                    {needsManualStart && (
                        <button type="button" className={styles.power} onClick={handleManualStart}>
                            {t('loader.play')}
                        </button>
                    )}
                    {needsManualStart && <p className={styles.hint}>{t('loader.landscape')}</p>}
                </div>
            </div>
            <TvStatic className={styles.static} isActive={isSwitching} />
            <div className={styles.humBar} aria-hidden="true" />
            <CrtFrame />

        </div>
    );
}
