/**
 * Ultimate Drone Simulator - Hauptspiel-Engine
 * Orchestriert alle Subsysteme (Welt, Drohne, UI, Physik, Multiplayer)
 */

import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { CONFIG, CONTROLS } from '../config.js';
import { Input } from './Input.js';
import { World } from '../world/World.js';
import { Drone } from '../drone/Drone.js';
import { Camera } from '../drone/Camera.js';
import { HUD } from '../ui/HUD.js';
import { Menu } from '../ui/Menu.js';
import { Network } from '../multiplayer/Network.js';
import { XPSystem } from '../simulation/XPSystem.js';
import { DamageSystem } from '../simulation/DamageSystem.js';

export class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.container = document.getElementById('game-container');
    this.isRunning = false;
    this.isPaused = false;
    this.lastTime = 0;
    this.deltaTime = 0;
    this.fps = 60;

    // Three.js
    this.scene = null;
    this.camera = null;
    this.renderer = null;

    // Physik (Cannon-ES)
    this.physicsWorld = null;

    // Subsysteme
    this.input = null;
    this.world = null;
    this.drone = null;
    this.gameCamera = null;
    this.hud = null;
    this.menu = null;
    this.network = null;
    this.xpSystem = null;
    this.damageSystem = null;

    // Zustand
    this.state = 'MENU'; // MENU, PLAYING, PAUSED
    this.selectedDroneType = 'civilexplorer';

    // Lade-Fortschritt
    this.loaderProgress = 0;
    this.loaderElement = document.getElementById('loader');
    this.loaderProgressBar = document.querySelector('.loader-progress');

    this._init();
  }

  _init() {
    try {
      this._setupThreeJS();
      this._setupPhysics();
      this._setupSystems();
      this._setupEventListeners();

      // Lade-Simulation abschließen
      this._completeLoading();

      // Hauptschleife starten
      this.lastTime = performance.now();
      this.isRunning = true;
      this._animate(0);

      this._log('Spiel-Engine initialisiert', 'success');
    } catch (err) {
      console.error('[Game] Initialisierungsfehler:', err);
      this._log('Initialisierungsfehler: ' + err.message, 'danger');
    }
  }

  _setupThreeJS() {
    // Szene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0d14);
    this.scene.fog = new THREE.FogExp2(0x0a0d14, 0.0015);

    // Kamera (wird vom Camera-System gesteuert)
    this.camera = new THREE.PerspectiveCamera(70, this.container.clientWidth / this.container.clientHeight, 0.1, 2000);
    this.camera.position.set(0, 10, 15);
    this.camera.lookAt(0, 0, 0);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Umgebungslicht + Sonne
    this.ambientLight = new THREE.AmbientLight(0x404060, 0.6);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.2);
    this.sunLight.position.set(100, 150, 60);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 500;
    this.sunLight.shadow.camera.left = -200;
    this.sunLight.shadow.camera.right = 200;
    this.sunLight.shadow.camera.top = 200;
    this.sunLight.shadow.camera.bottom = -200;
    this.scene.add(this.sunLight);

    // Fenster-Resize
    window.addEventListener('resize', () => this._onResize());
  }

  _setupPhysics() {
    this.physicsWorld = new CANNON.World();
    this.physicsWorld.gravity.set(0, -CONFIG.PHYSICS.GRAVITY, 0);
    this.physicsWorld.broadphase = new CANNON.NaiveBroadphase();
    this.physicsWorld.solver.iterations = 10;
  }

  _setupSystems() {
    this.input = new Input(this.canvas, CONFIG, CONTROLS);
    this.world = new World(this, this.scene, this.physicsWorld);
    this.drone = new Drone(this, this.scene, this.physicsWorld);
    this.gameCamera = new Camera(this, this.camera);
    this.hud = new HUD(this);
    this.menu = new Menu(this);
    this.network = new Network(this);
    this.xpSystem = new XPSystem(this);
    this.damageSystem = new DamageSystem(this);
  }

  _setupEventListeners() {
    // Menü-Buttons
    document.getElementById('btn-start-flight').addEventListener('click', () => this._startFlight());
    document.getElementById('btn-tutorial').addEventListener('click', () => this._startFlight(true));
    document.getElementById('btn-back-to-main').addEventListener('click', () => this.menu.showScreen('main'));
    document.getElementById('btn-confirm-drone').addEventListener('click', () => this._confirmDrone());
    document.getElementById('btn-settings-back').addEventListener('click', () => this.menu.showScreen('main'));
    document.getElementById('btn-settings-save').addEventListener('click', () => this.menu.saveSettings());

    // Drohnen-Karten Auswahl
    document.querySelectorAll('.drone-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.drone-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        this.selectedDroneType = card.dataset.type;
      });
    });

    // Menü-Navigation
    document.querySelectorAll('.menu-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const screen = btn.dataset.screen;
        if (screen) this.menu.showScreen(screen);
        document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    // Tastatur-Menü
    this.input.onKeyDown('KeyM', () => {
      if (this.state === 'PLAYING') this.pause();
      else if (this.state === 'PAUSED') this.resume();
    });
  }

  _completeLoading() {
    this.loaderProgress = 100;
    this.loaderProgressBar.style.width = '100%';
    setTimeout(() => {
      this.loaderElement.style.opacity = '0';
      setTimeout(() => { this.loaderElement.style.display = 'none'; }, 500);
    }, 400);
  }

  _startFlight(isTutorial = false) {
    this.state = 'PLAYING';
    this.menu.hide();
    document.getElementById('hud').classList.remove('hidden');

    this.world.generate();
    this.drone.spawn(this.selectedDroneType);
    this.network.connect();

    this._log(`Flug gestartet${isTutorial ? ' (Tutorial)' : ''}`, 'success');
    this.xpSystem.addXP(50, 'Flug gestartet');
  }

  _confirmDrone() {
    this._startFlight();
  }

  pause() {
    this.state = 'PAUSED';
    this.isPaused = true;
    this.menu.show();
  }

  resume() {
    this.state = 'PLAYING';
    this.isPaused = false;
    this.menu.hide();
  }

  _onResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  _log(message, type = 'info') {
    this.hud && this.hud.addSystemMessage(message, type);
    console.log(`[Game] ${message}`);
  }

  _animate(currentTime) {
    if (!this.isRunning) return;
    requestAnimationFrame((t) => this._animate(t));

    this.deltaTime = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;
    this.fps = this.deltaTime > 0 ? Math.round(1 / this.deltaTime) : 60;

    if (this.state === 'PLAYING' && !this.isPaused) {
      this._update(this.deltaTime);
    }

    this._render();
  }

  _update(dt) {
    // Eingaben verarbeiten
    this.input.update(dt);

    // Welt updaten (Wetter, Tag/Nacht)
    this.world.update(dt);

    // Drohnen-Physik
    this.drone.update(dt);

    // Kamera
    this.gameCamera.update(dt);

    // Physik-Welt schrittweise voran
    if (this.physicsWorld) {
      this.physicsWorld.step(1 / 60, dt, 3);
    }

    // Schadenssystem
    this.damageSystem.update(dt);

    // XP-System
    this.xpSystem.update(dt);

    // Multiplayer
    this.network.update(dt);

    // HUD
    this.hud.update(dt);

    // Mini-Map
    this._updateMinimap();
  }

  _updateMinimap() {
    const canvas = document.getElementById('minimap-canvas');
    if (!canvas || !this.drone || !this.drone.mesh) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const scale = 0.16; // Pixel pro Meter

    // Spieler-Drohne (Mitte)
    ctx.fillStyle = '#00d97a';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();

    // Richtung anzeigen
    if (this.drone.mesh) {
      const angle = this.drone.mesh.rotation.y;
      ctx.strokeStyle = '#00d97a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(angle) * 14, cy - Math.cos(angle) * 14);
      ctx.stroke();
    }

    // Geländegrenzen
    ctx.strokeStyle = 'rgba(0, 170, 255, 0.25)';
    ctx.strokeRect(cx - CONFIG.WORLD_SIZE * scale / 2, cy - CONFIG.WORLD_SIZE * scale / 2, CONFIG.WORLD_SIZE * scale, CONFIG.WORLD_SIZE * scale);
  }

  _render() {
    if (!this.renderer || !this.scene || !this.camera) return;
    this.renderer.render(this.scene, this.camera);
  }
}

// Globale Instanz
window.game = null;
