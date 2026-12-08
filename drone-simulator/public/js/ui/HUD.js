/**
 * Ultimate Drone Simulator - HUD
 * Echtzeit-Flugdaten, System-Meldungen, Mini-Map-Daten
 */

export class HUD {
  constructor(game) {
    this.game = game;

    this.elements = {
      droneName: document.getElementById('drone-name'),
      droneMode: document.getElementById('drone-mode'),
      clock: document.getElementById('clock'),
      weather: document.getElementById('weather'),
      altitude: document.getElementById('hud-altitude'),
      speed: document.getElementById('hud-speed'),
      battery: document.getElementById('hud-battery'),
      signal: document.getElementById('hud-signal'),
      gps: document.getElementById('hud-gps'),
      zoom: document.getElementById('hud-zoom')
    };

    this.messagesContainer = document.getElementById('system-messages');

    this.startTime = Date.now();
    this.lastUpdate = 0;
  }

  update(dt) {
    const now = Date.now();
    if (now - this.lastUpdate < 100) return; // Max 10 Hz HUD-Update
    this.lastUpdate = now;

    const drone = this.game.drone;
    if (!drone || !drone.body) return;

    // Uhrzeit
    const totalSec = Math.floor((now - this.startTime) / 1000);
    const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    this.elements.clock.textContent = `${h}:${m}:${s}`;

    // Drohnen-Daten
    const speed = drone.getSpeedKmh();
    const altitude = drone.getAltitude();
    const battery = Math.round(drone.battery);
    const signal = Math.round(drone.signal);

    this.elements.altitude.textContent = altitude.toFixed(0);
    this.elements.speed.textContent = speed.toFixed(0);
    this.elements.battery.textContent = battery;
    this.elements.signal.textContent = signal;
    this.elements.zoom.textContent = drone.zoomLevel.toFixed(1) + 'x';

    // GPS-Koordinaten (vereinfacht aus Position)
    const pos = drone.getPosition();
    this.elements.gps.textContent = pos.x.toFixed(2) + ', ' + pos.z.toFixed(2);

    // Modus
    this.elements.droneMode.textContent = drone.armed ? (drone.motorsOn ? 'ACTIVE' : 'ARMED') : 'STANDBY';
    this.elements.droneName.textContent = drone.typeData ? drone.typeData.name : '--';

    // Batterie-Warnung
    this.elements.battery.style.color = battery < 20 ? '#ff4444' : '';
    this.elements.signal.style.color = signal < 30 ? '#ff4444' : '';

    // Wetter
    if (this.game.world) {
      this.elements.weather.textContent = this.game.world.weatherType;
    }
  }

  addSystemMessage(text, type = 'info') {
    const el = document.createElement('div');
    el.className = `sys-msg ${type}`;
    el.textContent = text;
    this.messagesContainer.appendChild(el);

    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 500);
    }, 5000);

    // Maximal 10 Meldungen
    const msgs = this.messagesContainer.querySelectorAll('.sys-msg');
    if (msgs.length > 10) msgs[0].remove();
  }

  show() { document.getElementById('hud').classList.remove('hidden'); }
  hide() { document.getElementById('hud').classList.add('hidden'); }
}
