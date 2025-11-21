// Simple test script to check PPU rendering
import { Gameboy } from './src/core/Gameboy.js';
import * as fs from 'fs';

const romPath = process.argv[2] || '1.gb';
const romData = fs.readFileSync(romPath);

const gb = new Gameboy();
gb.loadRom(romData);

// Run for a few frames
console.log('Running emulator for a few frames...');
for (let i = 0; i < 10; i++) {
    gb.frame();
}

// Debug PPU state
console.log('\n=== PPU State ===');
console.log(`LCDC: 0x${gb.ppu.lcdc.toString(16).padStart(2, '0')}`);
console.log(`  BG Tile Map: ${(gb.ppu.lcdc & 0x08) ? '0x9C00' : '0x9800'}`);
console.log(`  BG Tile Data: ${(gb.ppu.lcdc & 0x10) ? '0x8000 (unsigned)' : '0x8800 (signed)'}`);
console.log(`BGP: 0x${gb.ppu.bgp.toString(16).padStart(2, '0')}`);

// Check first few tile map entries
console.log('\n=== First 16 Tile Map Entries ===');
const mapBase = (gb.ppu.lcdc & 0x08) ? 0x1C00 : 0x1800;
const entries = [];
for (let i = 0; i < 16; i++) {
    entries.push(gb.ppu.vram[mapBase + i].toString(16).padStart(2, '0'));
}
console.log(entries.join(' '));

console.log('\n✅ Test completed successfully!');
