export class Timer {
    constructor(gameboy) {
        this.gameboy = gameboy;
        this.reset();
    }

    reset() {
        this.div = 0;
        this.tima = 0;
        this.tma = 0;
        this.tac = 0;

        this.internalDiv = 0; // 16-bit internal counter
        this.timaCounter = 0;
    }

    step(cycles) {
        // DIV Handling
        this.internalDiv += cycles;
        while (this.internalDiv >= 256) {
            this.internalDiv -= 256;
            this.div = (this.div + 1) & 0xFF;
        }

        // TIMA Handling
        if (this.tac & 0x04) { // Timer Enabled
            let threshold = 1024; // Default 4096 Hz
            switch (this.tac & 0x03) {
                case 0: threshold = 1024; break; // 4096 Hz
                case 1: threshold = 16; break;   // 262144 Hz
                case 2: threshold = 64; break;   // 65536 Hz
                case 3: threshold = 256; break;  // 16384 Hz
            }

            this.timaCounter += cycles;
            while (this.timaCounter >= threshold) {
                this.timaCounter -= threshold;
                this.tima++;

                if (this.tima > 0xFF) {
                    this.tima = this.tma;
                    this.gameboy.cpu.requestInterrupt(2); // Timer Interrupt
                }
            }
        }
    }
}
