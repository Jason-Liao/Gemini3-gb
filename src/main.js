import './style.css'
import { App } from './ui/App.js'

document.querySelector('#app').innerHTML = `
  <div class="container">
    <div class="gameboy-case">
      <div class="screen-container">
        <div class="screen-bezel">
          <canvas id="screen" width="160" height="144"></canvas>
          <div class="battery-light"></div>
        </div>
        <div class="logo">NINTENDO GAME BOY</div>
      </div>
      <div class="controls">
        <div class="d-pad">
          <div class="d-pad-h"></div>
          <div class="d-pad-v"></div>
        </div>
        <div class="action-buttons">
          <div class="button-b"></div>
          <div class="button-a"></div>
        </div>
        <div class="option-buttons">
          <div class="button-select"></div>
          <div class="button-start"></div>
        </div>
      </div>
      <div class="speaker">
        <div class="grill"></div>
        <div class="grill"></div>
        <div class="grill"></div>
        <div class="grill"></div>
        <div class="grill"></div>
        <div class="grill"></div>
      </div>
    </div>
    <div class="ui-controls">
      <input type="file" id="rom-upload" accept=".gb" />
      <div class="status-bar">Waiting for ROM...</div>
    </div>
  </div>
`

const app = new App();
app.init();
app.init();
