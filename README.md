# Gameboy Emulator

A web-based Gameboy (DMG) emulator built with vanilla JavaScript and Vite.

## 🤖 AI-Generated Project

**This entire project was written by Gemini 3 AI  with zero human code intervention.** All source code, architecture decisions, debugging, and fixes were generated purely through AI assistance.

## Features

- ✅ Full CPU instruction set implementation (passes Blargg's cpu_instrs tests)
- ✅ PPU (Picture Processing Unit) with sprite and background rendering
- ✅ Accurate sprite priority and sorting (DMG hardware behavior)
- ✅ MBC1, MBC3, and MBC5 cartridge support
- ✅ External RAM (SRAM) support
- ✅ Timer and interrupt handling
- ✅ Joypad input support
- ✅ OAM DMA transfers
- ✅ Window layer rendering

## Screenshot

![Pokemon Blue running in the emulator](screenshot.png)

*Pokemon Blue successfully running with sprite rendering, backgrounds, and UI elements*

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Usage

1. Open the emulator in your browser (default: `http://localhost:5173`)
2. Click "Load ROM" to select a `.gb` file
3. Use keyboard controls:
   - Arrow keys: D-Pad
   - Z: A button
   - X: B button
   - Enter: Start
   - Shift: Select

## Tested ROMs

- ✅ Blargg's CPU instruction tests
- ✅ dmg-acid2 (PPU test)
- ✅ Pokemon Blue
- ✅ Various homebrew ROMs

## Project Structure

```
gemini-gb/
├── src/
│   ├── core/
│   │   ├── CPU.js       # CPU emulation and instruction set
│   │   ├── MMU.js       # Memory Management Unit
│   │   ├── PPU.js       # Picture Processing Unit
│   │   ├── Timer.js     # Timer registers
│   │   ├── Joypad.js    # Input handling
│   │   ├── Serial.js    # Serial communication
│   │   └── Gameboy.js   # Main emulator coordinator
│   ├── main.js          # Entry point and UI logic
│   └── index.css        # Styling
├── index.html
└── package.json
```

## Technical Details

### CPU
- Implements the Sharp LR35902 instruction set
- Cycle-accurate timing
- Full interrupt handling (VBlank, LCD STAT, Timer, Serial, Joypad)

### PPU
- Mode-accurate rendering (OAM Search, Pixel Transfer, HBlank, VBlank)
- Background and Window layers
- Sprite rendering with correct priority and flipping
- Palette support (BGP, OBP0, OBP1)

### Memory Banking
- MBC1: 5-bit ROM banking with RAM banking mode
- MBC3: 7-bit ROM banking (for larger ROMs like Pokemon)
- MBC5: 9-bit ROM banking (split high/low byte writes)

## Known Limitations

- Audio (APU) not implemented
- No save state support
- Boot ROM not included (jumps directly to 0x0100)
- Some edge cases in timing may not be cycle-perfect

## Development Timeline

This project was developed through iterative AI-assisted debugging:
1. Initial CPU implementation and Blargg test suite
2. PPU rendering and graphical debugging
3. Sprite priority and sorting fixes
4. MBC banking implementation
5. External RAM (SRAM) support

## License

MIT License - Feel free to use and modify as needed.

## Acknowledgments

- **AI Assistant:** Gemini 2.0 Flash Experimental (Thinking Mode)
- **Test ROMs:** Blargg's test suite, dmg-acid2
- **Reference:** Pan Docs (Gameboy technical documentation)
