# Testing with Blargg's Test ROMs

Since I cannot download files directly, you will need to provide the test ROMs.

## 1. Download Test ROMs
Download the "cpu_instrs.gb" or individual test ROMs from [gbdev.gg](https://gbdev.gg/gb-asm-tutorial/part1/test_roms) or the [Blargg's Gameboy Hardware Tests](https://github.com/retrio/gb-test-roms) repository.

## 2. Place ROMs
Place the `.gb` files in the root of this project or a `tests` folder.

## 3. Run the Test Script
Use the provided `test_blargg.js` script to run a ROM and see the serial output in your terminal.

```bash
node test_blargg.js cpu_instrs.gb
```

The output will appear in your terminal. If the test passes, you will typically see "Passed" or a specific output signature.

## 4. Run in Browser
Alternatively, you can load the ROMs using the web interface:
1. Run `npm run dev`
2. Open the URL in your browser
3. Upload the `.gb` file
4. Note: The web interface currently does not display serial output, so you might not see the test results unless the ROM draws to the screen (which some do).
