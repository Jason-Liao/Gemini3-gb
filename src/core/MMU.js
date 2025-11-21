export class MMU {
    constructor(gameboy) {
        this.gameboy = gameboy;
        this.rom = new Uint8Array(32768); // 32KB default
        this.wram = new Uint8Array(8192); // 8KB Working RAM
        this.hram = new Uint8Array(127);  // High RAM
        this.zram = new Uint8Array(127);  // Zero Page RAM
        this.eram = new Uint8Array(32768); // 32KB External RAM (SRAM)
        this.bootRomLoaded = false;

        this.reset();
    }

    reset() {
        this.wram.fill(0);
        this.hram.fill(0);
        this.zram.fill(0);
        this.bootRomLoaded = false;

        // MBC Variables
        this.romBank = 1;
        this.ramBank = 0;
        this.ramEnabled = false;
        this.mode = 0; // 0: ROM Banking, 1: RAM Banking
        // Note: mbcType is preserved across resets for the same ROM
    }

    loadRom(romData) {
        this.rom = new Uint8Array(romData);
        // Simple MBC detection
        const cartType = this.rom[0x0147];

        this.mbcType = 0;
        if (cartType >= 1 && cartType <= 3) {
            this.mbcType = 1;
        } else if (cartType >= 0x0F && cartType <= 0x13) {
            this.mbcType = 3;
        } else if (cartType >= 0x19 && cartType <= 0x1E) {
            this.mbcType = 5;
        }
    }

    readByte(addr) {
        addr &= 0xFFFF;

        // ROM Bank 0
        if (addr < 0x4000) {
            return this.rom[addr];
        }
        // ROM Bank 1 (Switchable)
        else if (addr < 0x8000) {
            if (this.mbcType > 0) {
                let offset = this.romBank * 0x4000;
                // ROM Mirroring/Aliasing
                if (this.rom.length > 0) {
                    offset %= this.rom.length;
                }

                const finalAddr = offset + (addr - 0x4000);
                // Double check bounds just in case
                if (finalAddr < this.rom.length) {
                    return this.rom[finalAddr];
                } else {
                    return 0xFF;
                }
            } else {
                return this.rom[addr];
            }
        }
        // VRAM
        else if (addr < 0xA000) {
            return this.gameboy.ppu.readVram(addr - 0x8000);
        }
        // External RAM
        else if (addr < 0xC000) {
            if (this.ramEnabled) {
                let offset = this.ramBank * 0x2000;
                // MBC1 Mode 0 enforces Bank 0 for RAM? No, Mode 1 does.
                // Actually MBC1 is tricky. Let's stick to simple banking for now.
                // For MBC3, ramBank selects the bank directly.

                // Safety for MBC1 with small RAM
                if (this.mbcType === 1 && this.mode === 0) {
                    // In Mode 0, only Bank 0 is accessible? 
                    // "Large ROM" mode (Mode 0): RAM banking is disabled?
                    // Actually, in Mode 0, writing to 0x4000 changes ROM bank high bits.
                    // RAM is always Bank 0 in Mode 0?
                    // Let's assume standard behavior: use ramBank.
                }

                const finalAddr = offset + (addr - 0xA000);
                if (finalAddr < this.eram.length) {
                    return this.eram[finalAddr];
                }
            }
            return 0xFF;
        }
        // Working RAM
        else if (addr < 0xE000) {
            return this.wram[addr - 0xC000];
        }
        // Echo RAM
        else if (addr < 0xFE00) {
            return this.wram[addr - 0xE000];
        }
        // OAM
        else if (addr < 0xFEA0) {
            return this.gameboy.ppu.readOam(addr - 0xFE00);
        }
        // Unusable
        else if (addr < 0xFF00) {
            return 0xFF;
        }
        // I/O Ports
        else if (addr < 0xFF80) {
            switch (addr & 0xFF) {
                case 0x00: return this.gameboy.joypad.read(); // Joypad
                case 0x01: return this.gameboy.serial.sb; // SB
                case 0x02: return this.gameboy.serial.sc; // SC
                case 0x04: return this.gameboy.timer.div; // DIV
                case 0x05: return this.gameboy.timer.tima; // TIMA
                case 0x06: return this.gameboy.timer.tma; // TMA
                case 0x07: return this.gameboy.timer.tac; // TAC
                case 0x0F: return this.gameboy.cpu.if; // IF

                case 0x40: return this.gameboy.ppu.lcdc;
                case 0x41: return this.gameboy.ppu.stat;
                case 0x42: return this.gameboy.ppu.scy;
                case 0x43: return this.gameboy.ppu.scx;
                case 0x44: return this.gameboy.ppu.ly;
                case 0x45: return this.gameboy.ppu.lyc;
                case 0x47: return this.gameboy.ppu.bgp;
                case 0x48: return this.gameboy.ppu.obp0;
                case 0x49: return this.gameboy.ppu.obp1;
                case 0x4A: return this.gameboy.ppu.wy;
                case 0x4B: return this.gameboy.ppu.wx;

                default: return 0xFF;
            }
        }
        // High RAM (HRAM)
        else if (addr < 0xFFFF) {
            return this.hram[addr - 0xFF80];
        }
        // Interrupt Enable Register
        else if (addr === 0xFFFF) {
            return this.gameboy.cpu.ie;
        }

        return 0xFF;
    }

    writeByte(addr, value) {
        addr &= 0xFFFF;
        value &= 0xFF;

        // ROM (Read Only / MBC Control)
        if (addr < 0x8000) {
            if (this.mbcType === 1) {
                // MBC1
                if (addr < 0x2000) {
                    this.ramEnabled = (value & 0x0F) === 0x0A;
                } else if (addr < 0x4000) {
                    // ROM Bank (5 bits)
                    let bank = value & 0x1F;
                    if (bank === 0) bank = 1;
                    this.romBank = (this.romBank & 0x60) | bank;
                } else if (addr < 0x6000) {
                    // RAM Bank / Upper ROM Bits
                    if (this.mode === 0) {
                        // ROM Banking Mode (Upper bits)
                        this.romBank = (this.romBank & 0x1F) | ((value & 0x03) << 5);
                    } else {
                        // RAM Banking Mode
                        this.ramBank = value & 0x03;
                    }
                } else if (addr < 0x8000) {
                    this.mode = value & 0x01;
                }
            } else if (this.mbcType === 3) {
                // MBC3
                if (addr < 0x2000) {
                    this.ramEnabled = (value & 0x0F) === 0x0A;
                } else if (addr < 0x4000) {
                    // ROM Bank (7 bits)
                    this.romBank = value & 0x7F;
                    if (this.romBank === 0) this.romBank = 1;
                } else if (addr < 0x6000) {
                    // RAM Bank / RTC
                    this.ramBank = value & 0x03; // TODO: RTC
                }
            } else if (this.mbcType === 5) {
                // MBC5
                if (addr < 0x2000) {
                    this.ramEnabled = (value & 0x0F) === 0x0A;
                } else if (addr < 0x3000) {
                    // ROM Bank Low (8 bits)
                    this.romBank = (this.romBank & 0x100) | value;
                } else if (addr < 0x4000) {
                    // ROM Bank High (1 bit)
                    this.romBank = (this.romBank & 0xFF) | ((value & 0x01) << 8);
                } else if (addr < 0x6000) {
                    // RAM Bank
                    this.ramBank = value & 0x0F;
                }
            }
        }
        // VRAM
        else if (addr < 0xA000) {
            this.gameboy.ppu.writeVram(addr - 0x8000, value);
        }
        // External RAM
        else if (addr < 0xC000) {
            if (this.ramEnabled) {
                let offset = this.ramBank * 0x2000;
                const finalAddr = offset + (addr - 0xA000);
                if (finalAddr < this.eram.length) {
                    this.eram[finalAddr] = value;
                }
            }
        }
        // Working RAM
        else if (addr < 0xE000) {
            this.wram[addr - 0xC000] = value;
        }
        // Echo RAM
        else if (addr < 0xFE00) {
            this.wram[addr - 0xE000] = value;
        }
        // OAM
        else if (addr < 0xFEA0) {
            this.gameboy.ppu.writeOam(addr - 0xFE00, value);
        }
        // Unusable
        else if (addr < 0xFF00) {
            // Do nothing
        }
        // I/O Ports
        else if (addr < 0xFF80) {
            switch (addr & 0xFF) {
                case 0x00: this.gameboy.joypad.write(value); break; // Joypad
                case 0x01: this.gameboy.serial.sb = value; break; // SB
                case 0x02: this.gameboy.serial.sc = value; break; // SC
                case 0x04: this.gameboy.timer.div = 0; break; // DIV (Reset on write)
                case 0x05: this.gameboy.timer.tima = value; break; // TIMA
                case 0x06: this.gameboy.timer.tma = value; break; // TMA
                case 0x07: this.gameboy.timer.tac = value; break; // TAC
                case 0x0F: this.gameboy.cpu.if = value; break; // IF

                case 0x40: this.gameboy.ppu.lcdc = value; break;
                case 0x41: this.gameboy.ppu.stat = value; break;
                case 0x42: this.gameboy.ppu.scy = value; break;
                case 0x43: this.gameboy.ppu.scx = value; break;
                case 0x44: break; // LY is Read Only
                case 0x45: this.gameboy.ppu.lyc = value; break;
                case 0x46: this.startDma(value); break; // DMA
                case 0x47: this.gameboy.ppu.bgp = value; break;
                case 0x48: this.gameboy.ppu.obp0 = value; break;
                case 0x49: this.gameboy.ppu.obp1 = value; break;
                case 0x4A: this.gameboy.ppu.wy = value; break;
                case 0x4B: this.gameboy.ppu.wx = value; break;

                case 0x50: if (value === 1) this.bootRomLoaded = false; break; // Boot ROM disable
            }
        }
        // HRAM
        else if (addr < 0xFFFF) {
            this.hram[addr - 0xFF80] = value;
        }
        // IE
        else if (addr === 0xFFFF) {
            this.gameboy.cpu.ie = value;
        }
    }

    readWord(addr) {
        return this.readByte(addr) | (this.readByte(addr + 1) << 8);
    }

    writeWord(addr, value) {
        this.writeByte(addr, value & 0xFF);
        this.writeByte(addr + 1, value >> 8);
    }

    startDma(value) {
        const src = value << 8;
        for (let i = 0; i < 160; i++) {
            this.gameboy.ppu.oam[i] = this.readByte(src + i);
        }
    }
}
