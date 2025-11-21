import { Gameboy } from './src/core/Gameboy.js';

console.log("Starting Smoke Test...");

try {
    const gameboy = new Gameboy();
    console.log("Gameboy instantiated.");

    // Create a dummy ROM (32KB)
    const rom = new Uint8Array(32768);
    // Add a NOP instruction (0x00) at 0x100 (Entry point)
    rom[0x100] = 0x00;
    // Add a JP 0x100 instruction (0xC3 0x00 0x01) at 0x101 to loop
    rom[0x101] = 0xC3;
    rom[0x102] = 0x00;
    rom[0x103] = 0x01;

    gameboy.loadRom(rom);
    console.log("ROM loaded.");

    console.log("Running 60 frames...");
    for (let i = 0; i < 60; i++) {
        gameboy.frame();
    }
    console.log("60 frames ran successfully.");

} catch (error) {
    console.error("Test Failed:", error);
    process.exit(1);
}

console.log("Smoke Test Passed!");
