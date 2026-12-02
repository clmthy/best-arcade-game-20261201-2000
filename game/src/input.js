// Keyboard + mouse + touch input for LUMEN DRIFT.
// The moth follows the pointer when the pointer moves, and the keys drive it
// too; both feed the same velocity, so switching mid-flight feels seamless.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: canvas.width / 2, y: canvas.height - 150, down: false, active: false };
    this.pressed = new Set();
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    const point = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
      this.mouse.x = Math.max(0, Math.min(this.canvas.width, x));
      this.mouse.y = Math.max(0, Math.min(this.canvas.height, y));
      this.mouse.active = true;
    };
    this.canvas.addEventListener('pointermove', point);
    this.canvas.addEventListener('pointerdown', (e) => {
      point(e);
      this.mouse.down = true;
      this.pressed.add('Pointer');
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
  }

  // True once for the frame the key went down; callers clear it each step.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  // Drop every pending press, e.g. when the game changes phase.
  clearPressed() {
    this.pressed.clear();
  }

  endFrame() {
    this.pressed.clear();
  }

  axis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    return { x, y };
  }

  get anyKey() {
    return this.pressed.size > 0;
  }
}
