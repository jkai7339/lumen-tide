// Lumen Tide — keyboard and mouse input.
// One job: turn raw DOM events into one tidy frame of intent: which way the
// wisp should fly, whether the pointer is steering, and which buttons were
// just pressed. The game reads this, never the events themselves.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered, consumed by the game each frame
    this.pointer = { x: 0, y: 0, inside: false, activeUntil: 0 };
    this._canvas = canvas;
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onBlur = () => {
      this.keys.clear();
      this.pointer.inside = false;
    };
    this._onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = e.clientX - rect.left;
      this.pointer.y = e.clientY - rect.top;
      this.pointer.inside = true;
      this.pointer.activeUntil = performance.now() + 3000;
    };
    this._onDown = (e) => {
      this._onMove(e);
      this.pressed.add('PointerDown');
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('pointermove', this._onMove);
    canvas.addEventListener('pointerdown', this._onDown);
  }

  /** -1/0/1 on each axis from WASD or the arrow keys. */
  axis() {
    const x = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0)
      - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const y = (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0)
      - (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0);
    return { x, y };
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** The pointer steers only while it recently moved; keys win otherwise. */
  pointerActive() {
    return this.pointer.inside && performance.now() < this.pointer.activeUntil;
  }

  consume() {
    this.pressed.clear();
  }
}
