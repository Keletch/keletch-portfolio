// Helper functions for MyWorks screen rendering
import * as THREE from 'three';
import { MYWORKS_BUTTON_CONFIG } from './MyWorksTypes';

import {
    drawButtonShockwave,
    drawPlayStopButton,
    drawBackButton,
    drawMenuButton,
    drawPremiumGhostlyText,
    drawTelevisionHeader,
    drawTelevisionActionButton
} from '../Helpers';

export {
    drawButtonShockwave,
    drawPlayStopButton,
    drawBackButton,
    drawMenuButton,
    drawPremiumGhostlyText,
    drawTelevisionHeader,
    drawTelevisionActionButton
};

// Hover detection for MyWorks OSD
export function checkButtonHover(
    uv: THREE.Vector2,
    isFocused: boolean,
    invertY: boolean,
    galleryState: string,
    /** Info column rectangle (canvas px from centre); clicking it skips typing. */
    textBounds: { left: number; right: number; top: number; bottom: number },
    showStartButton: boolean,
    showBackButton: boolean,
    showMenuButton: boolean,
    showPrevButton: boolean,
    showEyeButton: boolean,
    startButtonPosition?: { x: number; y: number },
    backButtonPosition?: { x: number; y: number },
    menuButtonPosition?: { x: number; y: number },
    prevButtonPosition?: { x: number; y: number },
    eyeButtonPosition?: { x: number; y: number }
): 'play' | 'back' | 'menu' | 'prev' | 'eye' | 'text_box' | null {
    if (!isFocused) return null;

    const px = uv.x * 512;
    const py = (1 - uv.y) * 512;
    const dx = px - 256;
    let dy = py - 256;

    if (invertY) dy = -dy;

    if (showStartButton) {
        const btnX = startButtonPosition ? startButtonPosition.x : MYWORKS_BUTTON_CONFIG.PLAY.x;
        const btnY = startButtonPosition ? startButtonPosition.y : MYWORKS_BUTTON_CONFIG.PLAY.y;
        const distPlay = Math.sqrt((dx - btnX) * (dx - btnX) + (dy - btnY) * (dy - btnY));
        if (distPlay < MYWORKS_BUTTON_CONFIG.PLAY.radius) return 'play';
    }

    if (showBackButton) {
        const btnX = backButtonPosition ? backButtonPosition.x : MYWORKS_BUTTON_CONFIG.BACK.x;
        const btnY = backButtonPosition ? backButtonPosition.y : MYWORKS_BUTTON_CONFIG.BACK.y;
        const distBack = Math.sqrt((dx - btnX) * (dx - btnX) + (dy - btnY) * (dy - btnY));
        if (distBack < MYWORKS_BUTTON_CONFIG.BACK.radius) return 'back';
    }

    if (showMenuButton) {
        const btnX = menuButtonPosition ? menuButtonPosition.x : MYWORKS_BUTTON_CONFIG.MENU.x;
        const btnY = menuButtonPosition ? menuButtonPosition.y : MYWORKS_BUTTON_CONFIG.MENU.y;
        const distMenu = Math.sqrt((dx - btnX) * (dx - btnX) + (dy - btnY) * (dy - btnY));
        if (distMenu < MYWORKS_BUTTON_CONFIG.MENU.radius) return 'menu';
    }

    if (showPrevButton) {
        const btnX = prevButtonPosition ? prevButtonPosition.x : MYWORKS_BUTTON_CONFIG.PREV.x;
        const btnY = prevButtonPosition ? prevButtonPosition.y : MYWORKS_BUTTON_CONFIG.PREV.y;
        const distPrev = Math.sqrt((dx - btnX) * (dx - btnX) + (dy - btnY) * (dy - btnY));
        if (distPrev < MYWORKS_BUTTON_CONFIG.PREV.radius) return 'prev';
    }

    if (showEyeButton) {
        const btnX = eyeButtonPosition ? eyeButtonPosition.x : MYWORKS_BUTTON_CONFIG.EYE.x;
        const btnY = eyeButtonPosition ? eyeButtonPosition.y : MYWORKS_BUTTON_CONFIG.EYE.y;
        const distEye = Math.sqrt((dx - btnX) * (dx - btnX) + (dy - btnY) * (dy - btnY));
        if (distEye < MYWORKS_BUTTON_CONFIG.EYE.radius) return 'eye';
    }

    // Text box hit detection
    if (galleryState === 'gallery') {
        if (dx > textBounds.left && dx < textBounds.right && dy > textBounds.top && dy < textBounds.bottom) {
            return 'text_box';
        }
    }

    return null;
}

// External link button (Eye icon)
export function drawEyeButton(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    hoverProgress: number,
    time: number,
    baseColor: string = '#ffffff',
    radius: number = 40
) {
    ctx.save();
    ctx.translate(x, y);

    const baseDesignRadius = 40;
    const baseScale = radius / baseDesignRadius;
    ctx.scale(baseScale, baseScale);

    const jx = (Math.random() - 0.5) * 2 * hoverProgress;
    const jy = (Math.random() - 0.5) * 2 * hoverProgress;
    const scale = 1 + hoverProgress * 0.1;
    ctx.translate(jx, jy);
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.arc(0, 0, 35, 0, Math.PI * 2);
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = `rgba(0,0,0,${0.5 + hoverProgress * 0.3})`;
    ctx.fill();

    const iconScale = 0.7;
    ctx.scale(iconScale, iconScale);

    ctx.strokeStyle = baseColor;
    ctx.fillStyle = baseColor;
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(-35, 0);
    ctx.quadraticCurveTo(0, -25, 35, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-35, 0);
    ctx.quadraticCurveTo(0, 25, 35, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    const lashLength = 10;
    const lashStart = 28;

    ctx.beginPath();
    ctx.moveTo(0, -lashStart);
    ctx.lineTo(0, -lashStart - lashLength);
    ctx.stroke();

    const lashAngle = 0.5;
    const drawLash = (angle: number, heightOffset: number) => {
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, -lashStart + heightOffset);
        ctx.lineTo(0, -lashStart - lashLength + heightOffset);
        ctx.stroke();
        ctx.restore();
    };

    drawLash(-lashAngle, 2);
    drawLash(-lashAngle * 2, 8);
    drawLash(lashAngle, 2);
    drawLash(lashAngle * 2, 8);

    if (hoverProgress > 0) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = baseColor;
        ctx.fillStyle = `rgba(255, 255, 255, ${hoverProgress * 0.5})`;
        ctx.beginPath();
        ctx.moveTo(-35, 0);
        ctx.quadraticCurveTo(0, -25, 35, 0);
        ctx.quadraticCurveTo(0, 25, -35, 0);
        ctx.fill();
    }

    ctx.restore();
}

// Display standard title text
export function drawFocusedText(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    focusedText: string,
    invertY: boolean,
    textYOffset: number,
    premiumGlowIntensity: number = 1.0,
    time: number = Date.now() / 1000
) {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    if (invertY) {
        ctx.rotate(Math.PI);
        ctx.scale(-1, 1);
    }
    
    const textY = -h / 2 + textYOffset;
    
    drawPremiumGhostlyText(ctx, focusedText, 0, textY, '900 50px "Courier New", monospace', {
        intensity: premiumGlowIntensity,
        textAlign: 'center',
        textBaseline: 'top',
        time: time
    });

    ctx.restore();
}

