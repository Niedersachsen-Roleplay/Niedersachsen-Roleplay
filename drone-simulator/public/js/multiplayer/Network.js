/**
 * Ultimate Drone Simulator - Multiplayer-Netzwerk
 * Socket.io-Verbindung zum Server, Spieler- und Drohnen-Synchronisation
 */

import { CONFIG } from '../config.js';
import { io } from 'socket.io-client';

export class Network {
  constructor(game) {
    this.game = game;
    this.socket = null;
    this.connected = false;
    this.playerId = null;
    this.remoteDrones = new Map(); // playerId -> {mesh, body?, data}
    this.scene = game.scene;
    this.physicsWorld = game.physicsWorld;

    this._loadSocketClient();
  }

  _loadSocketClient() {
    // socket.io-client wird über CDN geladen (window.io)
    if (typeof window.io === 'undefined') {
      // Fallback: dynamisches Skript
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/socket.io-client@4.7.2/dist/socket.io.min.js';
      script.onload = () => this._connect();
      document.head.appendChild(script);
    } else {
      this._connect();
    }
  }

  _connect() {
    const url = CONFIG.SOCKET_URL || window.location.origin;
    this.socket = io(url, { transports: ['websocket', 'polling'] });

    this.socket.on('connect', () => {
      this.connected = true;
      this.playerId = this.socket.id;
      this.game._log('Multiplayer verbunden', 'success');
      this.socket.emit('player:join', { name: 'Pilot' });
    });

    this.socket.on('player:joined', (data) => {
      this.playerId = data.playerId;
      this.game.hud.addSystemMessage(`Spieler ${data.player.name} verbunden`, 'info');
    });

    this.socket.on('drone:spawned', (data) => {
      if (data.droneId === this.game.drone?.mesh?.userData?.droneId) return;
      this._spawnRemoteDrone(data);
    });

    this.socket.on('world:dronesUpdate', (drones) => {
      // Remote-Drohnen-Positionen aktualisieren (vereinfacht)
      drones.forEach(d => {
        if (d.ownerId === this.playerId) return;
        this._updateRemoteDrone(d.id, d);
      });
    });

    this.socket.on('drone:removed', (data) => {
      this._removeRemoteDrone(data.droneId);
    });

    this.socket.on('chat:message', (msg) => {
      this.game.hud.addSystemMessage(`[Chat] ${msg.playerName}: ${msg.text}`, 'info');
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
      this.game._log('Verbindung getrennt', 'warning');
    });
  }

  connect() {
    // Wird im Konstruktor aufgerufen; hier für explizite Aufrufe
    if (!this.socket) this._connect();
  }

  sendDroneInput(input) {
    if (!this.connected || !this.socket) return;
    this.socket.emit('drone:input', input);
  }

  spawnRemoteDrone(data) {
    this._spawnRemoteDrone(data);
  }

  _spawnRemoteDrone(data) {
    // Einfache visuelle Repräsentation für andere Spieler
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(0.6, 0.18, 1.0);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xffaa00, emissiveIntensity: 0.3 });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    group.position.set(data.position.x, data.position.y, data.position.z);
    group.userData = { droneId: data.id, ownerId: data.ownerId, isRemote: true };
    this.scene.add(group);
    this.remoteDrones.set(data.id, { group, data });
  }

  _updateRemoteDrone(id, data) {
    const entry = this.remoteDrones.get(id);
    if (!entry) return;
    entry.group.position.set(data.position.x, data.position.y, data.position.z);
    entry.group.rotation.set(data.rotation.x, data.rotation.y, data.rotation.z);
    entry.data = data;
  }

  _removeRemoteDrone(id) {
    const entry = this.remoteDrones.get(id);
    if (entry) {
      this.scene.remove(entry.group);
      entry.group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      this.remoteDrones.delete(id);
    }
  }

  update(dt) {
    if (!this.connected || !this.socket) return;
    if (this.game.drone && this.game.drone.body) {
      const input = {
        throttle: this.game.drone.throttle,
        pitch: this.game.drone.pitch,
        roll: this.game.drone.roll,
        yaw: this.game.drone.yaw,
        armed: this.game.drone.armed,
        motorsOn: this.game.drone.motorsOn,
        cameraMode: this.game.drone.cameraMode,
        zoom: this.game.drone.zoomLevel
      };
      this.sendDroneInput(input);
    }
  }

  disconnect() {
    if (this.socket) this.socket.disconnect();
  }
}
