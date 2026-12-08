/**
 * Ultimate Drone Simulator - Eingabesystem
 * Verarbeitet Tastatur, Maus und Gamepad-Eingaben
 */

export class Input {
  constructor(canvas, config, controls) {
    this.config = config;
    this.controls = controls;
    this.canvas = canvas;

    // Tasten-Zustand
    this.keys = new Set();
    this.keyCallbacks = new Map(); // code -> callback
    this.keyDownCallbacks = new Map(); // code -> callback (einmalig pro Tastendruck)

    // Maus
    this.mouse = { x: 0, y: 0, deltaX: 0, deltaY: 0, locked: false };
    this.sensitivity = 0.002;

    // Gamepad
    this.gamepads = [];

    this._bindEvents();
  }

  _bindEvents() {
    // Tastatur
    window.addEventListener('keydown', (e) => {
      if (this.keys.has(e.code)) return;
      this.keys.add(e.code);

      // Einmalige Callbacks
      if (this.keyDownCallbacks.has(e.code)) {
        this.keyDownCallbacks.get(e.code)();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Maus-Bewegung
    window.addEventListener('mousemove', (e) => {
      this.mouse.deltaX = e.movementX || 0;
      this.mouse.deltaY = e.movementY || 0;
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });

    // Maus-Klick für Pointer-Lock (FPS-Steuerung)
    this.canvas.addEventListener('click', () => {
      if (document.pointerLockElement !== this.canvas) {
        this.canvas.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.mouse.locked = !!document.pointerLockElement;
    });

    // Fenster-Fokus verlieren -> Tasten zurücksetzen
    window.addEventListener('blur', () => this.keys.clear());
  }

  update(dt) {
    this.mouse.deltaX = 0;
    this.mouse.deltaY = 0;
  }

  isPressed(code) {
    return this.keys.has(code);
  }

  onKeyDown(code, callback) {
    this.keyDownCallbacks.set(code, callback);
  }

  getMovementVector() {
    let x = 0, z = 0;
    if (this.isPressed(this.controls.FORWARD)) z -= 1;
    if (this.isPressed(this.controls.BACKWARD)) z += 1;
    if (this.isPressed(this.controls.LEFT)) x -= 1;
    if (this.isPressed(this.controls.RIGHT)) x += 1;
    return { x, z };
  }

  getThrottle() {
    let throttle = 0;
    if (this.isPressed(this.controls.THROTTLE_UP)) throttle += 1;
    if (this.isPressed(this.controls.THROTTLE_DOWN)) throttle -= 1;
    return Math.max(-1, Math.min(1, throttle));
  }

  getYaw() {
    let yaw = 0;
    if (this.isPressed(this.controls.YAW_LEFT)) yaw -= 1;
    if (this.isPressed(this.controls.YAW_RIGHT)) yaw += 1;
    return Math.max(-1, Math.min(1, yaw));
  }

  destroy() {
    this.keys.clear();
    this.keyCallbacks.clear();
    this.keyDownCallbacks.clear();
  }
}
