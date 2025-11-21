export class CPU {
    constructor(gameboy) {
        this.gameboy = gameboy;
        this.mmu = gameboy.mmu;

        // Registers
        this.a = 0;
        this.b = 0;
        this.c = 0;
        this.d = 0;
        this.e = 0;
        this.h = 0;
        this.l = 0;

        this.sp = 0; // Stack Pointer
        this.pc = 0; // Program Counter

        // Flags
        this.zero = false;
        this.subtract = false;
        this.halfCarry = false;
        this.carry = false;

        this.ime = false; // Interrupt Master Enable
        this.ie = 0; // Interrupt Enable Register
        this.if = 0; // Interrupt Flag Register

        this.halted = false;
    }

    requestInterrupt(id) {
        this.if |= (1 << id);
    }

    // Helper to get F register from flags
    get f() {
        return (this.zero ? 0x80 : 0) |
            (this.subtract ? 0x40 : 0) |
            (this.halfCarry ? 0x20 : 0) |
            (this.carry ? 0x10 : 0);
    }

    // Helper to set flags from F register
    set f(value) {
        this.zero = (value & 0x80) !== 0;
        this.subtract = (value & 0x40) !== 0;
        this.halfCarry = (value & 0x20) !== 0;
        this.carry = (value & 0x10) !== 0;
    }

    // 16-bit Register Accessors
    get af() { return (this.a << 8) | this.f; }
    set af(value) { this.a = (value >> 8) & 0xFF; this.f = value & 0xFF; }

    get bc() { return (this.b << 8) | this.c; }
    set bc(value) { this.b = (value >> 8) & 0xFF; this.c = value & 0xFF; }

    get de() { return (this.d << 8) | this.e; }
    set de(value) { this.d = (value >> 8) & 0xFF; this.e = value & 0xFF; }

    get hl() { return (this.h << 8) | this.l; }
    set hl(value) { this.h = (value >> 8) & 0xFF; this.l = value & 0xFF; }

    reset() {
        // DMG Initial State (After boot ROM)
        this.a = 0x01;
        this.b = 0x00;
        this.c = 0x13;
        this.d = 0x00;
        this.e = 0xD8;
        this.h = 0x01;
        this.l = 0x4D;
        this.sp = 0xFFFE;
        this.pc = 0x100; // Start of ROM

        this.zero = true;
        this.subtract = false;
        this.halfCarry = true;
        this.carry = true;
    }

    step() {
        if (this.halted) {
            return 4;
        }

        // Fetch
        const opcode = this.mmu.readByte(this.pc);
        this.pc = (this.pc + 1) & 0xFFFF;

        // Decode & Execute
        let cycles = 0;

        switch (opcode) {
            case 0x00: // NOP
                cycles = 4;
                break;

            // 8-bit Loads
            // LD (nn), SP
            case 0x08:
                this.mmu.writeWord(this.mmu.readWord(this.pc), this.sp);
                this.pc = (this.pc + 2) & 0xFFFF;
                cycles = 20;
                break;

            // LD B, n
            case 0x06:
                this.b = this.mmu.readByte(this.pc);
                this.pc = (this.pc + 1) & 0xFFFF;
                cycles = 8;
                break;
            // LD C, n
            case 0x0E:
                this.c = this.mmu.readByte(this.pc);
                this.pc = (this.pc + 1) & 0xFFFF;
                cycles = 8;
                break;
            // LD D, n
            case 0x16:
                this.d = this.mmu.readByte(this.pc);
                this.pc = (this.pc + 1) & 0xFFFF;
                cycles = 8;
                break;
            // LD E, n
            case 0x1E:
                this.e = this.mmu.readByte(this.pc);
                this.pc = (this.pc + 1) & 0xFFFF;
                cycles = 8;
                break;
            // LD H, n
            case 0x26:
                this.h = this.mmu.readByte(this.pc);
                this.pc = (this.pc + 1) & 0xFFFF;
                cycles = 8;
                break;
            // LD L, n
            case 0x2E:
                this.l = this.mmu.readByte(this.pc);
                this.pc = (this.pc + 1) & 0xFFFF;
                cycles = 8;
                break;
            // LD (HL), n
            case 0x36:
                this.mmu.writeByte(this.hl, this.mmu.readByte(this.pc));
                this.pc = (this.pc + 1) & 0xFFFF;
                cycles = 12;
                break;
            // LD A, n
            case 0x3E:
                this.a = this.mmu.readByte(this.pc);
                this.pc = (this.pc + 1) & 0xFFFF;
                cycles = 8;
                break;

            // HALT
            case 0x76:
                this.halted = true;
                cycles = 4;
                break;

            // STOP
            case 0x10:
                this.pc = (this.pc + 1) & 0xFFFF; // Skip next byte (usually 0x00)
                // TODO: Implement proper STOP behavior (speed switch for CGB, screen off)
                // For now, treat as a long NOP or HALT
                // this.halted = true; 
                cycles = 4;
                break;

            // 8-bit Loads
            // LD B, r
            case 0x40: this.b = this.b; cycles = 4; break;
            case 0x41: this.b = this.c; cycles = 4; break;
            case 0x42: this.b = this.d; cycles = 4; break;
            case 0x43: this.b = this.e; cycles = 4; break;
            case 0x44: this.b = this.h; cycles = 4; break;
            case 0x45: this.b = this.l; cycles = 4; break;
            case 0x46: this.b = this.mmu.readByte(this.hl); cycles = 8; break;
            case 0x47: this.b = this.a; cycles = 4; break;

            // LD C, r
            case 0x48: this.c = this.b; cycles = 4; break;
            case 0x49: this.c = this.c; cycles = 4; break;
            case 0x4A: this.c = this.d; cycles = 4; break;
            case 0x4B: this.c = this.e; cycles = 4; break;
            case 0x4C: this.c = this.h; cycles = 4; break;
            case 0x4D: this.c = this.l; cycles = 4; break;
            case 0x4E: this.c = this.mmu.readByte(this.hl); cycles = 8; break;
            case 0x4F: this.c = this.a; cycles = 4; break;

            // LD D, r
            case 0x50: this.d = this.b; cycles = 4; break;
            case 0x51: this.d = this.c; cycles = 4; break;
            case 0x52: this.d = this.d; cycles = 4; break;
            case 0x53: this.d = this.e; cycles = 4; break;
            case 0x54: this.d = this.h; cycles = 4; break;
            case 0x55: this.d = this.l; cycles = 4; break;
            case 0x56: this.d = this.mmu.readByte(this.hl); cycles = 8; break;
            case 0x57: this.d = this.a; cycles = 4; break;

            // LD E, r
            case 0x58: this.e = this.b; cycles = 4; break;
            case 0x59: this.e = this.c; cycles = 4; break;
            case 0x5A: this.e = this.d; cycles = 4; break;
            case 0x5B: this.e = this.e; cycles = 4; break;
            case 0x5C: this.e = this.h; cycles = 4; break;
            case 0x5D: this.e = this.l; cycles = 4; break;
            case 0x5E: this.e = this.mmu.readByte(this.hl); cycles = 8; break;
            case 0x5F: this.e = this.a; cycles = 4; break;

            // LD H, r
            case 0x60: this.h = this.b; cycles = 4; break;
            case 0x61: this.h = this.c; cycles = 4; break;
            case 0x62: this.h = this.d; cycles = 4; break;
            case 0x63: this.h = this.e; cycles = 4; break;
            case 0x64: this.h = this.h; cycles = 4; break;
            case 0x65: this.h = this.l; cycles = 4; break;
            case 0x66: this.h = this.mmu.readByte(this.hl); cycles = 8; break;
            case 0x67: this.h = this.a; cycles = 4; break;

            // LD L, r
            case 0x68: this.l = this.b; cycles = 4; break;
            case 0x69: this.l = this.c; cycles = 4; break;
            case 0x6A: this.l = this.d; cycles = 4; break;
            case 0x6B: this.l = this.e; cycles = 4; break;
            case 0x6C: this.l = this.h; cycles = 4; break;
            case 0x6D: this.l = this.l; cycles = 4; break;
            case 0x6E: this.l = this.mmu.readByte(this.hl); cycles = 8; break;
            case 0x6F: this.l = this.a; cycles = 4; break;

            // LD (HL), r
            case 0x70: this.mmu.writeByte(this.hl, this.b); cycles = 8; break;
            case 0x71: this.mmu.writeByte(this.hl, this.c); cycles = 8; break;
            case 0x72: this.mmu.writeByte(this.hl, this.d); cycles = 8; break;
            case 0x73: this.mmu.writeByte(this.hl, this.e); cycles = 8; break;
            case 0x74: this.mmu.writeByte(this.hl, this.h); cycles = 8; break;
            case 0x75: this.mmu.writeByte(this.hl, this.l); cycles = 8; break;
            // 0x76 is HALT
            case 0x77: this.mmu.writeByte(this.hl, this.a); cycles = 8; break;

            // LD A, r
            case 0x78: this.a = this.b; cycles = 4; break;
            case 0x79: this.a = this.c; cycles = 4; break;
            case 0x7A: this.a = this.d; cycles = 4; break;
            case 0x7B: this.a = this.e; cycles = 4; break;
            case 0x7C: this.a = this.h; cycles = 4; break;
            case 0x7D: this.a = this.l; cycles = 4; break;
            case 0x7E: this.a = this.mmu.readByte(this.hl); cycles = 8; break;
            case 0x7F: this.a = this.a; cycles = 4; break;

            // 16-bit Loads
            // LD BC, nn
            case 0x01:
                this.c = this.mmu.readByte(this.pc);
                this.b = this.mmu.readByte(this.pc + 1);
                this.pc = (this.pc + 2) & 0xFFFF;
                cycles = 12;
                break;
            // INC BC
            case 0x03:
                this.bc = (this.bc + 1) & 0xFFFF;
                cycles = 8;
                break;
            // ADD HL, BC
            case 0x09:
                {
                    const result = this.hl + this.bc;
                    this.subtract = false;
                    this.halfCarry = ((this.hl & 0x0FFF) + (this.bc & 0x0FFF)) > 0x0FFF;
                    this.carry = result > 0xFFFF;
                    this.hl = result & 0xFFFF;
                    cycles = 8;
                }
                break;
            // DEC BC
            case 0x0B:
                this.bc = (this.bc - 1) & 0xFFFF;
                cycles = 8;
                break;

            // LD DE, nn
            case 0x11:
                this.e = this.mmu.readByte(this.pc);
                this.d = this.mmu.readByte(this.pc + 1);
                this.pc = (this.pc + 2) & 0xFFFF;
                cycles = 12;
                break;
            // INC DE
            case 0x13:
                this.de = (this.de + 1) & 0xFFFF;
                cycles = 8;
                break;
            // ADD HL, DE
            case 0x19:
                {
                    const result = this.hl + this.de;
                    this.subtract = false;
                    this.halfCarry = ((this.hl & 0x0FFF) + (this.de & 0x0FFF)) > 0x0FFF;
                    this.carry = result > 0xFFFF;
                    this.hl = result & 0xFFFF;
                    cycles = 8;
                }
                break;
            // DEC DE
            case 0x1B:
                this.de = (this.de - 1) & 0xFFFF;
                cycles = 8;
                break;

            // LD HL, nn
            case 0x21:
                this.l = this.mmu.readByte(this.pc);
                this.h = this.mmu.readByte(this.pc + 1);
                this.pc = (this.pc + 2) & 0xFFFF;
                cycles = 12;
                break;
            // INC HL
            case 0x23:
                this.hl = (this.hl + 1) & 0xFFFF;
                cycles = 8;
                break;
            // ADD HL, HL
            case 0x29:
                {
                    const result = this.hl + this.hl;
                    this.subtract = false;
                    this.halfCarry = ((this.hl & 0x0FFF) + (this.hl & 0x0FFF)) > 0x0FFF;
                    this.carry = result > 0xFFFF;
                    this.hl = result & 0xFFFF;
                    cycles = 8;
                }
                break;
            // DEC HL
            case 0x2B:
                this.hl = (this.hl - 1) & 0xFFFF;
                cycles = 8;
                break;

            // LD SP, nn
            case 0x31:
                this.sp = this.mmu.readWord(this.pc);
                this.pc = (this.pc + 2) & 0xFFFF;
                cycles = 12;
                break;
            // INC SP
            case 0x33:
                this.sp = (this.sp + 1) & 0xFFFF;
                cycles = 8;
                break;
            // ADD HL, SP
            case 0x39:
                {
                    const result = this.hl + this.sp;
                    this.subtract = false;
                    this.halfCarry = ((this.hl & 0x0FFF) + (this.sp & 0x0FFF)) > 0x0FFF;
                    this.carry = result > 0xFFFF;
                    this.hl = result & 0xFFFF;
                    cycles = 8;
                }
                break;
            // DEC SP
            case 0x3B:
                this.sp = (this.sp - 1) & 0xFFFF;
                cycles = 8;
                break;

            // LD (BC), A
            case 0x02:
                this.mmu.writeByte(this.bc, this.a);
                cycles = 8;
                break;
            // LD (DE), A
            case 0x12:
                this.mmu.writeByte(this.de, this.a);
                cycles = 8;
                break;
            // LD (HL+), A (LDI)
            case 0x22:
                this.mmu.writeByte(this.hl, this.a);
                this.hl = (this.hl + 1) & 0xFFFF;
                cycles = 8;
                break;
            // LD (HL-), A (LDD)
            case 0x32:
                this.mmu.writeByte(this.hl, this.a);
                this.hl = (this.hl - 1) & 0xFFFF;
                cycles = 8;
                break;

            // LD A, (BC)
            case 0x0A:
                this.a = this.mmu.readByte(this.bc);
                cycles = 8;
                break;
            // LD A, (DE)
            case 0x1A:
                this.a = this.mmu.readByte(this.de);
                cycles = 8;
                break;
            // LD A, (HL+) (LDI)
            case 0x2A:
                this.a = this.mmu.readByte(this.hl);
                this.hl = (this.hl + 1) & 0xFFFF;
                cycles = 8;
                break;
            // LD A, (HL-) (LDD)
            case 0x3A:
                this.a = this.mmu.readByte(this.hl);
                this.hl = (this.hl - 1) & 0xFFFF;
                cycles = 8;
                break;

            // LD (C), A (LD ($FF00+C), A)
            case 0xE2:
                this.mmu.writeByte(0xFF00 + this.c, this.a);
                cycles = 8;
                break;
            // LD A, (C)
            case 0xF2:
                this.a = this.mmu.readByte(0xFF00 + this.c);
                cycles = 8;
                break;

            // LD (nn), A
            case 0xEA:
                this.mmu.writeByte(this.mmu.readWord(this.pc), this.a);
                this.pc = (this.pc + 2) & 0xFFFF;
                cycles = 16;
                break;
            // LD A, (nn)
            case 0xFA:
                this.a = this.mmu.readByte(this.mmu.readWord(this.pc));
                this.pc = (this.pc + 2) & 0xFFFF;
                cycles = 16;
                break;

            // RLCA
            case 0x07:
                this.carry = (this.a & 0x80) !== 0;
                this.a = ((this.a << 1) | (this.carry ? 1 : 0)) & 0xFF;
                this.zero = false;
                this.subtract = false;
                this.halfCarry = false;
                cycles = 4;
                break;
            // RRCA
            case 0x0F:
                this.carry = (this.a & 0x01) !== 0;
                this.a = ((this.a >> 1) | (this.carry ? 0x80 : 0)) & 0xFF;
                this.zero = false;
                this.subtract = false;
                this.halfCarry = false;
                cycles = 4;
                break;
            // RLA
            case 0x17: {
                const oldCarry = this.carry ? 1 : 0;
                this.carry = (this.a & 0x80) !== 0;
                this.a = ((this.a << 1) | oldCarry) & 0xFF;
                this.zero = false;
                this.subtract = false;
                this.halfCarry = false;
                cycles = 4;
                break;
            }
            // RRA
            case 0x1F: {
                const oldCarry = this.carry ? 0x80 : 0;
                this.carry = (this.a & 0x01) !== 0;
                this.a = ((this.a >> 1) | oldCarry) & 0xFF;
                this.zero = false;
                this.subtract = false;
                this.halfCarry = false;
                cycles = 4;
                break;
            }

            // XOR A (Common for clearing A)
            case 0xAF:
                this.a = 0;
                this.zero = true;
                this.subtract = false;
                this.halfCarry = false;
                this.carry = false;
                cycles = 4;
                break;

            // JP nn
            case 0xC3:
                this.pc = this.mmu.readWord(this.pc);
                cycles = 16;
                break;

            // JR n (Relative Jump)
            case 0x18:
                let offset = this.mmu.readByte(this.pc);
                if (offset > 127) offset = -((~offset + 1) & 0xFF);
                this.pc = (this.pc + 1 + offset) & 0xFFFF;
                cycles = 12;
                break;

            // INC/DEC Registers
            // INC B
            case 0x04:
                this.b = (this.b + 1) & 0xFF;
                this.zero = this.b === 0;
                this.subtract = false;
                this.halfCarry = (this.b & 0x0F) === 0;
                cycles = 4;
                break;
            // DEC B
            case 0x05:
                this.b = (this.b - 1) & 0xFF;
                this.zero = this.b === 0;
                this.subtract = true;
                this.halfCarry = (this.b & 0x0F) === 0x0F;
                cycles = 4;
                break;
            // INC C
            case 0x0C:
                this.c = (this.c + 1) & 0xFF;
                this.zero = this.c === 0;
                this.subtract = false;
                this.halfCarry = (this.c & 0x0F) === 0;
                cycles = 4;
                break;
            // DEC C
            case 0x0D:
                this.c = (this.c - 1) & 0xFF;
                this.zero = this.c === 0;
                this.subtract = true;
                this.halfCarry = (this.c & 0x0F) === 0x0F;
                cycles = 4;
                break;
            // INC D
            case 0x14:
                this.d = (this.d + 1) & 0xFF;
                this.zero = this.d === 0;
                this.subtract = false;
                this.halfCarry = (this.d & 0x0F) === 0;
                cycles = 4;
                break;
            // DEC D
            case 0x15:
                this.d = (this.d - 1) & 0xFF;
                this.zero = this.d === 0;
                this.subtract = true;
                this.halfCarry = (this.d & 0x0F) === 0x0F;
                cycles = 4;
                break;
            // INC E
            case 0x1C:
                this.e = (this.e + 1) & 0xFF;
                this.zero = this.e === 0;
                this.subtract = false;
                this.halfCarry = (this.e & 0x0F) === 0;
                cycles = 4;
                break;
            // DEC E
            case 0x1D:
                this.e = (this.e - 1) & 0xFF;
                this.zero = this.e === 0;
                this.subtract = true;
                this.halfCarry = (this.e & 0x0F) === 0x0F;
                cycles = 4;
                break;
            // INC H
            case 0x24:
                this.h = (this.h + 1) & 0xFF;
                this.zero = this.h === 0;
                this.subtract = false;
                this.halfCarry = (this.h & 0x0F) === 0;
                cycles = 4;
                break;
            // DEC H
            case 0x25:
                this.h = (this.h - 1) & 0xFF;
                this.zero = this.h === 0;
                this.subtract = true;
                this.halfCarry = (this.h & 0x0F) === 0x0F;
                cycles = 4;
                break;
            // INC L
            case 0x2C:
                this.l = (this.l + 1) & 0xFF;
                this.zero = this.l === 0;
                this.subtract = false;
                this.halfCarry = (this.l & 0x0F) === 0;
                cycles = 4;
                break;
            // DEC L
            case 0x2D:
                this.l = (this.l - 1) & 0xFF;
                this.zero = this.l === 0;
                this.subtract = true;
                this.halfCarry = (this.l & 0x0F) === 0x0F;
                cycles = 4;
                break;
            // INC (HL)
            case 0x34:
                {
                    let val = this.mmu.readByte(this.hl);
                    val = (val + 1) & 0xFF;
                    this.mmu.writeByte(this.hl, val);
                    this.zero = val === 0;
                    this.subtract = false;
                    this.halfCarry = (val & 0x0F) === 0;
                    cycles = 12;
                }
                break;
            // DEC (HL)
            case 0x35:
                {
                    let val = this.mmu.readByte(this.hl);
                    val = (val - 1) & 0xFF;
                    this.mmu.writeByte(this.hl, val);
                    this.zero = val === 0;
                    this.subtract = true;
                    this.halfCarry = (val & 0x0F) === 0x0F;
                    cycles = 12;
                }
                break;
            // INC A
            case 0x3C:
                this.a = (this.a + 1) & 0xFF;
                this.zero = this.a === 0;
                this.subtract = false;
                this.halfCarry = (this.a & 0x0F) === 0;
                cycles = 4;
                break;
            // DEC A
            case 0x3D:
                this.a = (this.a - 1) & 0xFF;
                this.zero = this.a === 0;
                this.subtract = true;
                this.halfCarry = (this.a & 0x0F) === 0x0F;
                cycles = 4;
                break;

            // ALU Operations (ADD, SUB, AND, OR, XOR, CP)
            // 0x80 - 0xBF
            case 0x80: this.executeAlu(0, this.b); cycles = 4; break; // ADD A, B
            case 0x81: this.executeAlu(0, this.c); cycles = 4; break; // ADD A, C
            case 0x82: this.executeAlu(0, this.d); cycles = 4; break; // ADD A, D
            case 0x83: this.executeAlu(0, this.e); cycles = 4; break; // ADD A, E
            case 0x84: this.executeAlu(0, this.h); cycles = 4; break; // ADD A, H
            case 0x85: this.executeAlu(0, this.l); cycles = 4; break; // ADD A, L
            case 0x86: this.executeAlu(0, this.mmu.readByte(this.hl)); cycles = 8; break; // ADD A, (HL)
            case 0x87: this.executeAlu(0, this.a); cycles = 4; break; // ADD A, A

            case 0x88: this.executeAlu(1, this.b); cycles = 4; break; // ADC A, B
            case 0x89: this.executeAlu(1, this.c); cycles = 4; break; // ADC A, C
            case 0x8A: this.executeAlu(1, this.d); cycles = 4; break; // ADC A, D
            case 0x8B: this.executeAlu(1, this.e); cycles = 4; break; // ADC A, E
            case 0x8C: this.executeAlu(1, this.h); cycles = 4; break; // ADC A, H
            case 0x8D: this.executeAlu(1, this.l); cycles = 4; break; // ADC A, L
            case 0x8E: this.executeAlu(1, this.mmu.readByte(this.hl)); cycles = 8; break; // ADC A, (HL)
            case 0x8F: this.executeAlu(1, this.a); cycles = 4; break; // ADC A, A

            case 0x90: this.executeAlu(2, this.b); cycles = 4; break; // SUB A, B
            case 0x91: this.executeAlu(2, this.c); cycles = 4; break; // SUB A, C
            case 0x92: this.executeAlu(2, this.d); cycles = 4; break; // SUB A, D
            case 0x93: this.executeAlu(2, this.e); cycles = 4; break; // SUB A, E
            case 0x94: this.executeAlu(2, this.h); cycles = 4; break; // SUB A, H
            case 0x95: this.executeAlu(2, this.l); cycles = 4; break; // SUB A, L
            case 0x96: this.executeAlu(2, this.mmu.readByte(this.hl)); cycles = 8; break; // SUB A, (HL)
            case 0x97: this.executeAlu(2, this.a); cycles = 4; break; // SUB A, A

            case 0x98: this.executeAlu(3, this.b); cycles = 4; break; // SBC A, B
            case 0x99: this.executeAlu(3, this.c); cycles = 4; break; // SBC A, C
            case 0x9A: this.executeAlu(3, this.d); cycles = 4; break; // SBC A, D
            case 0x9B: this.executeAlu(3, this.e); cycles = 4; break; // SBC A, E
            case 0x9C: this.executeAlu(3, this.h); cycles = 4; break; // SBC A, H
            case 0x9D: this.executeAlu(3, this.l); cycles = 4; break; // SBC A, L
            case 0x9E: this.executeAlu(3, this.mmu.readByte(this.hl)); cycles = 8; break; // SBC A, (HL)
            case 0x9F: this.executeAlu(3, this.a); cycles = 4; break; // SBC A, A

            case 0xA0: this.executeAlu(4, this.b); cycles = 4; break; // AND A, B
            case 0xA1: this.executeAlu(4, this.c); cycles = 4; break; // AND A, C
            case 0xA2: this.executeAlu(4, this.d); cycles = 4; break; // AND A, D
            case 0xA3: this.executeAlu(4, this.e); cycles = 4; break; // AND A, E
            case 0xA4: this.executeAlu(4, this.h); cycles = 4; break; // AND A, H
            case 0xA5: this.executeAlu(4, this.l); cycles = 4; break; // AND A, L
            case 0xA6: this.executeAlu(4, this.mmu.readByte(this.hl)); cycles = 8; break; // AND A, (HL)
            case 0xA7: this.executeAlu(4, this.a); cycles = 4; break; // AND A, A

            case 0xA8: this.executeAlu(5, this.b); cycles = 4; break; // XOR A, B
            case 0xA9: this.executeAlu(5, this.c); cycles = 4; break; // XOR A, C
            case 0xAA: this.executeAlu(5, this.d); cycles = 4; break; // XOR A, D
            case 0xAB: this.executeAlu(5, this.e); cycles = 4; break; // XOR A, E
            case 0xAC: this.executeAlu(5, this.h); cycles = 4; break; // XOR A, H
            case 0xAD: this.executeAlu(5, this.l); cycles = 4; break; // XOR A, L
            case 0xAE: this.executeAlu(5, this.mmu.readByte(this.hl)); cycles = 8; break; // XOR A, (HL)
            case 0xAF: this.executeAlu(5, this.a); cycles = 4; break; // XOR A, A

            case 0xB0: this.executeAlu(6, this.b); cycles = 4; break; // OR A, B
            case 0xB1: this.executeAlu(6, this.c); cycles = 4; break; // OR A, C
            case 0xB2: this.executeAlu(6, this.d); cycles = 4; break; // OR A, D
            case 0xB3: this.executeAlu(6, this.e); cycles = 4; break; // OR A, E
            case 0xB4: this.executeAlu(6, this.h); cycles = 4; break; // OR A, H
            case 0xB5: this.executeAlu(6, this.l); cycles = 4; break; // OR A, L
            case 0xB6: this.executeAlu(6, this.mmu.readByte(this.hl)); cycles = 8; break; // OR A, (HL)
            case 0xB7: this.executeAlu(6, this.a); cycles = 4; break; // OR A, A

            case 0xB8: this.executeAlu(7, this.b); cycles = 4; break; // CP A, B
            case 0xB9: this.executeAlu(7, this.c); cycles = 4; break; // CP A, C
            case 0xBA: this.executeAlu(7, this.d); cycles = 4; break; // CP A, D
            case 0xBB: this.executeAlu(7, this.e); cycles = 4; break; // CP A, E
            case 0xBC: this.executeAlu(7, this.h); cycles = 4; break; // CP A, H
            case 0xBD: this.executeAlu(7, this.l); cycles = 4; break; // CP A, L
            case 0xBE: this.executeAlu(7, this.mmu.readByte(this.hl)); cycles = 8; break; // CP A, (HL)
            case 0xBF: this.executeAlu(7, this.a); cycles = 4; break; // CP A, A

            // ALU Immediate
            case 0xC6: this.executeAlu(0, this.mmu.readByte(this.pc)); this.pc = (this.pc + 1) & 0xFFFF; cycles = 8; break; // ADD A, n
            case 0xCE: this.executeAlu(1, this.mmu.readByte(this.pc)); this.pc = (this.pc + 1) & 0xFFFF; cycles = 8; break; // ADC A, n
            case 0xD6: this.executeAlu(2, this.mmu.readByte(this.pc)); this.pc = (this.pc + 1) & 0xFFFF; cycles = 8; break; // SUB A, n
            case 0xDE: this.executeAlu(3, this.mmu.readByte(this.pc)); this.pc = (this.pc + 1) & 0xFFFF; cycles = 8; break; // SBC A, n
            case 0xE6: this.executeAlu(4, this.mmu.readByte(this.pc)); this.pc = (this.pc + 1) & 0xFFFF; cycles = 8; break; // AND A, n
            case 0xEE: this.executeAlu(5, this.mmu.readByte(this.pc)); this.pc = (this.pc + 1) & 0xFFFF; cycles = 8; break; // XOR A, n
            case 0xF6: this.executeAlu(6, this.mmu.readByte(this.pc)); this.pc = (this.pc + 1) & 0xFFFF; cycles = 8; break; // OR A, n
            case 0xFE: this.executeAlu(7, this.mmu.readByte(this.pc)); this.pc = (this.pc + 1) & 0xFFFF; cycles = 8; break; // CP A, n

            // DAA (Decimal Adjust Accumulator)
            case 0x27: {
                let correction = 0;
                if (this.halfCarry || (!this.subtract && (this.a & 0x0F) > 9)) {
                    correction |= 0x06;
                }
                if (this.carry || (!this.subtract && this.a > 0x99)) {
                    correction |= 0x60;
                    this.carry = true;
                }

                if (this.subtract) {
                    this.a = (this.a - correction) & 0xFF;
                } else {
                    this.a = (this.a + correction) & 0xFF;
                }

                this.zero = this.a === 0;
                this.halfCarry = false;
                cycles = 4;
                break;
            }

            // CPL (Complement A)
            case 0x2F:
                this.a = (~this.a) & 0xFF;
                this.subtract = true;
                this.halfCarry = true;
                cycles = 4;
                break;

            // CCF (Complement Carry Flag)
            case 0x3F:
                this.subtract = false;
                this.halfCarry = false;
                this.carry = !this.carry;
                cycles = 4;
                break;

            // SCF (Set Carry Flag)
            case 0x37:
                this.subtract = false;
                this.halfCarry = false;
                this.carry = true;
                cycles = 4;
                break;

            // PUSH BC
            case 0xC5:
                this.sp = (this.sp - 2) & 0xFFFF;
                this.mmu.writeWord(this.sp, this.bc);
                cycles = 16;
                break;
            // PUSH DE
            case 0xD5:
                this.sp = (this.sp - 2) & 0xFFFF;
                this.mmu.writeWord(this.sp, this.de);
                cycles = 16;
                break;
            // PUSH HL
            case 0xE5:
                this.sp = (this.sp - 2) & 0xFFFF;
                this.mmu.writeWord(this.sp, this.hl);
                cycles = 16;
                break;
            // PUSH AF
            case 0xF5:
                this.sp = (this.sp - 2) & 0xFFFF;
                this.mmu.writeWord(this.sp, this.af);
                cycles = 16;
                break;

            // POP BC
            case 0xC1:
                this.bc = this.mmu.readWord(this.sp);
                this.sp = (this.sp + 2) & 0xFFFF;
                cycles = 12;
                break;
            // POP DE
            case 0xD1:
                this.de = this.mmu.readWord(this.sp);
                this.sp = (this.sp + 2) & 0xFFFF;
                cycles = 12;
                break;
            // POP HL
            case 0xE1:
                this.hl = this.mmu.readWord(this.sp);
                this.sp = (this.sp + 2) & 0xFFFF;
                cycles = 12;
                break;
            // POP AF
            case 0xF1:
                this.af = this.mmu.readWord(this.sp);
                // Lower 4 bits of F are always 0
                this.f &= 0xF0;
                this.sp = (this.sp + 2) & 0xFFFF;
                cycles = 12;
                break;

            // CALL nn
            case 0xCD: {
                const dest = this.mmu.readWord(this.pc);
                this.pc = (this.pc + 2) & 0xFFFF;
                this.sp = (this.sp - 2) & 0xFFFF;
                this.mmu.writeWord(this.sp, this.pc);
                this.pc = dest;
                cycles = 24;
                break;
            }
            // RET
            case 0xC9:
                this.pc = this.mmu.readWord(this.sp);
                this.sp = (this.sp + 2) & 0xFFFF;
                cycles = 16;
                break;
            // RET NZ
            case 0xC0:
                if (!this.zero) {
                    this.pc = this.mmu.readWord(this.sp);
                    this.sp = (this.sp + 2) & 0xFFFF;
                    cycles = 20;
                } else {
                    cycles = 8;
                }
                break;
            // RET Z
            case 0xC8:
                if (this.zero) {
                    this.pc = this.mmu.readWord(this.sp);
                    this.sp = (this.sp + 2) & 0xFFFF;
                    cycles = 20;
                } else {
                    cycles = 8;
                }
                break;
            // RET NC
            case 0xD0:
                if (!this.carry) {
                    this.pc = this.mmu.readWord(this.sp);
                    this.sp = (this.sp + 2) & 0xFFFF;
                    cycles = 20;
                } else {
                    cycles = 8;
                }
                break;
            // RET C
            case 0xD8:
                if (this.carry) {
                    this.pc = this.mmu.readWord(this.sp);
                    this.sp = (this.sp + 2) & 0xFFFF;
                    cycles = 20;
                } else {
                    cycles = 8;
                }
                break;
            // RETI
            case 0xD9:
                this.pc = this.mmu.readWord(this.sp);
                this.sp = (this.sp + 2) & 0xFFFF;
                this.ime = true;
                cycles = 16;
                break;

            // JP NZ, nn
            case 0xC2:
                if (!this.zero) {
                    this.pc = this.mmu.readWord(this.pc);
                    cycles = 16;
                } else {
                    this.pc = (this.pc + 2) & 0xFFFF;
                    cycles = 12;
                }
                break;
            // JP Z, nn
            case 0xCA:
                if (this.zero) {
                    this.pc = this.mmu.readWord(this.pc);
                    cycles = 16;
                } else {
                    this.pc = (this.pc + 2) & 0xFFFF;
                    cycles = 12;
                }
                break;
            // JP NC, nn
            case 0xD2:
                if (!this.carry) {
                    this.pc = this.mmu.readWord(this.pc);
                    cycles = 16;
                } else {
                    this.pc = (this.pc + 2) & 0xFFFF;
                    cycles = 12;
                }
                break;
            // JP C, nn
            case 0xDA:
                if (this.carry) {
                    this.pc = this.mmu.readWord(this.pc);
                    cycles = 16;
                } else {
                    this.pc = (this.pc + 2) & 0xFFFF;
                    cycles = 12;
                }
                break;
            // JP (HL)
            case 0xE9:
                this.pc = this.hl;
                cycles = 4;
                break;

            // CALL NZ, nn
            case 0xC4:
                if (!this.zero) {
                    const dest = this.mmu.readWord(this.pc);
                    this.pc = (this.pc + 2) & 0xFFFF;
                    this.sp = (this.sp - 2) & 0xFFFF;
                    this.mmu.writeWord(this.sp, this.pc);
                    this.pc = dest;
                    cycles = 24;
                } else {
                    this.pc = (this.pc + 2) & 0xFFFF;
                    cycles = 12;
                }
                break;
            // CALL Z, nn
            case 0xCC:
                if (this.zero) {
                    const dest = this.mmu.readWord(this.pc);
                    this.pc = (this.pc + 2) & 0xFFFF;
                    this.sp = (this.sp - 2) & 0xFFFF;
                    this.mmu.writeWord(this.sp, this.pc);
                    this.pc = dest;
                    cycles = 24;
                } else {
                    this.pc = (this.pc + 2) & 0xFFFF;
                    cycles = 12;
                }
                break;
            // CALL NC, nn
            case 0xD4:
                if (!this.carry) {
                    const dest = this.mmu.readWord(this.pc);
                    this.pc = (this.pc + 2) & 0xFFFF;
                    this.sp = (this.sp - 2) & 0xFFFF;
                    this.mmu.writeWord(this.sp, this.pc);
                    this.pc = dest;
                    cycles = 24;
                } else {
                    this.pc = (this.pc + 2) & 0xFFFF;
                    cycles = 12;
                }
                break;
            // CALL C, nn
            case 0xDC:
                if (this.carry) {
                    const dest = this.mmu.readWord(this.pc);
                    this.pc = (this.pc + 2) & 0xFFFF;
                    this.sp = (this.sp - 2) & 0xFFFF;
                    this.mmu.writeWord(this.sp, this.pc);
                    this.pc = dest;
                    cycles = 24;
                } else {
                    this.pc = (this.pc + 2) & 0xFFFF;
                    cycles = 12;
                }
                break;

            // RST
            case 0xC7: this.rst(0x00); cycles = 16; break;
            case 0xCF: this.rst(0x08); cycles = 16; break;
            case 0xD7: this.rst(0x10); cycles = 16; break;
            case 0xDF: this.rst(0x18); cycles = 16; break;
            case 0xE7: this.rst(0x20); cycles = 16; break;
            case 0xEF: this.rst(0x28); cycles = 16; break;
            case 0xF7: this.rst(0x30); cycles = 16; break;
            case 0xFF: this.rst(0x38); cycles = 16; break;

            // JR NZ, n
            case 0x20:
                if (!this.zero) {
                    let offset = this.mmu.readByte(this.pc);
                    if (offset > 127) offset = -((~offset + 1) & 0xFF);
                    this.pc = (this.pc + 1 + offset) & 0xFFFF;
                    cycles = 12;
                } else {
                    this.pc = (this.pc + 1) & 0xFFFF;
                    cycles = 8;
                }
                break;
            // JR Z, n
            case 0x28:
                if (this.zero) {
                    let offset = this.mmu.readByte(this.pc);
                    if (offset > 127) offset = -((~offset + 1) & 0xFF);
                    this.pc = (this.pc + 1 + offset) & 0xFFFF;
                    cycles = 12;
                } else {
                    this.pc = (this.pc + 1) & 0xFFFF;
                    cycles = 8;
                }
                break;
            // JR NC, n
            case 0x30:
                if (!this.carry) {
                    let offset = this.mmu.readByte(this.pc);
                    if (offset > 127) offset = -((~offset + 1) & 0xFF);
                    this.pc = (this.pc + 1 + offset) & 0xFFFF;
                    cycles = 12;
                } else {
                    this.pc = (this.pc + 1) & 0xFFFF;
                    cycles = 8;
                }
                break;
            // JR C, n
            case 0x38:
                if (this.carry) {
                    let offset = this.mmu.readByte(this.pc);
                    if (offset > 127) offset = -((~offset + 1) & 0xFF);
                    this.pc = (this.pc + 1 + offset) & 0xFFFF;
                    cycles = 12;
                } else {
                    this.pc = (this.pc + 1) & 0xFFFF;
                    cycles = 8;
                }
                break;

            // TODO: Add more instructions

            // CB Prefix (Extended Instructions)
            case 0xCB:
                cycles = this.stepCB();
                break;

            // LDH (n), A  (LD ($FF00+n), A)
            case 0xE0:
                this.mmu.writeByte(0xFF00 + this.mmu.readByte(this.pc), this.a);
                this.pc = (this.pc + 1) & 0xFFFF;
                cycles = 12;
                break;
            // ADD SP, n
            case 0xE8:
                {
                    const offset = this.mmu.readByte(this.pc);
                    this.pc = (this.pc + 1) & 0xFFFF;
                    const signedOffset = offset > 127 ? offset - 256 : offset;
                    const result = this.sp + signedOffset;
                    this.zero = false;
                    this.subtract = false;
                    this.halfCarry = ((this.sp & 0x0F) + (offset & 0x0F)) > 0x0F;
                    this.carry = ((this.sp & 0xFF) + (offset & 0xFF)) > 0xFF;
                    this.sp = result & 0xFFFF;
                    cycles = 16;
                }
                break;

            // LDH A, (n)
            case 0xF0:
                this.a = this.mmu.readByte(0xFF00 + this.mmu.readByte(this.pc));
                this.pc = (this.pc + 1) & 0xFFFF;
                cycles = 12;
                break;
            // LD HL, SP+n
            case 0xF8:
                {
                    const offset = this.mmu.readByte(this.pc);
                    this.pc = (this.pc + 1) & 0xFFFF;
                    const signedOffset = offset > 127 ? offset - 256 : offset;
                    const result = this.sp + signedOffset;
                    this.zero = false;
                    this.subtract = false;
                    this.halfCarry = ((this.sp & 0x0F) + (offset & 0x0F)) > 0x0F;
                    this.carry = ((this.sp & 0xFF) + (offset & 0xFF)) > 0xFF;
                    this.hl = result & 0xFFFF;
                    cycles = 12;
                }
                break;
            // LD SP, HL
            case 0xF9:
                this.sp = this.hl;
                cycles = 8;
                break;

            // DI (Disable Interrupts)
            case 0xF3:
                this.ime = false;
                cycles = 4;
                break;
            // EI (Enable Interrupts)
            case 0xFB:
                this.ime = true; // Should be delayed by one instruction, but immediate is fine for now
                cycles = 4;
                break;

            default:
                console.warn(`Unknown Opcode: 0x${opcode.toString(16).toUpperCase()} at PC: 0x${(this.pc - 1).toString(16).toUpperCase()}`);
                cycles = 4;
                break;
        }

        return cycles;
    }

    stepCB() {
        const opcode = this.mmu.readByte(this.pc);
        this.pc = (this.pc + 1) & 0xFFFF;
        let cycles = 8;

        const reg = opcode & 0x07;
        const bit = (opcode >> 3) & 0x07;

        let val = 0;
        // Read value
        switch (reg) {
            case 0: val = this.b; break;
            case 1: val = this.c; break;
            case 2: val = this.d; break;
            case 3: val = this.e; break;
            case 4: val = this.h; break;
            case 5: val = this.l; break;
            case 6: val = this.mmu.readByte(this.hl); cycles = 16; break; // (HL) takes longer
            case 7: val = this.a; break;
        }

        // Execute
        if ((opcode & 0xC0) === 0x00) { // Rotate / Shift
            // 0x00 - 0x3F
            const op = (opcode >> 3) & 0x07;
            switch (op) {
                case 0: // RLC n
                    this.carry = (val & 0x80) !== 0;
                    val = ((val << 1) | (this.carry ? 1 : 0)) & 0xFF;
                    this.zero = val === 0;
                    this.subtract = false;
                    this.halfCarry = false;
                    break;
                case 1: // RRC n
                    this.carry = (val & 0x01) !== 0;
                    val = ((val >> 1) | (this.carry ? 0x80 : 0)) & 0xFF;
                    this.zero = val === 0;
                    this.subtract = false;
                    this.halfCarry = false;
                    break;
                case 2: // RL n
                    const oldCarry = this.carry ? 1 : 0;
                    this.carry = (val & 0x80) !== 0;
                    val = ((val << 1) | oldCarry) & 0xFF;
                    this.zero = val === 0;
                    this.subtract = false;
                    this.halfCarry = false;
                    break;
                case 3: // RR n
                    const oldCarry2 = this.carry ? 0x80 : 0;
                    this.carry = (val & 0x01) !== 0;
                    val = ((val >> 1) | oldCarry2) & 0xFF;
                    this.zero = val === 0;
                    this.subtract = false;
                    this.halfCarry = false;
                    break;
                case 4: // SLA n
                    this.carry = (val & 0x80) !== 0;
                    val = (val << 1) & 0xFF;
                    this.zero = val === 0;
                    this.subtract = false;
                    this.halfCarry = false;
                    break;
                case 5: // SRA n
                    this.carry = (val & 0x01) !== 0;
                    val = (val >> 1) | (val & 0x80); // MSB unchanged
                    this.zero = val === 0;
                    this.subtract = false;
                    this.halfCarry = false;
                    break;
                case 6: // SWAP n
                    val = ((val & 0x0F) << 4) | ((val & 0xF0) >> 4);
                    this.zero = val === 0;
                    this.subtract = false;
                    this.halfCarry = false;
                    this.carry = false;
                    break;
                case 7: // SRL n
                    this.carry = (val & 0x01) !== 0;
                    val = (val >> 1) & 0xFF;
                    this.zero = val === 0;
                    this.subtract = false;
                    this.halfCarry = false;
                    break;
            }
        } else if ((opcode & 0xC0) === 0x40) { // BIT b, n
            if (reg === 6) cycles = 12; // BIT (HL) is 12 cycles
            this.zero = (val & (1 << bit)) === 0;
            this.subtract = false;
            this.halfCarry = true;
            // val is not written back for BIT
            return cycles;
        } else if ((opcode & 0xC0) === 0x80) { // RES b, n
            val &= ~(1 << bit);
        } else if ((opcode & 0xC0) === 0xC0) { // SET b, n
            val |= (1 << bit);
        }

        // Write value back
        switch (reg) {
            case 0: this.b = val; break;
            case 1: this.c = val; break;
            case 2: this.d = val; break;
            case 3: this.e = val; break;
            case 4: this.h = val; break;
            case 5: this.l = val; break;
            case 6: this.mmu.writeByte(this.hl, val); break;
            case 7: this.a = val; break;
        }

        return cycles;
    }

    checkInterrupts() {
        if (this.ie & this.if & 0x1F) {
            this.halted = false;
        }

        if (!this.ime || this.ie === 0 || this.if === 0) return;

        for (let i = 0; i < 5; i++) {
            if ((this.ie & (1 << i)) && (this.if & (1 << i))) {
                // Service Interrupt
                this.ime = false;
                this.if &= ~(1 << i); // Clear flag

                // Push PC
                this.sp = (this.sp - 2) & 0xFFFF;
                this.mmu.writeWord(this.sp, this.pc);

                // Jump to vector
                switch (i) {
                    case 0: this.pc = 0x40; break; // VBlank
                    case 1: this.pc = 0x48; break; // LCD STAT
                    case 2: this.pc = 0x50; break; // Timer
                    case 3: this.pc = 0x58; break; // Serial
                    case 4: this.pc = 0x60; break; // Joypad
                }

                return; // Service one interrupt per step
            }
        }
    }

    rst(addr) {
        this.sp = (this.sp - 2) & 0xFFFF;
        this.mmu.writeWord(this.sp, this.pc);
        this.pc = addr;
    }

    executeAlu(op, val) {
        switch (op) {
            case 0: // ADD
                {
                    const res = this.a + val;
                    this.zero = (res & 0xFF) === 0;
                    this.subtract = false;
                    this.halfCarry = (this.a & 0xF) + (val & 0xF) > 0xF;
                    this.carry = res > 0xFF;
                    this.a = res & 0xFF;
                }
                break;
            case 1: // ADC
                {
                    const cy = this.carry ? 1 : 0;
                    const res = this.a + val + cy;
                    this.zero = (res & 0xFF) === 0;
                    this.subtract = false;
                    this.halfCarry = (this.a & 0xF) + (val & 0xF) + cy > 0xF;
                    this.carry = res > 0xFF;
                    this.a = res & 0xFF;
                }
                break;
            case 2: // SUB
                {
                    const res = this.a - val;
                    this.zero = (res & 0xFF) === 0;
                    this.subtract = true;
                    this.halfCarry = (this.a & 0xF) < (val & 0xF);
                    this.carry = this.a < val;
                    this.a = res & 0xFF;
                }
                break;
            case 3: // SBC
                {
                    const cy = this.carry ? 1 : 0;
                    const res = this.a - val - cy;
                    this.zero = (res & 0xFF) === 0;
                    this.subtract = true;
                    this.halfCarry = (this.a & 0xF) < ((val & 0xF) + cy);
                    this.carry = res < 0;
                    this.a = res & 0xFF;
                }
                break;
            case 4: // AND
                this.a &= val;
                this.zero = this.a === 0;
                this.subtract = false;
                this.halfCarry = true;
                this.carry = false;
                break;
            case 5: // XOR
                this.a ^= val;
                this.zero = this.a === 0;
                this.subtract = false;
                this.halfCarry = false;
                this.carry = false;
                break;
            case 6: // OR
                this.a |= val;
                this.zero = this.a === 0;
                this.subtract = false;
                this.halfCarry = false;
                this.carry = false;
                break;
            case 7: // CP
                {
                    const res = this.a - val;
                    this.zero = (res & 0xFF) === 0;
                    this.subtract = true;
                    this.halfCarry = (this.a & 0xF) < (val & 0xF);
                    this.carry = this.a < val;
                }
                break;
        }
    }
}
