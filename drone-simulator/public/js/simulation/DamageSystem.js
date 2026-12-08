/**
 * Ultimate Drone Simulator - Schadenssystem
 * Verarbeitet Kollisionen, Treffer und visuelle Schäden an Drohnen und Gebäuden
 */

import * as THREE from 'three';

export class DamageSystem {
  constructor(game) {
    this.game = game;
    this.collisionThreshold = 8; // m/s bei dem Schaden entsteht
  }

  update(dt) {
    const drone = this.game.drone;
    if (!drone || !drone.body) return;

    // Einfache Kollisions-Erkennung über Physik-Kontakte
    const world = this.game.physicsWorld;
    world.broadphase.collisionPairs.forEach((pair) => {
      const b1 = pair.bodyA;
      const b2 = pair.bodyB;

      // Drohne gegen Gebäude
      if (b1 === drone.body || b2 === drone.body) {
        const other = b1 === drone.body ? b2 : b1;
        const building = this.game.world.buildings.find(b => b.body === other);
        if (building) {
          const relVel = drone.body.velocity.length();
          if (relVel > this.collisionThreshold) {
            const dmg = Math.min(30, (relVel - this.collisionThreshold) * 2);
            drone.health = Math.max(0, drone.health - dmg);
            building.applyDamage(dmg);
            this.game._log(`Kollision! Schaden: ${dmg.toFixed(0)}`, 'danger');
            this.game.xpSystem.addXP(-10, 'Kollision');
          }
        }
      }
    });

    // Drohne zerstört?
    if (drone.health <= 0 && drone.motorsOn) {
      drone.motorsOn = false;
      drone.armed = false;
      this.game._log('Drohne zerstört – Notlandung', 'danger');
    }
  }
}
