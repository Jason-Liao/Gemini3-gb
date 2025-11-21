import { Gameboy } from '../core/Gameboy.js';

export class App {
    constructor() {
        this.gameboy = new Gameboy();
        this.canvas = document.getElementById('screen');
        this.ctx = this.canvas.getContext('2d');
        this.romInput = document.getElementById('rom-upload');
        this.statusBar = document.querySelector('.status-bar');
    }

    init() {
        this.romInput.addEventListener('change', this.handleRomLoad.bind(this));

        // Basic keyboard binding for testing
        window.addEventListener('keydown', (e) => this.handleInput(e, true));
        window.addEventListener('keyup', (e) => this.handleInput(e, false));

        // UI Buttons (if we add them later, for now just expose methods)
        this.isRunning = false;
        this.animationId = null;

        // Expose for debugging/testing
        window.app = this;
    }

    async loadUrl(url) {
        this.statusBar.textContent = `Downloading ${url}...`;
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Failed to fetch ${url}`);
            const arrayBuffer = await response.arrayBuffer();
            const romData = new Uint8Array(arrayBuffer);

            this.gameboy.loadRom(romData);
            this.statusBar.textContent = `Loaded ${url}. Starting...`;
            this.start();
        } catch (error) {
            console.error(error);
            this.statusBar.textContent = `Error loading ${url}`;
        }
    }

    async handleRomLoad(event) {
        const file = event.target.files[0];
        if (!file) return;

        this.statusBar.textContent = `Loading ${file.name}...`;

        try {
            const arrayBuffer = await file.arrayBuffer();
            const romData = new Uint8Array(arrayBuffer);

            this.gameboy.loadRom(romData);
            this.statusBar.textContent = `Loaded ${file.name}. Starting...`;

            this.start();
        } catch (error) {
            console.error(error);
            this.statusBar.textContent = 'Error loading ROM.';
        }
    }

    handleInput(event, isDown) {
        // Map keys to Gameboy buttons
        // 0: Right, 1: Left, 2: Up, 3: Down, 4: A, 5: B, 6: Select, 7: Start
        let key = -1;
        switch (event.key) {
            case 'ArrowRight': key = 0; break;
            case 'ArrowLeft': key = 1; break;
            case 'ArrowUp': key = 2; break;
            case 'ArrowDown': key = 3; break;
            case 'z': case 'Z': key = 4; break; // A
            case 'x': case 'X': key = 5; break; // B
            case 'Shift': key = 6; break; // Select
            case 'Enter': key = 7; break; // Start
        }

        if (key !== -1) {
            if (isDown) {
                this.gameboy.joypad.keyDown(key);
            } else {
                this.gameboy.joypad.keyUp(key);
            }
        }
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.loop();
    }

    stop() {
        this.isRunning = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
    }

    loop() {
        if (!this.isRunning) return;

        try {
            this.gameboy.frame();
            const frameBuffer = this.gameboy.getFrameBuffer();
            this.renderFrame(frameBuffer);
        } catch (e) {
            console.error("Emulation Error:", e);
            this.stop();
            this.statusBar.textContent = "Emulation Crashed! Check console.";
            return;
        }

        this.animationId = requestAnimationFrame(this.loop.bind(this));
    }

    renderFrame(frameBuffer) {
        if (!frameBuffer) return;
        const imageData = this.ctx.createImageData(160, 144);
        imageData.data.set(frameBuffer);
        this.ctx.putImageData(imageData, 0, 0);
    }
}
