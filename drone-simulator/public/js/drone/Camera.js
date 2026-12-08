/**
 * Ultimate Drone Simulator - Kamerasystem
 * FPV, Third-Person, GPS- und Zoom-Kameramodi mit sanften Übergängen
 */

import * as THREE from 'three';

export class Camera {
  constructor(game, threeCamera) {
    this.game = game;
    this.threeCamera = threeCamera;

    this.mode = 'fpv'; // fpv, thirdperson, gps, zoom
    this.zoomLevel = 1;
    this.targetZoom = 1;

    // Smoothing
    this.smoothFactor = 0.1;
    this.offset = new THREE.Vector3(0, 2, -6); // Third-Person Offset
    this.lookOffset = new THREE.Vector3(0, 1, 0);

    // FPV-Einstellungen
    this.fov = 70;
    this.targetFov = 70;

    this._updateCameraSettings();
  }

  update(dt) {
    const drone = this.game.drone;
    if (!drone || !drone.body) return;

    // Ziel-FOV basierend auf Zoom
    this.targetFov = 70 / this.zoomLevel;
    this.fov += (this.targetFov - this.fov) * this.smoothFactor;
    this.threeCamera.fov = this.fov;
    this.threeCamera.updateProjectionMatrix();

    const pos = drone.body.position;
    const quat = drone.body.quaternion;

    if (this.mode === 'fpv') {
      this._updateFPV(pos, quat);
    } else if (this.mode === 'thirdperson') {
      this._updateThirdPerson(pos, quat);
    } else if (this.mode === 'gps') {
      this._updateGPS(pos, quat);
    } else if (this.mode === 'zoom') {
      this._updateZoom(pos, quat);
    }
  }

  _updateFPV(pos, quat) {
    // Kamera sitzt in der Drohne, blickt nach vorne (leicht nach unten)
    const offset = new THREE.Vector3(0, 0.05, 0.55);
    offset.applyQuaternion(quat);
    this.threeCamera.position.copy(pos).add(offset);

    const look = new THREE.Vector3(0, 0, -1);
    look.applyQuaternion(quat);
    look.y += 0.1; // leichter Nach-unten-Blick
    this.threeCamera.lookAt(this.threeCamera.position.clone().add(look));
  }

  _updateThirdPerson(pos, quat) {
    const offset = new THREE.Vector3(0, 2.5, -7);
    offset.applyQuaternion(quat);
    const targetPos = pos.clone().add(offset);

    this.threeCamera.position.lerp(targetPos, this.smoothFactor * 2);
    this.threeCamera.lookAt(pos.clone().add(this.lookOffset));
  }

  _updateGPS(pos, quat) {
    // Hohe Totale, zeigt Drohne von oben
    const targetPos = new THREE.Vector3(pos.x, pos.y + 40, pos.z + 30);
    this.threeCamera.position.lerp(targetPos, this.smoothFactor);
    this.threeCamera.lookAt(pos);
  }

  _updateZoom(pos, quat) {
    // Nahaufnahme der Kamera-Linse / FPV mit Zoom
    this._updateFPV(pos, quat);
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'zoom') this.zoomLevel = Math.min(this.zoomLevel, 4);
  }

  setZoom(level) {
    this.zoomLevel = Math.max(1, Math.min(10, level));
  }

  getMode() {
    return this.mode;
  }
}
