// InputTracker: keyboard + mouse in one place.
// WASD or arrow keys steer, Space or a mouse click dashes, Enter starts,
// R restarts, P pauses, M mutes. The mouse also steers: move the pointer
// and the moth follows it.
export class InputTracker {
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.pressedKeys = new Set();
    this.pointer = { x: 0, y: 0, inside: false, movedAt: 0 };
    this.pointerDown = false;
    this.pointerClicked = false;
    this.wheelUsed = false;
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressedKeys.add(event.code);
      this.keysDown.add(event.code);
    });
    window.addEventListener('keyup', (event) => {
      this.keysDown.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keysDown.clear();
    });
    this.canvas.addEventListener('pointermove', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      this.pointer.x = (event.clientX - rect.left) * scaleX;
      this.pointer.y = (event.clientY - rect.top) * scaleY;
      this.pointer.inside = true;
      this.pointer.movedAt = performance.now();
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.pointer.inside = false;
    });
    this.canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.pointerDown = true;
      this.pointerClicked = true;
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      this.pointer.x = (event.clientX - rect.left) * scaleX;
      this.pointer.y = (event.clientY - rect.top) * scaleY;
      this.pointer.inside = true;
      this.pointer.movedAt = performance.now();
    });
    window.addEventListener('pointerup', () => {
      this.pointerDown = false;
    });
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  // A unit steering vector from the keys, or null when no key is held.
  keySteerVector() {
    let x = 0;
    let y = 0;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) x -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) x += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) y -= 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0) return null;
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length };
  }

  // The mouse steers only while it was moved recently, so a parked cursor
  // never fights the keyboard.
  mouseSteerVector(fromX, fromY) {
    if (!this.pointer.inside) return null;
    if (performance.now() - this.pointer.movedAt > 2500) return null;
    const dx = this.pointer.x - fromX;
    const dy = this.pointer.y - fromY;
    const distance = Math.hypot(dx, dy);
    if (distance < 24) return null;
    return { x: dx / distance, y: dy / distance, strength: Math.min(1, distance / 160) };
  }

  wasPressed(code) {
    return this.pressedKeys.has(code);
  }

  dashRequested() {
    return this.wasPressed('Space') || this.pointerClicked;
  }

  // Call once per frame: edge-triggered presses are consumed here.
  endFrame() {
    this.pressedKeys.clear();
    this.pointerClicked = false;
  }
}
