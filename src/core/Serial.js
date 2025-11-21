export class Serial {
    constructor(gameboy) {
        this.gameboy = gameboy;
        this.reset();
    }

    reset() {
        this.sb = 0;
        this.sc = 0;
        this.output = [];
    }

    get sb() {
        return this._sb;
    }

    set sb(value) {
        this._sb = value;
    }

    get sc() {
        return this._sc;
    }

    set sc(value) {
        this._sc = value;
        if (value & 0x80) {
            // Transfer requested
            // For now, just print the character in SB if it's internal clock
            // Blargg's tests use this to output text
            const char = String.fromCharCode(this._sb);
            this.output.push(char);
            if (this.onSerialOutput) {
                this.onSerialOutput(char);
            }

            // Reset transfer flag (acknowledge)
            this._sc &= 0x7F;

            // Request Serial Interrupt (Bit 3)
            // this.gameboy.cpu.requestInterrupt(3); 
        }
    }
}
