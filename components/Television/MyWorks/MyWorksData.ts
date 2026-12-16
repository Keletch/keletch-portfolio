// Project data and configuration for the interactive gallery
import type { Language } from '@/components/i18n/useLanguageStore';

/** Who the work was built for; shown as a tag before the stack. */
export type ProjectKind = 'company' | 'client' | 'personal';

export interface Project {
    kind: ProjectKind;
    title: Record<Language, string>;
    stack: string;
    desc: Record<Language, string>;
    videoSrc: string;
    /** Public URL; internal tools have none, so the eye button opens nothing. */
    link?: string;
}

export const PROJECT_KIND_LABEL: Record<ProjectKind, Record<Language, string>> = {
    company: { en: 'COMPANY', es: 'EMPRESA' },
    client: { en: 'CLIENT', es: 'CLIENTE' },
    personal: { en: 'PERSONAL', es: 'PERSONAL' },
};

/** Looping clip shown for internal tools that have no public page to record. */
const PRIVATE_SIGNAL_VIDEO = '/works/private.webm';

export const PROJECTS: readonly Project[] = [
    {
        kind: 'company',
        title: { en: 'Events Platform', es: 'Plataforma de eventos' },
        stack: 'Next.js 15 / Clerk / Supabase / Redis',
        desc: {
            en: 'Sign-ups for workshops and tours synced with the CRM, plus an admin panel with audit log, PWA and 5 themes.',
            es: 'Registro a talleres y giras sincronizado con el CRM, panel de administración con auditoría, PWA y 5 temas.',
        },
        videoSrc: '/works/eventos.webm',
        link: 'https://calendario.chu.mx/',
    },
    {
        kind: 'company',
        title: { en: 'Infinite 3D Gallery', es: 'Galería 3D infinita' },
        stack: 'Next.js 16 / R3F / Supabase / Redis',
        desc: {
            en: 'Community photo gallery in 3D with Google sign-in, moderation and rate limiting.',
            es: 'Galería de fotos de la comunidad en 3D, con inicio con Google, moderación y límite de peticiones.',
        },
        videoSrc: '/works/galeria.webm',
        link: 'https://galeria.chu.mx/',
    },
    {
        kind: 'personal',
        title: { en: 'BetterMods', es: 'BetterMods' },
        stack: 'Next.js / Supabase / Ably / Stripe',
        desc: {
            en: 'Live widgets for Twitch and Kick (polls, roulette, bingo, bets) run by chat and mods, with subscriptions.',
            es: 'Widgets en vivo para Twitch y Kick (encuestas, ruleta, bingo, apuestas) que controlan el chat y los mods.',
        },
        videoSrc: '/works/bettermods.webm',
        link: 'https://bettermods.live/',
    },
    {
        kind: 'client',
        title: { en: 'Penca Brava', es: 'Penca Brava' },
        stack: 'Astro / Three.js / GSAP / Lenis',
        desc: {
            en: 'A 7-scene story for a canned mezcal, led by a 3D can that turns as you scroll.',
            es: 'Historia en 7 escenas para un mezcal en lata, guiada por una lata 3D que gira al hacer scroll.',
        },
        videoSrc: '/works/pencabrava.webm',
        link: 'https://pencabrava.pages.dev/',
    },
    {
        kind: 'company',
        title: { en: 'Salto Cuántico + Jobs', es: 'Salto Cuántico + Vacantes' },
        stack: 'Cloudflare Workers / D1 / KV',
        desc: {
            en: 'Company site with a job board: passwordless sign-in, secure sessions and roles.',
            es: 'Sitio de la empresa con bolsa de trabajo: acceso sin contraseña, sesiones seguras y roles.',
        },
        videoSrc: '/works/vacantes.webm',
        link: 'https://saltocuanti.co/',
    },
    {
        kind: 'company',
        title: { en: 'Book Club', es: 'Club de lectura' },
        stack: 'Astro 5 / React 19 / Tailwind 4',
        desc: {
            en: 'Reading community for investors: book of the month, session sign-ups and FAQ.',
            es: 'Comunidad lectora para inversionistas: libro del mes, registro a sesiones y preguntas frecuentes.',
        },
        videoSrc: '/works/club.webm',
        link: 'https://clubdelecturacdi.com/',
    },
    {
        kind: 'company',
        title: { en: 'Two Blogs', es: 'Dos blogs' },
        stack: 'Astro 5 / WordPress / Cloudflare',
        desc: {
            en: 'Two blogs fed by WordPress that load like static sites, with dynamic SEO and metrics.',
            es: 'Dos blogs con contenido de WordPress que cargan como sitios estáticos, con SEO dinámico y métricas.',
        },
        videoSrc: '/works/blogs.webm',
        link: 'https://blog.elclubdeinversionistas.com/',
    },
    {
        kind: 'company',
        title: { en: 'Campaign Board', es: 'Tablero de campañas' },
        stack: 'Astro SSR / Workers / D1',
        desc: {
            en: 'Internal marketing tool: two-level approvals and GA4 results. Private, no public link.',
            es: 'Herramienta interna de marketing: aprobaciones en dos niveles y resultados de GA4. Privada, sin enlace.',
        },
        videoSrc: PRIVATE_SIGNAL_VIDEO,
    },
    {
        kind: 'company',
        title: { en: 'Support Bot (RAG)', es: 'Bot de soporte (RAG)' },
        stack: 'Ollama / Embeddings / Cron',
        desc: {
            en: 'Virtual assistant that answers support questions from 18k+ document fragments, running on a local model.',
            es: 'Asistente virtual que responde dudas de soporte a partir de más de 18 mil fragmentos de documentos, con un modelo local.',
        },
        videoSrc: '/works/bot.webm',
        link: 'https://elclubdeinversionistas.com/contenido_campus/bot-app/',
    },
];

export const DEFAULT_SCREEN_NAMES = ['screen', 'pantalla', 'display', 'screen_lcd'];

export const ZOOM_DURATION = 1000;
export const STATIC_DURATION = 500;
