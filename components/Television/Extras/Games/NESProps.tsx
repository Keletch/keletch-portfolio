import React from 'react';
import { ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { InteractiveTVWrapper } from '@/components/Scene/InteractiveTVWrapper';
import { useSettingsStore, SettingsState } from '@/components/store/useSettingsStore';
import { DevStatusLabel } from './DevStatusLabel';

// In front of the lower part of the cartridge, inside the cartridge close-up framing.
const DEV_LABEL_POSITION: [number, number, number] = [0, 0.05, 0.04];

export function NESProps({ viewState }: { viewState: string }) {
    const { scene: nesScene } = useGLTF('/models/nes.glb');
    const { scene: controllerScene } = useGLTF('/models/nes_controller.glb');
    const { scene: cartridgeScene } = useGLTF('/models/cartridge_QwertyShoot.glb');

    const clonedNes = React.useMemo(() => nesScene.clone(), [nesScene]);
    const clonedController = React.useMemo(() => controllerScene.clone(), [controllerScene]);
    const clonedCartridge = React.useMemo(() => cartridgeScene.clone(), [cartridgeScene]);
    const selectedGameIndex = useSettingsStore((state: SettingsState) => state.selectedGameIndex);

    return (
        <group>
            {/* NES Console */}
            <InteractiveTVWrapper
                tvPosition={{ x: 2.950, y: -1.829, z: 1.150 }}
                rotation={[0.000, -0.400, 0.000]}
                colliderSize={[0.277, 0.091, 0.203]}
                colliderOffset={[0, 0.091, -0.008]}
                viewState={viewState}
                focusStateName="nes_focus"
                mass={10}
                linearDamping={1.5}
                angularDamping={1.5}
                camPosOffset={[-0.2, 0.4, 0.9]} // Tight camera zoom in front
                camLookAtOffset={[0, 0.0, 0]}
                resetDelay={2.70}
                density={10}
            >
                <primitive 
                    object={clonedNes} 
                    scale={0.040} 
                    onPointerEnter={(e: ThreeEvent<PointerEvent>) => {
                        if (viewState === 'nes_focus') {
                            e.stopPropagation();
                            document.body.style.cursor = 'auto';
                        }
                    }} 
                />
            </InteractiveTVWrapper>

            {/* NES Controller */}
            <InteractiveTVWrapper
                tvPosition={{ x: 3.090, y: -1.606, z: 1.152 }}
                rotation={[0.000, -1.100, 0.000]}
                colliderSize={[0.125, 0.021, 0.055]}
                colliderOffset={[0, 0.021, -0.0052]}
                inertiaBoostSize={[0.15, 0.15, 0.15]}
                inertiaBoostOffset={[0, 0.021, -0.0052]}
                density={15}
                viewState={viewState}
                focusStateName="nes_controller_prop"
                mass={1}
                linearDamping={1.5}
                angularDamping={1.5}
                resetDelay={2.85}
            >
                <primitive object={clonedController} scale={0.020} />
            </InteractiveTVWrapper>

            {/* NES Cartridge */}
            <InteractiveTVWrapper
                tvPosition={{ x: 2.603, y: -1.608, z: 1.316 }}
                rotation={[0.000, 0.000, 0.000]}
                colliderSize={[0.106, 0.120, 0.011]}
                colliderOffset={[0.005, 0.123, 0]}
                inertiaBoostSize={[0.15, 0.15, 0.15]}
                inertiaBoostOffset={[0.005, 0.123, 0]}
                density={10}
                viewState={viewState}
                focusStateName="cartridge_QWERTYSHOOT"
                camPosOffset={[0.0, 0.12, 0.55]}
                camLookAtOffset={[0.0, 0.12, 0.0]}
                mass={1}
                linearDamping={1.5}
                angularDamping={1.5}
                resetDelay={3.00}
            >
                {/* Display only: the game is still in development, so the cartridge cannot be launched. */}
                <group>
                    <primitive object={clonedCartridge} scale={0.301} />
                    <DevStatusLabel
                        isVisible={viewState === 'nes_focus' && selectedGameIndex > 0}
                        position={DEV_LABEL_POSITION}
                    />
                </group>
            </InteractiveTVWrapper>
        </group>
    );
}

useGLTF.preload('/models/nes.glb');
useGLTF.preload('/models/nes_controller.glb');
useGLTF.preload('/models/cartridge_QwertyShoot.glb');
