import * as THREE from 'three';
import { drawBackButton, drawMenuButton, drawTelevisionHeader } from '../Helpers';
// Re-export standard helpers tailored for Contact TV if needed
export { drawBackButton, drawMenuButton, drawTelevisionHeader };

// Mobile screen has different aspect ratio
// We need to adjust raycasting logic slightly differently than standard 1:1 TVs
export const CONTACT_LINK_IDS = ['email', 'linkedin', 'github', 'cv'] as const;
export type ContactLinkId = (typeof CONTACT_LINK_IDS)[number];

/** Vertical layout of the link list (canvas px from the screen centre). Shared by drawing and hit-testing. */
export const CONTACT_LINK_LAYOUT = { startY: -90, spacing: 90, halfHeight: 42, halfWidth: 200 } as const;

export type HitResult = 'back' | 'menu' | `link_${ContactLinkId}` | null;

export function checkContactButtonHover(
    uv: THREE.Vector2,
    isFocused: boolean,
    invertY: boolean,
    showBackButton: boolean,
    showMenuButton: boolean,
    backButtonPosition: { x: number, y: number },
    menuButtonPosition: { x: number, y: number }
): HitResult {
    if (!isFocused) return null;

    const px = uv.x * 512;
    const py = (1 - uv.y) * 512;
    const dx = px - 256;
    let dy = py - 256;

    if (invertY) dy = -dy;

    if (showBackButton) {
        const distBack = Math.sqrt(Math.pow(dx - backButtonPosition.x, 2) + Math.pow(dy - backButtonPosition.y, 2));
        if (distBack < 30) return 'back';
    }

    if (showMenuButton) {
        const distMenu = Math.sqrt(Math.pow(dx - menuButtonPosition.x, 2) + Math.pow(dy - menuButtonPosition.y, 2));
        if (distMenu < 30) return 'menu';
    }

    const { startY, spacing, halfHeight, halfWidth } = CONTACT_LINK_LAYOUT;
    if (Math.abs(dx) < halfWidth) {
        for (let i = 0; i < CONTACT_LINK_IDS.length; i++) {
            if (Math.abs(dy - (startY + i * spacing)) < halfHeight) return `link_${CONTACT_LINK_IDS[i]}`;
        }
    }

    return null;
}
