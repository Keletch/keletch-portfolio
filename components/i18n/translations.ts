import type { Language } from './useLanguageStore';

// English is the source language. Spanish must define every key (enforced by the type below).
const en = {
    // Loader (CRT power-on)
    'loader.play': 'POWER ON',
    'loader.landscape': 'BEST VIEWED IN LANDSCAPE',

    // Orientation warning
    'orientation.title': 'ROTATE YOUR DEVICE',
    'orientation.body': 'This 3D experience is made to be seen in landscape.',

    // Section titles (TV screens, shelf books, HUD menu)
    'section.about': 'About Me',
    'section.works': 'My Works',
    'section.vision': 'Vision',
    'section.lifestyle': 'Lifestyle',
    'section.extras': 'Extras',
    'section.music': 'Music',
    'section.contact': 'Contact',
    'section.settings': 'SETTINGS',

    // Extras / games
    'extras.games': 'Games',
    'games.select': 'SELECT GAME',
    'games.prev': '◀ PREV',
    'games.next': 'NEXT ▶',
    'games.devTitle': 'IN DEVELOPMENT',
    'games.devSubtitle': '// COMING SOON',

    // Contact
    'contact.headline': "LET'S CONNECT",
    'contact.copied': 'COPIED!',
    'contact.cvLabel': 'RESUME:',
    'contact.cvValue': 'VIEW PDF',
    'contact.cvFile': '/cv/Keletch_Resume_EN.pdf',

    // Settings TV
    'settings.visual': '--- VISUAL ---',
    'settings.audio': '--- AUDIO ---',
    'settings.environment': '--- ENVIRONMENT ---',
    'settings.physics': '--- PHYSICS ---',
    'settings.camera': '--- CAMERA ---',
    'settings.language': 'LANGUAGE',
    'settings.theme': 'THEME',
    'settings.curve': 'CURVATURE',
    'settings.vignette': 'VIGNETTE',
    'settings.scanline': 'SCANLINE OPACITY',
    'settings.scanlineCount': 'SCANLINE COUNT',
    'settings.noise': 'NOISE',
    'settings.blur': 'VHS BLUR',
    'settings.aberration': 'ABERRATION',
    'settings.premiumGlow': 'PREMIUM GLOW',
    'settings.barrel': 'BARREL SCANLINE',
    'settings.musicVolume': 'MUSIC VOLUME',
    'settings.bubblesVolume': 'BUBBLES VOLUME',
    'settings.ambient': 'AMBIENT LIGHT',
    'settings.gravity': 'GRAVITY',
    'settings.fov': 'CAMERA FOV',
    'settings.on': 'ON',
    'settings.off': 'OFF',

    // Misc
    'zoom.hint': 'Pinch to adjust the zoom',
    'radio.unknownTrack': 'Unknown Track',
    'hud.languageLabel': 'Language',
} as const;

export type TranslationKey = keyof typeof en;

const es: Record<TranslationKey, string> = {
    'loader.play': 'ENCENDER',
    'loader.landscape': 'MEJOR EN HORIZONTAL',

    'orientation.title': 'GIRA TU DISPOSITIVO',
    'orientation.body': 'Esta experiencia 3D está hecha para verse en horizontal.',

    'section.about': 'Sobre mí',
    'section.works': 'Mis trabajos',
    'section.vision': 'Visión',
    'section.lifestyle': 'Estilo de vida',
    'section.extras': 'Extras',
    'section.music': 'Música',
    'section.contact': 'Contacto',
    'section.settings': 'AJUSTES',

    'extras.games': 'Juegos',
    'games.select': 'ELIGE UN JUEGO',
    'games.prev': '◀ ANT.',
    'games.next': 'SIG. ▶',
    'games.devTitle': 'EN DESARROLLO',
    'games.devSubtitle': '// PRÓXIMAMENTE',

    'contact.headline': 'CONECTEMOS',
    'contact.copied': '¡COPIADO!',
    'contact.cvLabel': 'CV:',
    'contact.cvValue': 'VER PDF',
    'contact.cvFile': '/cv/Keletch_CV_ES.pdf',

    'settings.visual': '--- VISUAL ---',
    'settings.audio': '--- AUDIO ---',
    'settings.environment': '--- ENTORNO ---',
    'settings.physics': '--- FÍSICA ---',
    'settings.camera': '--- CÁMARA ---',
    'settings.language': 'IDIOMA',
    'settings.theme': 'TEMA',
    'settings.curve': 'CURVATURA',
    'settings.vignette': 'VIÑETA',
    'settings.scanline': 'OPACIDAD LÍNEAS',
    'settings.scanlineCount': 'NÚM. DE LÍNEAS',
    'settings.noise': 'RUIDO',
    'settings.blur': 'DESENFOQUE VHS',
    'settings.aberration': 'ABERRACIÓN',
    'settings.premiumGlow': 'BRILLO PREMIUM',
    'settings.barrel': 'LÍNEAS CURVAS',
    'settings.musicVolume': 'VOLUMEN MÚSICA',
    'settings.bubblesVolume': 'VOLUMEN BURBUJAS',
    'settings.ambient': 'LUZ AMBIENTE',
    'settings.gravity': 'GRAVEDAD',
    'settings.fov': 'FOV DE CÁMARA',
    'settings.on': 'SÍ',
    'settings.off': 'NO',

    'zoom.hint': 'Ajusta el zoom con los dedos',
    'radio.unknownTrack': 'Pista desconocida',
    'hud.languageLabel': 'Idioma',
};

export const translations: Record<Language, Record<TranslationKey, string>> = { en, es };

// Long-form content (paragraph stories, project cards, photo captions)

// One paragraph per About Me figure, in order:
// site_deck (journey, sites built), stack_layers (full stack), agent_network
// (tools + AI agents), spectrum (creative side), growth_chart (business).
export const ABOUT_STORY: Record<Language, readonly string[]> = {
    en: [
        "Hi, I'm Keletch, a web developer. I've been programming for seven years, and I started out building websites and online stores: around 120 projects that taught me to work in an orderly way, to listen to clients and to deliver on time.",
        "I like to understand each project as a whole, from the server and the database to the interface. I've worked with Linux servers, databases such as PostgreSQL and MySQL, and cloud deployments, making sure everything stays stable and secure.",
        "I try to choose tools based on what each project needs: Next.js, Astro, React, Node, Python or PHP, among others. I also bring AI agents into my workflow, always with judgment and reviewing every result.",
        "Beyond code, I'm driven by creative work too: I produce music, edit video and model in 3D. That sensitivity helps me make sure what I build not only works well, but also looks and feels right.",
        "I care about technology serving the business: search visibility, analytics, online payments and user support. I make an effort to explain technical topics clearly and to stay with each project from the idea to production, and beyond.",
    ],
    es: [
        "Hola, soy Keletch, desarrollador web. Llevo siete años programando y empecé construyendo sitios y tiendas en línea: alrededor de 120 proyectos que me enseñaron a trabajar con orden, a escuchar al cliente y a entregar a tiempo.",
        "Me gusta entender cada proyecto completo, desde el servidor y la base de datos hasta la interfaz. He trabajado con servidores Linux, bases de datos como PostgreSQL y MySQL, y despliegues en la nube, cuidando que todo sea estable y seguro.",
        "Procuro elegir las herramientas según lo que necesita cada proyecto: Next.js, Astro, React, Node, Python o PHP, entre otras. También incorporo agentes de IA a mi forma de trabajar, siempre con criterio y revisando cada resultado.",
        "Fuera del código también me mueve lo creativo: produzco música, edito video y modelo en 3D. Esa sensibilidad me ayuda a cuidar que lo que construyo, además de funcionar bien, se vea y se sienta bien.",
        "Me interesa que la tecnología le sirva al negocio: posicionamiento en buscadores, analítica, pagos en línea y atención a usuarios. Me esfuerzo por explicar lo técnico con claridad y por acompañar cada proyecto desde la idea hasta producción, y después.",
    ],
};

/** How I work: one idea per sphere extraction. */
export const VISION_STORY: Record<Language, readonly string[]> = {
    en: [
        "Before I give an opinion, I read everything: the code, the data and how it's used. I don't judge a system from the surface; I understand it first.",
        'I design before I write. I put the architecture on paper, split code by domain and follow SOLID and DRY so it grows in order.',
        "When something breaks, I don't cover it up. I trace the flow down to the root cause and fix it there, even if a patch would be faster.",
        "Nothing is ready until it's proven. I test locally, check the production build and watch it work with my own eyes.",
        "Security starts on day one. I'd rather find the hole myself than let someone else find it.",
        "AI multiplies what I know; it doesn't replace it. I give it clear rules, and everything it produces I review, test and answer for.",
        'I build what was asked, and I build it well. Quality over volume, with copy and processes anyone can understand.',
        'This is how I work: with patience, an obsession for detail, and the goal of leaving every system better than I found it.',
    ],
    es: [
        'Antes de opinar, leo todo: el código, los datos y cómo se usa. No juzgo un sistema por encima; primero lo entiendo completo.',
        'Diseño antes de escribir. Dejo la arquitectura por escrito, separo el código por dominio y sigo SOLID y DRY para que crezca en orden.',
        'Cuando algo falla, no lo tapo. Rastreo el flujo hasta la causa raíz y la corrijo ahí, aunque un parche fuera más rápido.',
        'Nada está listo hasta comprobarlo. Pruebo en local, reviso el build de producción y lo veo funcionar con mis propios ojos.',
        'La seguridad empieza el primer día. Prefiero encontrar el hueco yo antes de que lo encuentre alguien más.',
        'La IA multiplica lo que sé, no lo reemplaza. Le doy reglas claras, y todo lo que produce lo reviso, lo pruebo y respondo por ello.',
        'Hago lo que se pidió, y lo hago bien. Calidad antes que volumen, con textos y procesos que cualquiera pueda entender.',
        'Así trabajo: con paciencia, obsesión por el detalle y la meta de dejar cada sistema mejor de como lo encontré.',
    ],
};

/** Polaroid captions keyed by image file name. */
export const POLAROID_TITLES_ES: Record<string, string> = {
    'MeAtBar.avif': 'En el bar',
    'TheSea.avif': 'El mar',
    'FirstSolarEclipse.avif': 'Mi primer eclipse',
    'FirstTimeAtSea.avif': 'Primera vez en el mar',
    'KirbyRug.avif': 'Tapete de Kirby',
    'SomeBeers.avif': 'Unas cervezas',
    'LoveNature.avif': 'Amo la naturaleza',
    'MeAtMty.avif': 'En la ciudad',
    'Museum.avif': 'Museo',
    'RugHobby.avif': 'Hobby: tapetes',
    'SolarEclipse.avif': 'Eclipse solar',
};

/** Caption for a polaroid in the current language (English caption is the fallback). */
export function localizedPolaroidCaption(language: Language, imagePath: string, englishCaption: string): string {
    if (language === 'en') return englishCaption;
    const file = imagePath.split('/').pop() ?? '';
    return POLAROID_TITLES_ES[file] ?? englishCaption;
}
