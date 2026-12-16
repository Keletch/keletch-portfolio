import { ABOUT_STORY } from '@/components/i18n/translations';
import { useLanguage, useT } from '@/components/i18n/useT';
import AboutMe from '@/components/Television/AboutMe/AboutMe';
import { InteractiveTVWrapper } from '@/components/Scene/InteractiveTVWrapper';

interface AboutMeSectionProps {
    viewState: string;
    onNavigate: (state: string) => void;
    themeOverride?: { bgColor: string; baseColor: string; glowCenter: string; vignetteColor: string; irisColor: string; scleraColor: string; isHologram?: boolean; textColor?: string; highlightColor?: string; textShadow1?: string; textShadow2?: string; };
}

const RED_SCREENS = ['redTVScreen', 'screen'];

// One per paragraph of ABOUT_STORY: sites built, full stack layers,
// tools + AI agents, music/creative, business growth.
const ABOUT_FIGURES = ['site_deck', 'stack_layers', 'agent_network', 'spectrum', 'growth_chart'];

const tv2Position = { x: -2.8, y: 1.1, z: 0.45 }; // Red
const redTVCollider = { size: [1.08, 0.80, 0.85] as [number, number, number], offset: [0.03, 0.22, -0.38] as [number, number, number] };

export default function AboutMeSection({ viewState, onNavigate, themeOverride }: AboutMeSectionProps) {
    const t = useT();
    const language = useLanguage();
    return (
        <InteractiveTVWrapper
            tvPosition={tv2Position}
            colliderSize={redTVCollider.size}
            colliderOffset={redTVCollider.offset}
            viewState={viewState}
            focusStateName="tv_red_focus"
            camPosOffset={[0, 0.45, 2.3]}
            resetDelay={0.30}
        >
            <AboutMe
                modelPath="/models/redTV.glb"
                screenNames={RED_SCREENS}
                theme="void"
                invertY={true}
                focusedText={t('section.about')}
                isFocused={viewState === 'tv_red_focus'}
                showStartButton={true}
                startButtonPosition={{ x: 0, y: 190 }}
                onStartClick={() => { }}
                showBackButton={true}
                backButtonPosition={{ x: 200, y: -190 }}
                onBackClick={() => onNavigate('default')}
                showMenuButton={true}
                menuButtonPosition={{ x: -200, y: -190 }}
                onMenuClick={() => onNavigate('shelf_focus')}
                enableStoryMode={true}
                storyContent={ABOUT_STORY[language] as string[]}
                storyFigures={ABOUT_FIGURES}
                themeOverride={themeOverride}
            />
        </InteractiveTVWrapper>
    );
}
