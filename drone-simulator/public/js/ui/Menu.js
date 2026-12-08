/**
 * Ultimate Drone Simulator - Menü-System
 * Startmenü, Drohnenauswahl, Einstellungen
 */

export class Menu {
  constructor(game) {
    this.game = game;
    this.overlay = document.getElementById('menu');
    this.settings = {
      quality: 'medium',
      sensitivity: 5,
      invertPitch: false
    };
  }

  show() { this.overlay.classList.remove('hidden'); }
  hide() { this.overlay.classList.add('hidden'); }

  showScreen(screenId) {
    document.querySelectorAll('.menu-screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.menu-screen').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById(`screen-${screenId}`);
    if (target) {
      target.classList.remove('hidden');
      target.classList.add('active');
    }
  }

  saveSettings() {
    this.settings.quality = document.getElementById('setting-quality').value;
    this.settings.sensitivity = document.getElementById('setting-sensitivity').value;
    this.settings.invertPitch = document.getElementById('setting-invert-pitch').checked;
    this.game._log('Einstellungen gespeichert', 'success');
    this.showScreen('main');
  }

  getSettings() {
    return this.settings;
  }
}
