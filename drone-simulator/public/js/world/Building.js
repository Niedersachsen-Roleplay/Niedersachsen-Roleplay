/**
 * Ultimate Drone Simulator - Gebäude-System
 * Realistische 3D-Gebäude mit Kollisionskörpern und Schadens-Zustand
 */

import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class Building {
  constructor(scene, physicsWorld, { x, z, width, height, depth, color = 0x3a4050, roofColor = 0x2a303e }) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.x = x;
    this.z = z;
    this.width = width;
    this.height = height;
    this.depth = depth;
    this.color = color;
    this.roofColor = roofColor;

    this.mesh = null;
    this.body = null;
    this.health = 100;
    this.destroyed = false;
  }

  create() {
    const group = new THREE.Group();
    group.position.set(this.x, 0, this.z);

    // Hauptkörper
    const bodyGeo = new THREE.BoxGeometry(this.width, this.height, this.depth);
    const bodyMat = new THREE.MeshStandardMaterial({ color: this.color, roughness: 0.8, metalness: 0.2 });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.y = this.height / 2;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // Dach
    const roofGeo = new THREE.BoxGeometry(this.width * 1.1, 4, this.depth * 1.1);
    const roofMat = new THREE.MeshStandardMaterial({ color: this.roofColor, roughness: 0.9 });
    const roofMesh = new THREE.Mesh(roofGeo, roofMat);
    roofMesh.position.y = this.height + 2;
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    group.add(roofMesh);

    // Schornstein (Detail)
    const chimneyGeo = new THREE.BoxGeometry(2, 6, 2);
    const chimneyMesh = new THREE.Mesh(chimneyGeo, bodyMat);
    chimneyMesh.position.set(this.width * 0.3, this.height + 5, this.depth * 0.3);
    chimneyMesh.castShadow = true;
    group.add(chimneyMesh);

    this.mesh = group;
    this.scene.add(this.mesh);

    // Physik-Körper
    const shape = new CANNON.Box(new CANNON.Vec3(this.width / 2, this.height / 2, this.depth / 2));
    this.body = new CANNON.Body({ mass: 0, shape, material: new CANNON.Material('building') });
    this.body.position.set(this.x, this.height / 2, this.z);
    this.physicsWorld.addBody(this.body);
  }

  applyDamage(amount) {
    if (this.destroyed) return;
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.destroyed = true;
      this._visualDestroy();
    } else {
      this._applyVisualDamage();
    }
  }

  _applyVisualDamage() {
    // Einfache visuelle Beschädigung: Material dunkler / Rauch
    const mat = this.mesh.children[0].material;
    mat.color.setHex(0x2a2a2a);
    mat.roughness = 1.0;
  }

  _visualDestroy() {
    // Gebäude "einstürzen" lassen (vereinfacht: skaliert und grau)
    this.mesh.scale.set(1, 0.3, 1);
    this.mesh.position.y = 0.15;
    const mat = this.mesh.children[0].material;
    mat.color.setHex(0x555555);
  }

  update(dt) {
    // Keine aktive Logik nötig; kann für Partikel/Rauch erweitert werden
  }

  dispose() {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    }
    if (this.body) this.physicsWorld.removeBody(this.body);
  }
}
