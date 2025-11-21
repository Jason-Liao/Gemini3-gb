// Comprehensive PPU validation script
import { PPU } from './src/core/PPU.js';

// Create a mock gameboy object
const mockGameboy = {
    cpu: {
        requestInterrupt: (type) => { }
    }
};

const ppu = new PPU(mockGameboy);

console.log('=== PPU Validation Tests ===\n');

// Test 1: VRAM bounds for tile addressing
console.log('Test 1: Tile address bounds checking');
const testCases = [
    { lcdc: 0x10, tileIndex: 0, expected: 0 },
    { lcdc: 0x10, tileIndex: 255, expected: 255 * 16 },
    { lcdc: 0x00, tileIndex: 0, expected: 0x1000 }, // Signed 0
    { lcdc: 0x00, tileIndex: 127, expected: 0x1000 + 127 * 16 },
    { lcdc: 0x00, tileIndex: 128, expected: 0x1000 - 128 * 16 }, // Signed -128
    { lcdc: 0x00, tileIndex: 255, expected: 0x1000 - 16 }, // Signed -1
];

for (const test of testCases) {
    ppu.lcdc = test.lcdc;
    const tileIndex = test.tileIndex;

    let tileAddr;
    if (ppu.lcdc & 0x10) {
        tileAddr = tileIndex * 16;
    } else {
        const signedIndex = (tileIndex < 128) ? tileIndex : tileIndex - 256;
        tileAddr = 0x1000 + signedIndex * 16;
    }

    const maxLine = 7;
    const maxAddr = tileAddr + maxLine * 2 + 1;
    const inBounds = (tileAddr >= 0 && maxAddr < 8192);

    console.log(`  LCDC=${test.lcdc.toString(16).padStart(2, '0')}, Index=${tileIndex.toString().padStart(3)}: ` +
        `addr=0x${tileAddr.toString(16).padStart(4, '0')} ` +
        `max=0x${maxAddr.toString(16).padStart(4, '0')} ` +
        `${inBounds ? '✅' : '❌ OUT OF BOUNDS'}`);

    if (!inBounds) {
        console.error(`    ERROR: Address range [${tileAddr}, ${maxAddr}] exceeds VRAM size 8192!`);
    }
}

// Test 2: Window position edge cases
console.log('\nTest 2: Window position edge cases');
const windowTests = [
    { wx: 0, wy: 0, desc: 'Top-left corner' },
    { wx: 7, wy: 0, desc: 'Left edge (wx=7 -> effective x=0)' },
    { wx: 6, wy: 0, desc: 'Negative effective x (wx=6 -> effective x=-1)' },
    { wx: 166, wy: 0, desc: 'Beyond screen right' },
    { wx: 7, wy: 143, desc: 'Bottom line' },
];

for (const test of windowTests) {
    const wx = test.wx - 7;
    const startX = Math.max(0, wx);
    const tileColMax = Math.floor((159 - wx) / 8);

    console.log(`  WX=${test.wx}, WY=${test.wy} (${test.desc})`);
    console.log(`    Effective X: ${wx}, Loop starts at: ${startX}, Max tileCol: ${tileColMax >= 32 ? '❌ ' + tileColMax : '✅ ' + tileColMax}`);
}

// Test 3: Background scrolling edge cases
console.log('\nTest 3: Background scroll wraparound');
const scrollTests = [
    { scx: 0, scy: 0 },
    { scx: 255, scy: 255 },
    { scx: 200, scy: 100 },
];

for (const test of scrollTests) {
    ppu.scy = test.scy;
    ppu.scx = test.scx;
    ppu.ly = 100;

    const y = (ppu.ly + ppu.scy) & 0xFF;
    const tileRow = Math.floor(y / 8);

    let maxTileCol = 0;
    for (let x = 0; x < 160; x++) {
        const bgX = (x + ppu.scx) & 0xFF;
        const tileCol = Math.floor(bgX / 8);
        maxTileCol = Math.max(maxTileCol, tileCol);
    }

    console.log(`  SCX=${test.scx}, SCY=${test.scy}: tileRow=${tileRow} (${tileRow < 32 ? '✅' : '❌'}), maxTileCol=${maxTileCol} (${maxTileCol < 32 ? '✅' : '❌'})`);
}

console.log('\n=== All tests complete ===');
