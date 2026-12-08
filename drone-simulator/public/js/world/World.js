/**
 * Ultimate Drone Simulator - Weltsystem
 * Verwaltet Terrain, Gebäude, Wetter und Tag-Nacht-Zyklus
 */

import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { CONFIG } from '../../config.js';
import { Terrain } from './Terrain.js';
import { Building } from './Building.js';
import { Weather } from './Weather.js';

export class World {
  constructor(game, scene, physicsWorld) {
    this.game = game;
    this.scene = scene;
    this.physicsWorld = physicsWorld;

    this.terrain = null;
    this.buildings = [];
    this.weather = null;

    this.timeOfDay = CONFIG.SUN_INITIAL_HOUR; // 0-23
    this.weatherType = CONFIG.DEFAULT_WEATHER;

    // Gruppen für besseres Szenen-Management
    this.buildingGroup = new THREE.Group();
    this.scene.add(this.buildingGroup);

    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);
  }

  generate() {
    // Terrain erstellen
    this.terrain = new Terrain(this.scene, this.physicsWorld, CONFIG);
    this.terrain.create();

    // Gebäude platzieren
    this._spawnBuildings();

    // Wetter-System
    this.weather = new Weather(this.scene, CONFIG);
    this.weather.setWeather(this.weatherType);

    this.game._log('Welt generiert', 'success');
  }

  _spawnBuildings() {
    const count = 45;
    const margin = 60;
    const placed = [];

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * (CONFIG.WORLD_SIZE - margin * 2);
      const z = (Math.random() - 0.5) * (CONFIG.WORLD_SIZE - margin * 2);

      // Nicht zu nah am Spawn-Punkt (0,0)
      const distToSpawn = Math.sqrt(x * x + z * z);
      if (distToSpawn < 80) continue;

      // Nicht zu nah an anderen Gebäuden
      let tooClose = false;
      for (const p of placed) {
        const d = Math.sqrt((x - p.x) ** 2 + (z - p.z) ** 2);
        if (d < 45) { tooClose = true; break; }
      }
      if (tooClose) continue;

      placed.push({ x, z });

      const building = new Building(this.scene, this.physicsWorld, {
        x, z,
        width: 12 + Math.random() * 20,
        height: 15 + Math.random() * 60,
        depth: 12 + Math.random() * 20,
        color: 0x3a4050,
        roofColor: 0x2a303e
      });
      building.create();
      this.buildings.push(building);
      this.buildingGroup.add(building.mesh);
    }
  }

  update(dt) {
    // Tag-Nacht-Zyklus
    this.timeOfDay = (this.timeOfDay + CONFIG.DAY_CYCLE_SPEED * dt) % 24;
    this._updateLighting();

    // Wetter
    if (this.weather) this.weather.update(dt);

    // Gebäude-Updates
    for (const b of this.buildings) {
      if (b.update) b.update(dt);
    }
  }

  _updateLighting() {
    const sun = this.game.sunLight;
    const ambient = this.game.ambientLight;

    // Sonne-Position basierend auf Tageszeit
    // 6:00 = Sonnenaufgang, 12:00 = Mittag, 18:00 = Sonnenuntergang
    const hour = this.timeOfDay;
    const angle = ((hour - 6) / 12) * Math.PI; // 0 bei 6:00, PI bei 18:00

    const sunX = Math.cos(angle) * 200;
    const sunY = Math.sin(angle) * 150 + 20;
    const sunZ = Math.sin(angle > 0 ? angle : 0) * 100;

    sun.position.set(sunX, sunY, sunZ);
    sun.target.position.set(0, 0, 0);
    sun.target.updateWorldMatrix();

    // Lichtintensität und Farbe über den Tag
    let intensity = 0;
    let color = new THREE.Color(0x202040);
    let ambIntensity = 0.2;

    if (hour >= 6 && hour <= 18) {
      // Tag
      const dayFactor = Math.sin(((hour - 6) / 12) * Math.PI);
      intensity = 1.2 * dayFactor;
      color = new THREE.Color(0xffffff);
      ambIntensity = 0.4 + 0.4 * dayFactor;
    } else {
      // Nacht
      intensity = 0.1;
      color = new THREE.Color(0x404080);
      ambIntensity = 0.15;
    }

    sun.intensity = intensity;
    sun.color = color;
    ambient.intensity = ambIntensity;
    ambient.color = new THREE.Color(0x202040).lerp(color, ambIntensity);

    // Nebel-Dichte je nach Wetter und Tageszeit
    const fogDensity = this.weatherType === 'fog' || this.weatherType === 'storm' ? 0.004 : 0.0015;
    this.scene.fog.density = fogDensity;
  }

  setWeather(type) {
    this.weatherType = type;
    if (this.weather) this.weather.setWeather(type);
  }

  getHeightAt(x, z) {
    if (this.terrain) return this.terrain.getHeightAt(x, z);
    return CONFIG.SEA_LEVEL;
  }

  dispose() {
    for (const b of this.buildings) b.dispose();
    this.buildings = [];
    if (this.terrain) this.terrain.dispose();
  }
}
