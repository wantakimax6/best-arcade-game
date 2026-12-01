// LANTERNFALL — input.js
// One place owns every control: keyboard, mouse and touch. The game reads
// only this object, so a control change never ripples through the update
// code. Movement keys are held state; firing, starting and restarting are
// edge-triggered "pressed" flags the game consumes once per frame.

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.left = false;
    this.right = false;
    this.firing = false;
    this.mouseX = 480;
    this.mouseY = 300;
    this.mouseInside = false;
    this.touchX = null;
    this.startPressed = false;
    this.restartPressed = false;
    this.mutePressed = false;
    this.pausePressed = false;
    this._bindKeyboard();
    this._bindPointer();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (event) => {
      if (event.repeat) {
        if (event.code === 'ArrowLeft' || event.code === 'KeyA') this.left = true;
        if (event.code === 'ArrowRight' || event.code === 'KeyD') this.right = true;
        return;
      }
      switch (event.code) {
        case 'ArrowLeft':
        case 'KeyA':
          this.left = true;
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.right = true;
          break;
        case 'Space':
        case 'KeyJ':
        case 'KeyZ':
          this.firing = true;
          event.preventDefault();
          break;
        case 'Enter':
          this.startPressed = true;
          break;
        case 'KeyR':
          this.restartPressed = true;
          break;
        case 'KeyM':
          this.mutePressed = true;
          break;
        case 'KeyP':
        case 'Escape':
          this.pausePressed = true;
          break;
        default:
          break;
      }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      switch (event.code) {
        case 'ArrowLeft':
        case 'KeyA':
          this.left = false;
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.right = false;
          break;
        case 'Space':
        case 'KeyJ':
        case 'KeyZ':
          this.firing = false;
          break;
        default:
          break;
      }
    });
    window.addEventListener('blur', () => {
      this.left = false;
      this.right = false;
      this.firing = false;
    });
  }

  _canvasPoint(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  _bindPointer() {
    this.canvas.addEventListener('mousemove', (event) => {
      const p = this._canvasPoint(event.clientX, event.clientY);
      this.mouseX = p.x;
      this.mouseY = p.y;
      this.mouseInside = true;
    });
    this.canvas.addEventListener('mousedown', (event) => {
      const p = this._canvasPoint(event.clientX, event.clientY);
      this.mouseX = p.x;
      this.mouseY = p.y;
      if (event.button === 0) {
        this.firing = true;
        // A click is also a start/confirm press: a very fast click can
        // end before the next frame reads `firing`, so record the edge.
        this.startPressed = true;
      }
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.firing = false;
    });
    this.canvas.addEventListener('touchstart', (event) => {
      event.preventDefault();
      const touch = event.touches[0];
      const p = this._canvasPoint(touch.clientX, touch.clientY);
      this.touchX = p.x;
      this.mouseX = p.x;
      this.mouseY = p.y;
      this.firing = true;
      this.startPressed = true;
    }, { passive: false });
    this.canvas.addEventListener('touchmove', (event) => {
      event.preventDefault();
      const touch = event.touches[0];
      const p = this._canvasPoint(touch.clientX, touch.clientY);
      this.touchX = p.x;
      this.mouseX = p.x;
      this.mouseY = p.y;
    }, { passive: false });
    this.canvas.addEventListener('touchend', (event) => {
      event.preventDefault();
      this.touchX = null;
      this.firing = false;
    }, { passive: false });
  }

  // Edge flags: the game calls these once per frame and they clear.
  consumeStart() { const v = this.startPressed; this.startPressed = false; return v; }
  consumeRestart() { const v = this.restartPressed; this.restartPressed = false; return v; }
  consumeMute() { const v = this.mutePressed; this.mutePressed = false; return v; }
  consumePause() { const v = this.pausePressed; this.pausePressed = false; return v; }
}
