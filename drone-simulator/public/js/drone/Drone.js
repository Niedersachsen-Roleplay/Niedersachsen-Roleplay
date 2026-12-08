/**
 * Ultimate Drone Simulator - Drohnen-Entität
 * Verwaltet das 3D-Modell, Physik, Kamera-Modi und Zustand einer Drohne
 */

import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { CONFIG } from '../../config.js';
import { DronePhysics } from './DronePhysics.js';
import { Camera } from './Camera.js';

export class Drone {
  constructor(game, scene, physicsWorld) {
    this.game = game;
    this.scene = scene;
    this.physicsWorld = physicsWorld;

    this.type = 'civilexplorer';
    this.typeData = CONFIG.DRONE_TYPES[this.type];

    this.mesh = null;
    this.body = null;
    this.physics = null;

    // Zustand
    this.armed = false;
    this.motorsOn = false;
    this.throttle = 0;
    this.pitch = 0;
    this.roll = 0;
    this.yaw = 0;
    this.battery = 100;
    this.signal = 100;
    this.health = 100;
    this.cameraMode = 'fpv'; // fpv, thirdperson, gps, zoom
    this.zoomLevel = 1;

    // Motoren-Visuelle (blinken wenn aktiv)
    this.motorGlows = [];
    this.lastMotorToggle = 0;

    // Camera-Instanz wird vom Game gesetzt
    this.camera = null;
  }

  spawn(type = 'civilexplorer') {
    this.type = type;
    this.typeData = CONFIG.DRONE_TYPES[this.type];
    this.battery = 100;
    this.health = 100;
    this.armed = false;
    this.motorsOn = false;
    this.throttle = 0;
    this.pitch = 0;
    this.roll = 0;
    this.yaw = 0;

    this._buildModel();
    this._buildPhysics();

    // Spawn-Position leicht über dem Boden
    const startY = 3;
    this.mesh.position.set(0, startY, 0);
    this.body.position.set(0, startY, 0);

    this.physics = new DronePhysics(this, this.body, CONFIG);

    this.game._log(`Drohne gespawnt: ${this.typeData.name}`, 'success');
  }

  _buildModel() {
    const group = new THREE.Group();
    const { color } = this.typeData;

    // Rumpf
    const hullGeo = new THREE.BoxGeometry(0.6, 0.18, 1.0);
    const hullMat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.6 });
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    group.add(hull);

    // Drohnen-Arme (X-Form)
    const armLen = 0.75;
    const armThick = 0.06;
    const armMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });

    const arms = [
      { x: armLen, z: 0, rot: 0 },
      { x: -armLen, z: 0, rot: Math.PI },
      { x: 0, z: armLen, rot: Math.PI / 2 },
      { x: 0, z: -armLen, rot: -Math.PI / 2 }
    ];

    this.motorGlows = [];

    arms.forEach((arm, i) => {
      const armMesh = new THREE.Mesh(new THREE.BoxGeometry(armLen * 2, armThick, armThick), armMat);
      armMesh.position.set(arm.x, 0, arm.z);
      armMesh.rotation.y = arm.rot;
      armMesh.castShadow = true;
      group.add(armMesh);

      // Motor am Ende des Arms
      const motorGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.14, 8);
      const motorMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8 });
      const motor = new THREE.Mesh(motorGeo, motorMat);
      motor.position.set(arm.x * 1.05, 0, arm.z * 1.05);
      motor.rotation.x = Math.PI / 2;
      motor.castShadow = true;
      group.add(motor);

      // Propeller (blurred)
      const propGeo = new THREE.BoxGeometry(0.32, 0.015, 0.32);
      const propMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 });
      const prop = new THREE.Mesh(propGeo, propMat);
      prop.position.set(arm.x * 1.05, 0.08, arm.z * 1.05);
      group.add(prop);

      // Motor-Glow (zeigt Status)
      const glowGeo = new THREE.SphereGeometry(0.05, 8, 8);
      const glowMat = new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true, opacity: 0 });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      glow.position.set(arm.x * 1.05, -0.04, arm.z * 1.05);
      group.add(glow);
      this.motorGlows.push(glow);
    });

    // Kamera-Gimbal vorne
    const camGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8);
    const camMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.9 });
    const cam = new THREE.Mesh(camGeo, camMat);
    cam.position.set(0, -0.05, 0.55);
    cam.rotation.x = Math.PI / 2;
    cam.castShadow = true;
    group.add(cam);

    // Kamera-Linse
    const lensGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8);
    const lensMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(0, -0.05, 0.72);
    lens.rotation.x = Math.PI / 2;
    group.add(lens);

    // LED-Licht hinten
    const ledGeo = new THREE.SphereGeometry(0.04, 8, 8);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const led = new THREE.Mesh(ledGeo, ledMat);
    led.position.set(0, 0, -0.55);
    group.add(led);

    this.mesh = group;
    this.scene.add(this.mesh);
  }

  _buildPhysics() {
    const shape = new CANNON.Box(new CANNON.Vec3(0.3, 0.1, 0.5));
    this.body = new CANNON.Body({
      mass: this.typeData.mass,
      shape,
      linearDamping: 0.1,
      angularDamping: 0.5,
      material: new CANNON.Material('drone')
    });
    this.body.position.set(0, 3, 0);
    this.physicsWorld.addBody(this.body);
  }

  setInput(input) {
    if (!this.motorsOn || !this.armed) return;
    this.throttle = input.throttle;
    this.pitch = input.pitch;
    this.roll = input.roll;
    this.yaw = input.yaw;
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
  }

  setZoom(level) {
    this.zoomLevel = Math.max(1, Math.min(10, level));
  }

  update(dt) {
    if (!this.body || !this.mesh) return;

    // Physik berechnen
    if (this.physics) {
      this.physics.update(dt, { throttle: this.throttle, pitch: this.pitch, roll: this.roll, yaw: this.yaw });
    }

    // Mesh-Position aus Physik übernehmen
    this.mesh.position.copy(this.body.position);
    this.mesh.quaternion.copy(this.body.quaternion);

    // Akku entladen
    if (this.motorsOn) {
      this.battery = Math.max(0, this.battery - 0.1 * dt);
      if (this.battery <= 0) {
        this.motorsOn = false;
        this.armed = false;
      }
    }

    // Signal-Simulation (leichtes Rauschen, Entfernung abhängig)
    const dist = this.body.position.length();
    this.signal = Math.max(10, 100 - Math.min(dist / 50, 40) + (Math.random() * 4 - 2));

    // Motor-Glows aktualisieren
    const active = this.motorsOn && this.armed;
    const time = Date.now() * 0.01;
    this.motorGlows.forEach((glow, i) => {
      glow.material.opacity = active ? (0.4 + Math.sin(time + i) * 0.3) : 0;
      glow.material.color.setHex(active ? 0x00ff00 : 0x333333);
    });

    // Propeller-Drehzahl visual
    if (active) {
      this.mesh.children.forEach((child) => {
        if (child.geometry && child.geometry.attributes.position) {
          // Propeller sind Box-Geometries mit einem bestimmten Muster
        }
      });
    }
  }

  getPosition() {
    return this.body ? this.body.position.clone() : new THREE.Vector3();
  }

  getVelocity() {
    return this.body ? this.body.velocity.clone() : new CANNON.Vec3(0, 0, 0);
  }

  getSpeedKmh() {
    if (!this.body) return 0;
    const v = this.body.velocity;
    return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) * 3.6;
  }

  getAltitude() {
    if (!this.body) return 0;
    return Math.max(0, this.body.position.y);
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
