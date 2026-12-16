import { useT } from '@/components/i18n/useT';
import MyWorks from '@/components/Television/MyWorks/MyWorks';
import { InteractiveTVWrapper } from '@/components/Scene/InteractiveTVWrapper';

interface MyWorksSectionProps {
    viewState: string;
    onNavigate: (state: string) => void;
    themeOverride?: string;
}

const LCD_SCREENS = ['LCDScreen', 'screen', 'LCD_Screen'];

const tv3Position = { x: -1.9, y: 2.5, z: 0.40 }; // Toxic / MyWorks
const toxicCollider = { size: [1.05, 0.60, 0.24] as [number, number, number], offset: [0.00, 0.26, -0.04] as [number, number, number] };

export default function MyWorksSection({ viewState, onNavigate, themeOverride }: MyWorksSectionProps) {
    const t = useT();
    return (
        <InteractiveTVWrapper
            tvPosition={tv3Position}
            colliderSize={toxicCollider.size}
            colliderOffset={toxicCollider.offset}
            viewState={viewState}
            focusStateName="tv_lcd_focus"
            camPosOffset={[0, 0.45, 2.4]}
            resetDelay={1.65}
        >
            <MyWorks
                modelPath="/models/LCDTVFixed.glb"
                screenNames={LCD_SCREENS}
                theme={(themeOverride || 'toxic') as "toxic"}
                scale={1.1}
                invertY={true}
                focusedText={t('section.works')}
                isFocused={viewState === 'tv_lcd_focus'}

                // Top Left: Menu
                showMenuButton={true}
                menuButtonPosition={{ x: -200, y: -190 }}
                onMenuClick={() => onNavigate('shelf_focus')}

                // Top Right: Back
                showBackButton={true}
                backButtonPosition={{ x: 200, y: -190 }}
                onBackClick={() => onNavigate('default')}

                // Bottom Left: Previous
                showPrevButton={true}
                prevButtonPosition={{ x: -200, y: 190 }}

                // Bottom Right: Start (Next)
                showStartButton={true}
                startButtonPosition={{ x: 200, y: 190 }}
                disableStartPulse={true}

                // Bottom Center: Eye
                showEyeButton={true}
            />
        </InteractiveTVWrapper>
    );
}
