export class PPU {
    constructor(gameboy) {
        this.gameboy = gameboy;
        this.vram = new Uint8Array(8192); // 8KB VRAM
        this.oam = new Uint8Array(160);   // OAM

        this.frameBuffer = new Uint8ClampedArray(160 * 144 * 4);

        this.reset();
    }

    reset() {
        // Registers
        this.lcdc = 0; // LCD Control
        this.stat = 0; // LCD Status
        this.scy = 0;  // Scroll Y
        this.scx = 0;  // Scroll X
        this.ly = 0;   // LCD Y Coordinate
        this.lyc = 0;  // LY Compare
        this.bgp = 0xE4;  // BG Palette Data (Initialize to Standard 11 10 01 00)
        this.obp0 = 0xE4; // Object Palette 0 Data
        this.obp1 = 0xE4; // Object Palette 1 Data
        this.wy = 0;   // Window Y Position
        this.wx = 0;   // Window X Position minus 7

        this.mode = 2; // Current PPU Mode (2: OAM Search)
        this.cycles = 0;

        // Clear VRAM and OAM
        this.vram.fill(0);
        this.oam.fill(0);
        this.frameBuffer.fill(255); // White
    }

    readVram(addr) {
        // TODO: Mode restrictions
        return this.vram[addr];
    }

    writeVram(addr, value) {
        // TODO: Mode restrictions
        this.vram[addr] = value;
    }

    readOam(addr) {
        // TODO: Mode restrictions
        return this.oam[addr];
    }

    writeOam(addr, value) {
        // TODO: Mode restrictions
        this.oam[addr] = value;
    }

    step(cycles) {
        if (!(this.lcdc & 0x80)) { // LCD Disabled
            this.ly = 0;
            this.mode = 2;
            this.cycles = 0;
            return;
        }

        this.cycles += cycles;

        switch (this.mode) {
            case 2: // OAM Search (80 dots)
                if (this.cycles >= 80) {
                    this.cycles -= 80;
                    this.mode = 3;
                }
                break;
            case 3: // Pixel Transfer (172 dots approx)
                if (this.cycles >= 172) {
                    this.cycles -= 172;
                    this.mode = 0;
                    this.renderScanline();

                    // Mode 0 Interrupt
                    if (this.stat & 0x08) {
                        this.gameboy.cpu.requestInterrupt(1); // LCD STAT
                    }
                }
                break;
            case 0: // HBlank (204 dots approx)
                if (this.cycles >= 204) {
                    this.cycles -= 204;
                    this.ly++;

                    // LYC Check
                    if (this.ly === this.lyc) {
                        this.stat |= 0x04; // Set LYC=LY flag
                        if (this.stat & 0x40) {
                            this.gameboy.cpu.requestInterrupt(1); // LCD STAT
                        }
                    } else {
                        this.stat &= ~0x04; // Clear LYC=LY flag
                    }

                    if (this.ly === 144) {
                        this.mode = 1;
                        this.gameboy.cpu.requestInterrupt(0); // VBlank Interrupt

                        // Mode 1 Interrupt
                        if (this.stat & 0x10) {
                            this.gameboy.cpu.requestInterrupt(1); // LCD STAT
                        }
                    } else {
                        this.mode = 2;

                        // Mode 2 Interrupt
                        if (this.stat & 0x20) {
                            this.gameboy.cpu.requestInterrupt(1); // LCD STAT
                        }
                    }
                }
                break;
            case 1: // VBlank (4560 dots, 10 lines)
                if (this.cycles >= 456) {
                    this.cycles -= 456;
                    this.ly++;

                    // LYC Check also happens in VBlank (weirdly enough, for line 153 -> 0 transition logic usually)
                    // But simpler to just check here too
                    if (this.ly === this.lyc) {
                        this.stat |= 0x04;
                        if (this.stat & 0x40) {
                            this.gameboy.cpu.requestInterrupt(1);
                        }
                    } else {
                        this.stat &= ~0x04;
                    }

                    if (this.ly > 153) {
                        this.mode = 2;
                        this.ly = 0;

                        // Mode 2 Interrupt for line 0
                        if (this.stat & 0x20) {
                            this.gameboy.cpu.requestInterrupt(1); // LCD STAT
                        }
                    }
                }
                break;
        }
    }

    renderScanline() {
        // Buffer to store the color index (0-3) of the background/window for priority checks
        // Initialize with 0 (White/Transparent)
        const bgLineBuffer = new Uint8Array(160).fill(0);

        // Background Rendering
        if (this.lcdc & 0x01) { // BG Display Enable
            const mapBase = (this.lcdc & 0x08) ? 0x1C00 : 0x1800;

            const y = (this.ly + this.scy) & 0xFF;
            const tileRow = Math.floor(y / 8);

            for (let x = 0; x < 160; x++) {
                const bgX = (x + this.scx) & 0xFF;
                const tileCol = Math.floor(bgX / 8);

                const tileIndexAddr = mapBase + tileRow * 32 + tileCol;
                let tileIndex = this.vram[tileIndexAddr];

                // Calculate tile address based on LCDC.4 (Tile Data Select)
                let tileAddr = 0;
                if (this.lcdc & 0x10) {
                    // Unsigned mode: 0x8000-0x8FFF
                    tileAddr = tileIndex * 16;
                } else {
                    // Signed mode: 0x8800-0x97FF
                    const signedIndex = (tileIndex < 128) ? tileIndex : tileIndex - 256;
                    tileAddr = 0x1000 + signedIndex * 16;
                }

                const lineInTile = y % 8;
                const data1 = this.vram[tileAddr + lineInTile * 2];
                const data2 = this.vram[tileAddr + lineInTile * 2 + 1];

                const bit = 7 - (bgX % 8);
                const colorNum = ((data2 >> bit) & 1) * 2 + ((data1 >> bit) & 1);

                // Store color index for sprite priority
                bgLineBuffer[x] = colorNum;

                const color = this.getColor(colorNum, this.bgp);

                const pixelIndex = (this.ly * 160 + x) * 4;
                this.frameBuffer[pixelIndex] = color[0];
                this.frameBuffer[pixelIndex + 1] = color[1];
                this.frameBuffer[pixelIndex + 2] = color[2];
                this.frameBuffer[pixelIndex + 3] = 255;
            }
        } else {
            // BG disabled - fill with white (color 0 of BGP)
            const color = this.getColor(0, this.bgp);
            for (let x = 0; x < 160; x++) {
                const pixelIndex = (this.ly * 160 + x) * 4;
                this.frameBuffer[pixelIndex] = color[0];
                this.frameBuffer[pixelIndex + 1] = color[1];
                this.frameBuffer[pixelIndex + 2] = color[2];
                this.frameBuffer[pixelIndex + 3] = 255;
                bgLineBuffer[x] = 0; // Effectively color 0
            }
        }

        // Window Rendering
        if ((this.lcdc & 0x20) && (this.ly >= this.wy)) { // Window Display Enable
            const winMapBase = (this.lcdc & 0x40) ? 0x1C00 : 0x1800;

            const y = this.ly - this.wy;
            const tileRow = Math.floor(y / 8);

            // Calculate window X position (WX - 7)
            const wx = this.wx - 7;

            // Only render window if tileRow is within bounds
            if (tileRow < 32) {
                for (let x = 0; x < 160; x++) {
                    // Check if this pixel should show the window
                    if (x < wx) continue;

                    const winX = x - wx;
                    const tileCol = Math.floor(winX / 8);

                    // Bounds check for window X
                    if (tileCol >= 32) continue;

                    const tileIndexAddr = winMapBase + tileRow * 32 + tileCol;
                    let tileIndex = this.vram[tileIndexAddr];

                    // Calculate tile address based on LCDC.4 (Tile Data Select)
                    let tileAddr = 0;
                    if (this.lcdc & 0x10) {
                        // Unsigned mode: 0x8000-0x8FFF
                        tileAddr = tileIndex * 16;
                    } else {
                        // Signed mode: 0x8800-0x97FF
                        const signedIndex = (tileIndex < 128) ? tileIndex : tileIndex - 256;
                        tileAddr = 0x1000 + signedIndex * 16;
                    }

                    const lineInTile = y % 8;
                    const data1 = this.vram[tileAddr + lineInTile * 2];
                    const data2 = this.vram[tileAddr + lineInTile * 2 + 1];

                    const bit = 7 - (winX % 8);
                    const colorNum = ((data2 >> bit) & 1) * 2 + ((data1 >> bit) & 1);

                    // Update bgLineBuffer with Window color
                    bgLineBuffer[x] = colorNum;

                    const color = this.getColor(colorNum, this.bgp);

                    const pixelIndex = (this.ly * 160 + x) * 4;
                    this.frameBuffer[pixelIndex] = color[0];
                    this.frameBuffer[pixelIndex + 1] = color[1];
                    this.frameBuffer[pixelIndex + 2] = color[2];
                    this.frameBuffer[pixelIndex + 3] = 255;
                }
            }
        }

        // Sprite Rendering
        if (this.lcdc & 0x02) { // OBJ Display Enable
            this.renderSprites(bgLineBuffer);
        }
    }

    renderSprites(bgLineBuffer) {
        const spriteHeight = (this.lcdc & 0x04) ? 16 : 8;

        // Collect sprites on this line
        let sprites = [];
        for (let i = 0; i < 40; i++) {
            const index = i * 4;
            const yPos = this.oam[index] - 16;
            // Check if sprite is on current line
            if (this.ly >= yPos && this.ly < (yPos + spriteHeight)) {
                sprites.push({
                    index: i,
                    y: yPos,
                    x: this.oam[index + 1] - 8,
                    tileIndex: this.oam[index + 2],
                    attributes: this.oam[index + 3]
                });
            }
        }

        // Sort sprites by priority
        // DMG Priority:
        // 1. Smaller X coordinate = Higher Priority
        // 2. If X is same, Smaller OAM Index = Higher Priority
        // We want to draw Lower Priority first (Painter's Algorithm) so Higher Priority overwrites.
        // So we sort by:
        // 1. X coordinate (Descending)
        // 2. OAM Index (Descending)
        sprites.sort((a, b) => {
            if (a.x !== b.x) {
                return b.x - a.x;
            }
            return b.index - a.index;
        });

        // Limit to 10 sprites per line (DMG hardware limit)
        // Since we sorted by priority (lowest first), we should take the *last* 10 sprites
        // (which are the highest priority ones) if we were strictly emulating the hardware selection logic.
        // However, the hardware selects the first 10 sprites it finds in OAM that are on the line,
        // AND THEN sorts them by X coordinate.
        // Let's refine the selection logic to be more accurate:
        // 1. Iterate OAM 0-39, pick first 10 sprites on line.
        // 2. Sort those 10 sprites by X (Desc) / Index (Desc) for Painter's algo.

        // Re-doing selection to be accurate to hardware limit behavior
        sprites = [];
        let spritesCount = 0;
        for (let i = 0; i < 40 && spritesCount < 10; i++) {
            const index = i * 4;
            const yPos = this.oam[index] - 16;
            if (this.ly >= yPos && this.ly < (yPos + spriteHeight)) {
                sprites.push({
                    index: i,
                    y: yPos,
                    x: this.oam[index + 1] - 8,
                    tileIndex: this.oam[index + 2],
                    attributes: this.oam[index + 3]
                });
                spritesCount++;
            }
        }

        // Now sort for Painter's Algorithm (Low Priority -> High Priority)
        // Low Priority = High X, High Index
        sprites.sort((a, b) => {
            if (a.x !== b.x) {
                return b.x - a.x;
            }
            return b.index - a.index;
        });

        for (const sprite of sprites) {
            const line = this.ly - sprite.y;

            // Flip Y
            const flipY = (sprite.attributes & 0x40) !== 0;
            const actualLine = flipY ? (spriteHeight - 1 - line) : line;

            // Handle 8x16 mode
            let actualTileIndex = sprite.tileIndex;
            if (spriteHeight === 16) {
                actualTileIndex &= 0xFE; // Ignore lowest bit
                if (actualLine >= 8) {
                    actualTileIndex |= 1;
                }
            }

            const tileAddr = 0x0000 + actualTileIndex * 16; // Sprites always use 0x8000
            const data1 = this.vram[tileAddr + (actualLine % 8) * 2];
            const data2 = this.vram[tileAddr + (actualLine % 8) * 2 + 1];

            const flipX = (sprite.attributes & 0x20) !== 0;
            const palette = (sprite.attributes & 0x10) ? this.obp1 : this.obp0;
            const priority = (sprite.attributes & 0x80) !== 0; // 1: BG over OBJ

            for (let x = 0; x < 8; x++) {
                const pixelX = sprite.x + x;

                if (pixelX < 0 || pixelX >= 160) continue;

                const bit = flipX ? x : (7 - x);
                const colorNum = ((data2 >> bit) & 1) * 2 + ((data1 >> bit) & 1);

                if (colorNum === 0) continue; // Transparent

                // Priority check: If BG over OBJ and BG color is not 0, skip
                if (priority && bgLineBuffer[pixelX] !== 0) {
                    continue;
                }

                const color = this.getColor(colorNum, palette);

                const pixelIndex = (this.ly * 160 + pixelX) * 4;
                this.frameBuffer[pixelIndex] = color[0];
                this.frameBuffer[pixelIndex + 1] = color[1];
                this.frameBuffer[pixelIndex + 2] = color[2];
                this.frameBuffer[pixelIndex + 3] = 255;
            }
        }
    }

    getColor(colorNum, palette) {
        const paletteColor = (palette >> (colorNum * 2)) & 0x03;
        // White, Light Gray, Dark Gray, Black
        switch (paletteColor) {
            case 0: return [255, 255, 255];
            case 1: return [192, 192, 192];
            case 2: return [96, 96, 96];
            case 3: return [0, 0, 0];
        }
        return [255, 255, 255];
    }

    getFrameBuffer() {
        return this.frameBuffer;
    }
}
