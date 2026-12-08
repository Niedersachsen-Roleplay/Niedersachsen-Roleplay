/**
 * Ultimate Drone Simulator - Konfiguration
 * Zentrale Einstellungen für Physik, Welt, Drohnen und HUD
 */

export const CONFIG = {
  // --- Welt ---
  WORLD_SIZE: 2000,          // Seitenlänge der Karte in Metern
  TERRAIN_SEGMENTS: 128,     // Auflösung des Geländes
  TERRAIN_MAX_HEIGHT: 120,   // Max. Geländehöhe
  SEA_LEVEL: 10,             // Wasseroberfläche

  // --- Tag/Nacht ---
  DAY_CYCLE_SPEED: 0.05,     // Wie schnell die Zeit vergeht (faktor)
  SUN_INITIAL_HOUR: 14,      // Startuhrzeit

  // --- Wetter ---
  WEATHER_TYPES: ['clear', 'cloudy', 'fog', 'rain', 'storm', 'snow'],
  DEFAULT_WEATHER: 'clear',

  // --- Drohnen-Physik (realistisch) ---
  PHYSICS: {
    GRAVITY: 9.81,
    AIR_DENSITY: 1.225,
    DRONE_MASS: 1.5,          // kg
    MAX_TILT: 0.6,            // rad (~34°)
    THRUST_MAX: 25,           // N pro Motor (4 Motoren)
    DRAG_COEFFICIENT: 0.47,
    ROTATION_DAMPING: 0.92,
    VELOCITY_DAMPING: 0.98,
    PID_P: 6.5,
    PID_I: 0.4,
    PID_D: 1.2
  },

  // --- Drohnentypen ---
  DRONE_TYPES: {
    civilexplorer: {
      name: 'CivilExplorer X1',
      mass: 1.5,
      maxSpeed: 18,           // m/s
      batteryCapacity: 5000,  // mAh
      cameraZoom: [1, 2, 4],
      color: 0x4a90e2,
      description: 'Allrounder für Erkundungsflüge'
    },
    racer: {
      name: 'FPV Racer R1',
      mass: 0.8,
      maxSpeed: 33,           // m/s (~120 km/h)
      batteryCapacity: 1500,
      cameraZoom: [1],
      color: 0xe94560,
      description: 'Schnelle FPV-Renn-Drohne'
    },
    cargo: {
      name: 'Cargo Lift C3',
      mass: 4.2,
      maxSpeed: 12,
      batteryCapacity: 9000,
      cameraZoom: [1, 2],
      color: 0x50c878,
      description: 'Schwerlast-Drohne für Transporte'
    }
  },

  // --- HUD ---
  HUD: {
    COLORS: {
      primary: '#00ff88',
      secondary: '#00aaff',
      danger: '#ff4444',
      warning: '#ffcc00',
      text: '#e0e0e0'
    }
  },

  // --- Eingaben ---
  INPUT: {
    KEYBOARD_SENSITIVITY: 0.002,
    MOUSE_SENSITIVITY: 0.002
  },

  // --- Server ---
  SOCKET_URL: window.location.origin,
  RECONNECT_INTERVAL: 3000
};

export const CONTROLS = {
  // Tasten-Mapping (deutet deutsche Tastatur an)
  FORWARD: 'KeyW',
  BACKWARD: 'KeyS',
  LEFT: 'KeyA',
  RIGHT: 'KeyD',
  YAW_LEFT: 'KeyQ',
  YAW_RIGHT: 'KeyE',
  THROTTLE_UP: 'Space',
  THROTTLE_DOWN: 'ShiftLeft',
  ARM_MOTORS: 'KeyB',
  CAMERA_TOGGLE: 'KeyC',
  ZOOM_IN: 'Equal',
  ZOOM_OUT: 'Minus',
  MENU: 'KeyM',
  HUD_TOGGLE: 'KeyH'
};
