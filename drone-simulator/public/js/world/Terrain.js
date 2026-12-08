/**
 * Ultimate Drone Simulator - Terrain-Generierung
 * Erzeugt eine realistische Landschaft mit Höhen, Tälern und Wasser
 */

import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { CONFIG } from '../../config.js';

export class Terrain {
  constructor(scene, physicsWorld, config) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.config = config;
    this.mesh = null;
    this.body = null;
    this.heightData = null;
  }

  create() {
    const { WORLD_SIZE, TERRAIN_SEGMENTS, TERRAIN_MAX_HEIGHT, SEA_LEVEL } = this.config;

    // Geometrie erstellen
    const geometry = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position.array;
    const vertexCount = positions.length / 3;

    // Höhenkarte generieren (mehrschichtiges Perlin-ähnliches Rauschen über Sinus-Summen)
    this.heightData = new Float32Array(TERRAIN_SEGMENTS + 1 * (TERRAIN_SEGMENTS + 1));

    const half = WORLD_SIZE / 2;
    let minHeight = Infinity, maxHeight = -Infinity;

    for (let i = 0; i <= TERRAIN_SEGMENTS; i++) {
      for (let j = 0; j <= TERRAIN_SEGMENTS; j++) {
        const x = (i / TERRAIN_SEGMENTS - 0.5) * WORLD_SIZE;
        const z = (j / TERRAIN_SEGMENTS - 0.5) * WORLD_SIZE;

        // Mehrere Oktaven für natürliche Landschaft
        let h = 0;
        h += Math.sin(x * 0.003) * Math.cos(z * 0.003) * 25;
        h += Math.sin(x * 0.007 + z * 0.005) * 15;
        h += Math.sin(x * 0.015) * Math.cos(z * 0.01) * 8;
        h += Math.abs(Math.sin(x * 0.03) * Math.cos(z * 0.03)) * 5;

        // Berge erzeugen (höhere Spitzen)
        const dist = Math.sqrt(x * x + z * z);
        h += Math.exp(-dist / 400) * 40;

        // Täler vertiefen
        h -= Math.exp(-((x - 300) ** 2 + (z + 200) ** 2) / 30000) * 30;

        h = Math.max(h, SEA_LEVEL - 2);
        minHeight = Math.min(minHeight, h);
        maxHeight = Math.max(maxHeight, h);

        const idx = (i * (TERRAIN_SEGMENTS + 1) + j) * 3;
        positions[idx + 1] = h;
      }
    }

    geometry.computeVertexNormals();

    // Material: erdige Töne mit Höhen-Verlauf
    const material = new THREE.MeshStandardMaterial({
      color: 0x4a5a3a,
      roughness: 0.9,
      metalness: 0.1,
      flatShading: false
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);

    // Physik-Körper (Höhenfeld)
    const shape = new CANNON.Heightfield(
      this._buildHeightMatrix(),
      { elementSize: WORLD_SIZE / TERRAIN_SEGMENTS }
    );
    this.body = new CANNON.Body({ mass: 0, shape, material: new CANNON.Material('ground') });
    this.body.position.set(0, 0, 0);
    this.physicsWorld.addBody(this.body);
  }

  _buildHeightMatrix() {
    const { TERRAIN_SEGMENTS, WORLD_SIZE } = this.config;
    const matrix = [];
    const half = WORLD_SIZE / 2;
    // Höhe kann man aus der Geometrie auslesen; hier vereinfacht mit dem gleichen Rauschen
    for (let i = 0; i <= TERRAIN_SEGMENTS; i++) {
      const row = [];
      for (let j = 0; j <= TERRAIN_SEGMENTS; j++) {
        const x = (i / TERRAIN_SEGMENTS - 0.5) * WORLD_SIZE;
        const z = (j / TERRAIN_SEGMENTS - 0.5) * WORLD_SIZE;
        let h = Math.sin(x * 0.003) * Math.cos(z * 0.003) * 25;
        h += Math.sin(x * 0.007 + z * 0.005) * 15;
        h += Math.sin(x * 0.015) * Math.cos(z * 0.01) * 8;
        h += Math.abs(Math.sin(x * 0.03) * Math.cos(z * 0.03)) * 5;
        const dist = Math.sqrt(x * x + z * z);
        h += Math.exp(-dist / 400) * 40;
        h -= Math.exp(-((x - 300) ** 2 + (z + 200) ** 2) / 30000) * 30;
        h = Math.max(h, 8);
        row.push(h);
      }
      matrix.push(row);
    }
    return matrix;
  }

  getHeightAt(x, z) {
    if (!this.mesh) return this.config.SEA_LEVEL;
    // Vereinfachte Höhenabfrage über die gleiche Rauschen-Funktion
    let h = Math.sin(x * 0.003) * Math.cos(z * 0.003) * 25;
    h += Math.sin(x * 0.007 + z * 0.005) * 15;
    h += Math.sin(x * 0.015) * Math.cos(z * 0.01) * 8;
    h += Math.abs(Math.sin(x * 0.03) * Math.cos(z * 0.03)) * 5;
    const dist = Math.sqrt(x * x + z * z);
    h += Math.exp(-dist / 400) * 40;
    h -= Math.exp(-((x - 300) ** 2 + (z + 200) ** 2) / 30000) * 30;
    return Math.max(h, this.config.SEA_LEVEL - 2);
  }

  dispose() {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
    }
    if (this.body) this.physicsWorld.removeBody(this.body);
  }
}
