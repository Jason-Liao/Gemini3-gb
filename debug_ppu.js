// Debug script to analyze PPU tile rendering issue
import { Gameboy } from './src/core/Gameboy.js';
import * as fs from 'fs';

const romPath = process.argv[2] || '1.gb';
const romData = fs.readFileSync(romPath);

const gb = new Gameboy();
gb.loadROM(romData);

// Run for a few frames
for (let i = 0; i < 100000; i++) {
    gb.step();
}

// Debug PPU state
console.log('=== PPU Debug Info ===');
console.log(`LCDC: 0x${gb.ppu.lcdc.toString(16).padStart(2, '0')}`);
console.log(`  LCD Enabled: ${!!(gb.ppu.lcdc & 0x80)}`);
console.log(`  BG Tile Map: ${(gb.ppu.lcdc & 0x08) ? '0x9C00' : '0x9800'}`);
console.log(`  BG Tile Data: ${(gb.ppu.lcdc & 0x10) ? '0x8000 (unsigned)' : '0x8800 (signed)'}`);
console.log(`  BG Display: ${!!(gb.ppu.lcdc & 0x01)}`);
console.log(`BGP: 0x${gb.ppu.bgp.toString(16).padStart(2, '0')}`);
console.log(`SCY: ${gb.ppu.scy}, SCX: ${gb.ppu.scx}`);
console.log(`LY: ${gb.ppu.ly}`);

// Check tile map data at 0x9800
console.log('\n=== Tile Map Data (0x9800) ===');
const mapBase = (gb.ppu.lcdc & 0x08) ? 0x1C00 : 0x1800;
console.log(`Using map base: 0x${(0x8000 + mapBase).toString(16)}`);
for (let i = 0; i < 32; i++) {
    const values = [];
    for (let j = 0; j < 32; j++) {
        values.push(gb.ppu.vram[mapBase + i * 32 + j].toString(16).padStart(2, '0'));
    }
    console.log(`Row ${i.toString().padStart(2)}: ${values.slice(0, 16).join(' ')}`);
}

// Check some tile data
console.log('\n=== Sample Tile Data ===');
const tileBase = (gb.ppu.lcdc & 0x10) ? 0x0000 : 0x0800;
console.log(`Using tile base: 0x${(0x8000 + tileBase).toString(16)}`);
for (let tileIdx = 0; tileIdx < 5; tileIdx++) {
    let addr;
    if (gb.ppu.lcdc & 0x10) {
        addr = tileIdx * 16;
    } else {
        addr = 0x1000 + tileIdx * 16;
    }
    console.log(`\nTile ${tileIdx} at VRAM offset 0x${addr.toString(16)}:`);
    for (let line = 0; line < 8; line++) {
        const data1 = gb.ppu.vram[addr + line * 2];
        const data2 = gb.ppu.vram[addr + line * 2 + 1];
        console.log(`  Line ${line}: 0x${data1.toString(16).padStart(2, '0')} 0x${data2.toString(16).padStart(2, '0')}`);
    }
}
