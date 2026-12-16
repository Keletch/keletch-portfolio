import { useEffect, useMemo } from 'react';
import { RigidBody, CuboidCollider } from '@react-three/rapier';
import { createFloorTexture, getFloorMaterial, type FloorSpec } from './floors';

const FLOOR_SIZE = 50;

interface RoomFloorProps {
    /** Which surface to draw and its colours; each theme has its own. */
    spec: FloorSpec;
}

/**
 * The room's floor: a surface drawn in code for the current theme (no image
 * download), with its own roughness and relief, over a fixed physics slab.
 */
export function RoomFloor({ spec }: RoomFloorProps) {
    const { pattern, base, accent, line, glow } = spec;
    const texture = useMemo(
        () => createFloorTexture({ pattern, base, accent, line, glow }),
        [pattern, base, accent, line, glow]
    );
    const material = getFloorMaterial(pattern);

    useEffect(() => {
        if (!texture) return;
        texture.repeat.set(material.repeat, material.repeat);
        texture.anisotropy = 8;
        texture.needsUpdate = true;
        return () => texture.dispose();
    }, [texture, material.repeat]);

    return (
        <RigidBody type="fixed" colliders={false} position={[0, -2.1, 0]}>
            <CuboidCollider args={[25, 10, 25]} position={[0, -9.95, 0]} friction={0.8} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
                <meshStandardMaterial
                    map={texture ?? undefined}
                    bumpMap={texture ?? undefined}
                    bumpScale={material.bumpScale}
                    roughness={material.roughness}
                    metalness={material.metalness}
                    emissive="#ffffff"
                    emissiveMap={texture ?? undefined}
                    emissiveIntensity={material.glow}
                />
            </mesh>
        </RigidBody>
    );
}
