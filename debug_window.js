// Debug window rendering for Pokemon Blue
import { Gameboy } from './src/core/Gameboy.js';
import * as fs from 'fs';

const romPath = 'pokemon_blue.gb';
if (!fs.existsSync(romPath)) {
    console.error('Please put pokemon_blue.gb in the project directory');
    process.exit(1);
}

const romData = fs.readFileSync(romPath);
const gb = new Gameboy();
gb.loadRom(romData);

// Run for a few seconds to get past the boot screen
console.log('Running emulator...');
for (let i = 0; i < 300; i++) {
    gb.frame();
}

// Debug window state
console.log('\n=== Window Debug Info ===');
console.log(`LCDC: 0x${gb.ppu.lcdc.toString(16).padStart(2, '0')}`);
console.log(`  Window Display: ${!!(gb.ppu.lcdc & 0x20)}`);
console.log(`  Window Tile Map: ${(gb.ppu.lcdc & 0x40) ? '0x9C00' : '0x9800'}`);
console.log(`WX: ${gb.ppu.wx} (effective: ${gb.ppu.wx - 7})`);
console.log(`WY: ${gb.ppu.wy}`);
console.log(`LY: ${gb.ppu.ly}`);
console.log(`BGP: 0x${gb.ppu.bgp.toString(16).padStart(2, '0')}`);

// Check window tile map
if (gb.ppu.lcdc & 0x20) {
    const winMapBase = (gb.ppu.lcdc & 0x40) ? 0x1C00 : 0x1800;
    console.log('\n=== Window Tile Map (first 2 rows) ===');
    for (let row = 0; row < 2; row++) {
        const values = [];
        for (let col = 0; col < 20; col++) {
            const addr = winMapBase + row * 32 + col;
            values.push(gb.ppu.vram[addr].toString(16).padStart(2, '0'));
        }
        console.log(`Row ${row}: ${values.join(' ')}`);
    }
}

console.log('\n✅ Debug complete');
