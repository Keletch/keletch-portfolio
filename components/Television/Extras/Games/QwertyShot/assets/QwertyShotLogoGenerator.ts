// ─── QwertyShot Procedural Voxel Logo ───
// High-Fidelity Generator matching the requested pixel art style perfectly
// 1 = Solid body (colors applied dynamically)

const FONT_DICT: Record<string, string[]> = {
    'q': [
        "           ",
        "           ",
        "           ",
        "           ",
        "   xxxxx   ",
        "  xx   xx  ",
        " xx     xx ",
        " xx     xx ",
        " xx     xx ",
        " xx     xx ",
        "  xx   xx  ",
        "   xxxxx   ",
        "        xx ",
        "        xx ",
        "        xx ",
        "      xxxx ",
    ],
    'w': [
        "               ",
        "               ",
        "               ",
        "               ",
        " xx   xx   xx  ",
        " xx   xx   xx  ",
        " xx   xx   xx  ",
        "  xx  xx  xx   ",
        "  xx  xx  xx   ",
        "  xx xxxx xx   ",
        "   xxx  xxx    ",
        "   xxx  xxx    ",
        "    x    x     ",
        "               ",
        "               ",
        "               ",
    ],
    'e': [
        "           ",
        "           ",
        "           ",
        "           ",
        "   xxxxx   ",
        "  xx   xx  ",
        " xxxxxxxxx ",
        " xx        ",
        " xx        ",
        "  xx   xx  ",
        "   xxxxx   ",
        "           ",
        "           ",
        "           ",
        "           ",
        "           ",
    ],
    'r': [
        "         ",
        "         ",
        "         ",
        "         ",
        " xx xxxx ",
        " xxx   xx",
        " xx      ",
        " xx      ",
        " xx      ",
        " xx      ",
        " xx      ",
        " xx      ",
        "         ",
        "         ",
        "         ",
        "         ",
    ],
    't': [
        "         ",
        "   xx    ",
        "   xx    ",
        "   xx    ",
        " xxxxxxx ",
        "   xx    ",
        "   xx    ",
        "   xx    ",
        "   xx    ",
        "   xx  x ",
        "    xxxx ",
        "         ",
        "         ",
        "         ",
        "         ",
        "         ",
    ],
    'y': [
        "           ",
        "           ",
        "           ",
        "           ",
        " xx     xx ",
        " xx     xx ",
        "  xx   xx  ",
        "  xx   xx  ",
        "   xx xx   ",
        "   xxxxx   ",
        "    xxx    ",
        "    xxx    ",
        "    xx     ",
        "  xxx      ",
        "  xx       ",
        "           ",
    ],
    's': [
        "           ",
        "           ",
        "           ",
        "           ",
        "   xxxxx   ",
        "  xx   xx  ",
        "  xx       ",
        "   xxxx    ",
        "      xx   ",
        "  xx   xx  ",
        "   xxxxx   ",
        "           ",
        "           ",
        "           ",
        "           ",
        "           ",
    ],
    'h': [
        "         ",
        " xx      ",
        " xx      ",
        " xx      ",
        " xxxxxx  ",
        " xx   xx ",
        " xx   xx ",
        " xx   xx ",
        " xx   xx ",
        " xx   xx ",
        " xx   xx ",
        "         ",
        "         ",
        "         ",
        "         ",
        "         ",
    ],
    'o': [
        "           ",
        "           ",
        "           ",
        "           ",
        "   xxxxx   ",
        "  xx   xx  ",
        " xx     xx ",
        " xx     xx ",
        " xx     xx ",
        " xx     xx ",
        "  xx   xx  ",
        "   xxxxx   ",
        "           ",
        "           ",
        "           ",
        "           ",
    ],
    '!': [
        "      ",
        "  xx  ",
        "  xx  ",
        "  xx  ",
        "  xx  ",
        "  xx  ",
        "  xx  ",
        "  xx  ",
        "      ",
        "  xx  ",
        "  xx  ",
        "      ",
        "      ",
        "      ",
        "      ",
        "      ",
    ],
};

function generateVoxelLogo(text: string) {
    const marginX = 8;
    const marginY = 8;
    const spacing = 1;
    let totalW = 0;
    const h = 16;
    
    // Calculate total width
    for (const char of text) {
        if (FONT_DICT[char]) {
            totalW += FONT_DICT[char][0].length + spacing;
        }
    }
    totalW -= spacing;
    
    const w = totalW + marginX * 2;
    const gridH = h + marginY * 2;
    
    let baseGrid: number[][] = Array.from({length: gridH}, () => new Array(w).fill(0));
    
    // 1. Stitch letters
    let currX = marginX;
    for (const char of text) {
        const matrix = FONT_DICT[char];
        if (!matrix) continue;
        const cW = matrix[0].length;
        for (let r = 0; r < h; r++) {
            for (let c = 0; c < cW; c++) {
                if (matrix[r][c] === 'x') {
                    baseGrid[r + marginY][currX + c] = 1;
                }
            }
        }
        currX += cW + spacing;
    }
    
    // 2. Gradients, Sine wave boundary, and Dithering
    // The image has a wavy boundary between white and blue
    // Color IDs:
    // 1 = Top (Bright Cream: #ffffeb)
    // 2 = Bottom (Ocean Blue: #284ceb)
    // 3 = Inner Border (Beige: #dfcdab)
    // 4 = Outer Stroke (Dark Blue: #10032e)
    
    for (let r = 0; r < gridH; r++) {
        for (let c = 0; c < w; c++) {
            if (baseGrid[r][c] === 1) {
                // Sine wave boundary (moves up and down across the word)
                // period across total width, amplitude of ~2 pixels
                const waveY = marginY + 7 + Math.sin(c * 0.1) * 2;
                
                if (r < waveY - 0.5) {
                    baseGrid[r][c] = 1; // Top
                } else if (r > waveY + 0.5) {
                    baseGrid[r][c] = 2; // Bottom
                } else {
                    // Dither row (checkerboard pattern)
                    // The reference image has very sharp alternating pixels
                    baseGrid[r][c] = ((r + c) % 2 === 0) ? 1 : 2;
                }
            }
        }
    }
    
    // 3. Inner Border (1 pixel thick in all directions)
    let grid2 = baseGrid.map(row => [...row]);
    for (let r = 0; r < gridH; r++) {
        for (let c = 0; c < w; c++) {
            if (baseGrid[r][c] === 0) {
                // Determine if adjacent to core body
                let nearSolid = false;
                for(let dr=-1; dr<=1; dr++) {
                    for(let dc=-1; dc<=1; dc++) {
                        if (r+dr>=0 && r+dr<gridH && c+dc>=0 && c+dc<w) {
                            if (baseGrid[r+dr][c+dc] === 1 || baseGrid[r+dr][c+dc] === 2) {
                                nearSolid = true;
                            }
                        }
                    }
                }
                if (nearSolid) grid2[r][c] = 3; // Beige outline
            }
        }
    }
    
    // 4. Outer Stroke + Drop Shadow (Dark Blue)
    // Thick shadow on the bottom (3px), minimal stroke on top/sides (1-2px)
    let finalGrid = grid2.map(row => [...row]);
    for (let r = 0; r < gridH; r++) {
        for (let c = 0; c < w; c++) {
            if (grid2[r][c] === 0) {
                let strokeMatch = false;
                
                // Top/Left/Right Stroke: 1 to 2 pixels
                for(let dr=-2; dr<=2; dr++) {
                    for(let dc=-2; dc<=2; dc++) {
                        if (Math.abs(dr) <= 1 && Math.abs(dc) <= 1) {
                            if (r+dr>=0 && r+dr<gridH && c+dc>=0 && c+dc<w && grid2[r+dr][c+dc] === 3) {
                                strokeMatch = true;
                            }
                        }
                    }
                }
                // Drop Shadow Stroke: Look ABOVE for beige (if beige is above, this is below it)
                for(let dr=-4; dr<=-1; dr++) {
                    if (r+dr>=0 && r+dr<gridH && grid2[r+dr][c] === 3) {
                        strokeMatch = true;
                    }
                }
                
                if (strokeMatch) finalGrid[r][c] = 4;
            }
        }
    }
    
    // Trim empty rows/cols to perfectly bound the logo
    let minR = gridH, maxR = 0, minC = w, maxC = 0;
    for(let r=0; r<gridH; r++) {
        for(let c=0; c<w; c++) {
            if(finalGrid[r][c] > 0) {
                if(r < minR) minR = r;
                if(r > maxR) maxR = r;
                if(c < minC) minC = c;
                if(c > maxC) maxC = c;
            }
        }
    }
    
    const trimmedGrid = [];
    for(let r=minR; r<=maxR; r++){
        trimmedGrid.push(finalGrid[r].slice(minC, maxC+1));
    }
    
    return trimmedGrid;
}

export const LOGO_COLORS: Record<number, string> = {
    1: '#ffffeb', // Absolute bright top
    2: '#284ceb', // Vibrant deep blue
    3: '#dfcdab', // Beige/Gold outline
    4: '#10032e', // Deep Space Blue shadow
};

export const LOGO_GRID = generateVoxelLogo("qwertyshoot!");
