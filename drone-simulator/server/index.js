/**
 * Ultimate Drone Simulator - Multiplayer Server
 * Saubere, erweiterbare Server-Architektur mit Socket.io
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

// Statische Client-Dateien ausliefern
const publicPath = path.join(__dirname, '../public');
app.use(express.static(publicPath));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingTimeout: 60000,
  pingInterval: 25000
});

// ---- Spielzustand (Serverseitig) ----
const players = new Map();      // socket.id -> Player
const drones = new Map();       // droneId -> DroneState
const worldState = {
  timeOfDay: 14,
  weather: 'clear',
  temperature: 18,
  wind: { x: 0, z: 0, strength: 0 },
  updatedAt: Date.now()
};

const CONFIG = {
  TICK_RATE: 30,
  MAX_PLAYERS: 50,
  DRONE_UPDATE_INTERVAL: 50
};

function createPlayer(socketId, name) {
  return {
    id: socketId,
    name: name || `Pilot-${socketId.slice(0, 4)}`,
    color: `#${Math.floor(Math.random()*16777215).toString(16).padStart(6, '0')}`,
    xp: 0,
    level: 1,
    droneId: null,
    connectedAt: Date.now(),
    lastPing: Date.now(),
    position: { x: 0, y: 10, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    stats: { flightTime: 0, distance: 0, missions: 0 }
  };
}

function createDroneState(ownerId, type = 'civilexplorer') {
  return {
    id: uuidv4(),
    ownerId: ownerId,
    type: type,
    position: { x: 0, y: 5, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    battery: 100,
    signal: 100,
    health: 100,
    armed: false,
    motorsOn: false,
    throttle: 0,
    pitch: 0,
    roll: 0,
    yaw: 0,
    cameraMode: 'fpv',
    zoom: 1,
    lastUpdate: Date.now()
  };
}

// ---- Socket.io ----
io.on('connection', (socket) => {
  console.log(`[Server] Client verbunden: ${socket.id}`);

  socket.on('player:join', (data) => {
    const player = createPlayer(socket.id, data && data.name);
    players.set(socket.id, player);
    socket.emit('player:joined', { playerId: socket.id, player, worldState });
    console.log(`[Server] Spieler registriert: ${player.name} (${socket.id})`);
  });

  socket.on('drone:spawn', (data) => {
    const player = players.get(socket.id);
    if (!player) return;
    const droneType = (data && data.type) || 'civilexplorer';
    const drone = createDroneState(socket.id, droneType);
    drones.set(drone.id, drone);
    player.droneId = drone.id;
    socket.emit('drone:spawned', { droneId: drone.id, drone, player });
    io.emit('world:dronesUpdate', Array.from(drones.entries()).map(([id, d]) => ({ id, ...d })));
  });

  socket.on('drone:input', (data) => {
    const player = players.get(socket.id);
    if (!player || !player.droneId) return;
    const drone = drones.get(player.droneId);
    if (!drone) return;

    if (data.throttle !== undefined) drone.throttle = Math.max(0, Math.min(1, data.throttle));
    if (data.pitch !== undefined) drone.pitch = Math.max(-1, Math.min(1, data.pitch));
    if (data.roll !== undefined) drone.roll = Math.max(-1, Math.min(1, data.roll));
    if (data.yaw !== undefined) drone.yaw = Math.max(-1, Math.min(1, data.yaw));
    if (data.armed !== undefined) drone.armed = !!data.armed;
    if (data.motorsOn !== undefined) drone.motorsOn = !!data.motorsOn;
    if (data.cameraMode !== undefined) drone.cameraMode = data.cameraMode;
    if (data.zoom !== undefined) drone.zoom = Math.max(1, Math.min(10, data.zoom));

    drone.lastUpdate = Date.now();

    const dt = 1 / CONFIG.TICK_RATE;
    const forceFactor = 15;
    drone.velocity.x += drone.roll * forceFactor * dt;
    drone.velocity.z += drone.pitch * forceFactor * dt;
    if (drone.motorsOn && drone.armed) {
      drone.velocity.y += (drone.throttle - 0.5) * 12 * dt;
    }
    if (!drone.motorsOn || !drone.armed) {
      drone.velocity.y -= 9.81 * dt * 0.5;
    }
    if (drone.position.y < 0.5) {
      drone.position.y = 0.5;
      drone.velocity.y = Math.max(0, drone.velocity.y);
    }

    drone.position.x += drone.velocity.x * dt;
    drone.position.y += drone.velocity.y * dt;
    drone.position.z += drone.velocity.z * dt;

    drone.rotation.y += drone.yaw * 2 * dt;
    drone.rotation.x += drone.pitch * 1.5 * dt;
    drone.rotation.z += drone.roll * 1.5 * dt;

    if (drone.motorsOn) {
      drone.battery = Math.max(0, drone.battery - 0.15 * dt);
    }
    if (drone.battery <= 0) {
      drone.motorsOn = false;
      drone.armed = false;
    }

    socket.emit('drone:state', { droneId: drone.id, drone });
  });

  socket.on('world:state', () => {
    socket.emit('world:state', worldState);
  });

  socket.on('chat:message', (data) => {
    const player = players.get(socket.id);
    if (!player) return;
    const message = {
      id: uuidv4(),
      playerId: socket.id,
      playerName: player.name,
      playerColor: player.color,
      text: String(data && data.text || '').slice(0, 200),
      timestamp: Date.now()
    };
    io.emit('chat:message', message);
  });

  socket.on('disconnect', () => {
    console.log(`[Server] Client getrennt: ${socket.id}`);
    const player = players.get(socket.id);
    if (player && player.droneId) {
      drones.delete(player.droneId);
      io.emit('drone:removed', { droneId: player.droneId });
    }
    players.delete(socket.id);
  });
});

setInterval(() => {
  worldState.updatedAt = Date.now();
  worldState.wind.x = Math.sin(Date.now() / 5000) * 2;
  worldState.wind.z = Math.cos(Date.now() / 7000) * 2;
  worldState.wind.strength = Math.abs(Math.sin(Date.now() / 10000));
}, 1000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`[Server] Ultimate Drone Simulator laufend auf Port ${PORT}`);
  console.log(`[Server] Verzeichnis: ${publicPath}`);
});

module.exports = { app, server, io };
