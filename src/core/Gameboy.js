import { CPU } from './CPU.js';
import { MMU } from './MMU.js';
import { PPU } from './PPU.js';
import { Timer } from './Timer.js';
import { Joypad } from './Joypad.js';
import { Serial } from './Serial.js';

export class Gameboy {
    constructor() {
        this.mmu = new MMU(this);
        this.ppu = new PPU(this);
        this.cpu = new CPU(this);
        this.timer = new Timer(this);
        this.timer = new Timer(this);
        this.joypad = new Joypad(this);
        this.serial = new Serial(this);

        this.frameBuffer = new Uint8ClampedArray(160 * 144 * 4); // RGBA
    }

    loadRom(romData) {
        this.mmu.loadRom(romData);
        this.reset();
    }

    reset() {
        this.cpu.reset();
        this.ppu.reset();
        this.mmu.reset();
        this.timer.reset();
        this.joypad.reset();
        this.serial.reset();
    }

    frame() {
        const CYCLES_PER_FRAME = 70224;
        let cycles = 0;

        while (cycles < CYCLES_PER_FRAME) {
            const stepCycles = this.cpu.step();
            cycles += stepCycles;
            this.ppu.step(stepCycles);
            this.timer.step(stepCycles);
            this.cpu.checkInterrupts();
        }
    }

    getFrameBuffer() {
        return this.ppu.getFrameBuffer();
    }
}
