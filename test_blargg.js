import { Gameboy } from './src/core/Gameboy.js';
import fs from 'fs';
import path from 'path';

const romPath = process.argv[2];

if (!romPath) {
    console.error("Usage: node test_blargg.js <path_to_rom>");
    process.exit(1);
}

if (!fs.existsSync(romPath)) {
    console.error(`ROM file not found: ${romPath}`);
    process.exit(1);
}

console.log(`Loading ROM: ${romPath}`);
const romBuffer = fs.readFileSync(romPath);
const romData = new Uint8Array(romBuffer);

const gameboy = new Gameboy();
gameboy.loadRom(romData);

// Hook up serial output
gameboy.serial.onSerialOutput = (char) => {
    process.stdout.write(char);
};

console.log("Starting emulation... (Press Ctrl+C to stop)");

// Run for a max number of frames or until user stops
const MAX_FRAMES = 60 * 60; // Run for ~60 seconds max
let frames = 0;

try {
    while (frames < MAX_FRAMES) {
        gameboy.frame();
        frames++;
    }
    console.log("\nTimeout reached.");
} catch (e) {
    console.error("\nEmulation Error:", e);
}
