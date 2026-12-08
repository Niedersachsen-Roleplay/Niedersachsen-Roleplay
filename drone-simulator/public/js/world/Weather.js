/**
 * Ultimate Drone Simulator - Wetter-System
 * Dynamisches Wetter: klar, bewölkt, Nebel, Regen, Sturm, Schnee
 */

import * as THREE from 'three';

export class Weather {
  constructor(scene, config) {
    this.scene = scene;
    this.config = config;
    this.type = 'clear';
    this.rainParticles = null;
    this.snowParticles = null;
    this.fogParticles = null;
    this.intensity = 0;

    this._createParticleSystems();
  }

  _createParticleSystems() {
    // Regen
    const rainCount = 4000;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount * 3; i += 3) {
      rainPos[i] = (Math.random() - 0.5) * 400;
      rainPos[i + 1] = Math.random() * 200;
      rainPos[i + 2] = (Math.random() - 0.5) * 400;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({ color: 0xaaaaaa, size: 0.6, transparent: true, opacity: 0.5 });
    this.rainParticles = new THREE.Points(rainGeo, rainMat);
    this.rainParticles.visible = false;
    this.scene.add(this.rainParticles);

    // Schnee
    const snowCount = 3000;
    const snowGeo = new THREE.BufferGeometry();
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount * 3; i += 3) {
      snowPos[i] = (Math.random() - 0.5) * 400;
      snowPos[i + 1] = Math.random() * 200;
      snowPos[i + 2] = (Math.random() - 0.5) * 400;
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.8, transparent: true, opacity: 0.8 });
    this.snowParticles = new THREE.Points(snowGeo, snowMat);
    this.snowParticles.visible = false;
    this.scene.add(this.snowParticles);
  }

  setWeather(type) {
    this.type = type;
    this.rainParticles.visible = (type === 'rain' || type === 'storm');
    this.snowParticles.visible = (type === 'snow');
    this.intensity = (type === 'storm' || type === 'rain') ? 0.8 : (type === 'snow' ? 0.5 : 0);
    this.scene.fog.density = (type === 'fog' || type === 'storm') ? 0.005 : 0.0015;
  }

  update(dt) {
    if (this.rainParticles && this.rainParticles.visible) {
      this.rainParticles.rotation.y += 0.001;
      // Partikel zurücksetzen wenn sie gefallen sind
      const pos = this.rainParticles.geometry.attributes.position.array;
      for (let i = 1; i < pos.length; i += 3) {
        pos[i] -= 12 * dt * this.intensity;
        if (pos[i] < 0) pos[i] = 200;
      }
      this.rainParticles.geometry.attributes.position.needsUpdate = true;
    }
    if (this.snowParticles && this.snowParticles.visible) {
      const pos = this.snowParticles.geometry.attributes.position.array;
      for (let i = 1; i < pos.length; i += 3) {
        pos[i] -= 4 * dt;
        pos[i] += Math.sin(Date.now() * 0.005 + i) * 0.5;
        if (pos[i] < 0) pos[i] = 200;
      }
      this.snowParticles.geometry.attributes.position.needsUpdate = true;
    }
  }
}
