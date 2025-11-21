export class Joypad {
    constructor(gameboy) {
        this.gameboy = gameboy;
        this.reset();
    }

    reset() {
        this.keys = 0xFF; // All released (1=released, 0=pressed)
        this.select = 0x00; // Bit 5: Select Action, Bit 4: Select Direction
    }

    // 0: Right, 1: Left, 2: Up, 3: Down, 4: A, 5: B, 6: Select, 7: Start
    keyDown(key) {
        this.keys &= ~(1 << key);
        this.gameboy.cpu.requestInterrupt(4); // Joypad Interrupt
    }

    keyUp(key) {
        this.keys |= (1 << key);
    }

    read() {
        // 0xFF00
        // Bit 5: Select Button Keys (A, B, Select, Start)
        // Bit 4: Select Direction Keys (Right, Left, Up, Down)
        // Bit 3-0: Input Signal (0=Pressed)

        let output = 0xCF; // Bits 6,7 always 1. Bit 4,5 from select.

        if (!(this.select & 0x10)) { // Direction Keys Selected (Bit 4 = 0)
            output &= (this.keys & 0x0F); // Right, Left, Up, Down
        }

        if (!(this.select & 0x20)) { // Button Keys Selected (Bit 5 = 0)
            output &= ((this.keys >> 4) & 0x0F); // A, B, Select, Start
        }

        return output | (this.select & 0x30);
    }

    write(value) {
        this.select = value & 0x30;
    }
}
