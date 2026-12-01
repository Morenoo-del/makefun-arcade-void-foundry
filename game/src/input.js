// VOID FOUNDRY — keyboard and mouse.
// One clear job: turn raw browser events into one tidy input state the
// world reads each frame. The ship answers in the same frame the key
// goes down: no buffering, no queue.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = null;
    this.mouseY = null;
    this.mouseDown = false;
    this.pressed = new Set(); // keys pressed since last frame (edge)
    this.clicked = false; // mouse click since last frame (edge)

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.mouseDown = true;
      this.clicked = true;
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  held(code) {
    return this.keys.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  get firing() {
    return (
      this.mouseDown ||
      this.keys.has('Space') ||
      this.keys.has('KeyJ') ||
      this.keys.has('KeyZ')
    );
  }

  get moveX() {
    let x = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    return x;
  }

  get moveY() {
    let y = 0;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    return y;
  }

  // Call at the end of each frame: edge triggers live for exactly one frame.
  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }

  // A click or a confirm key (Enter / Space / R) — used on menus, where
  // any "go" gesture should work the same way.
  get confirmPressed() {
    return (
      this.clicked ||
      this.pressed.has('Enter') ||
      this.pressed.has('Space') ||
      this.pressed.has('KeyR')
    );
  }
}
