/**
 * Ultimate Drone Simulator - Drohnen-Flugphysik
 * Realistische Quadrocopter-Dynamik mit Schub, Gier, Nick, Rollen
 */

import * as CANNON from 'cannon-es';
import { CONFIG } from '../../config.js';

export class DronePhysics {
  constructor(drone, body, config) {
    this.drone = drone;
    this.body = body;
    this.config = config;
    this.P = config.PHYSICS;

    // PID-Regler-Zustände
    this.integral = { roll: 0, pitch: 0, yaw: 0 };
    this.lastError = { roll: 0, pitch: 0, yaw: 0 };
  }

  update(dt, input) {
    const { throttle, pitch, roll, yaw } = input;
    const P = this.P;
    const body = this.body;

    // Zielwinkel basierend auf Eingabe
    const targetRoll = roll * P.MAX_TILT;
    const targetPitch = pitch * P.MAX_TILT;

    // Aktuelle Winkel aus Quaternion extrahieren (vereinfacht über Euler)
    const euler = new CANNON.Vec3();
    body.quaternion.toEuler(euler);

    // PID für Roll
    const rollError = targetRoll - euler.z;
    this.integral.roll += rollError * dt;
    const rollDerivative = (rollError - this.lastError.roll) / dt;
    const rollPID = P.PID_P * rollError + P.PID_I * this.integral.roll + P.PID_D * rollDerivative;
    this.lastError.roll = rollError;

    // PID für Pitch
    const pitchError = targetPitch - euler.x;
    this.integral.pitch += pitchError * dt;
    const pitchDerivative = (pitchError - this.lastError.pitch) / dt;
    const pitchPID = P.PID_P * pitchError + P.PID_I * this.integral.pitch + P.PID_D * pitchDerivative;
    this.lastError.pitch = pitchError;

    // Yaw-Regelung (Direkte Drehmoment-Anwendung)
    const yawTorque = yaw * 8;

    // Schub berechnen (Hover = 0.5 bei 4 Motoren)
    const hoverThrottle = 0.5;
    const totalThrust = (throttle * 2) * P.THRUST_MAX * 4; // 4 Motoren
    const hoverForce = P.DRONE_MASS * P.GRAVITY;

    // Kraft anwenden (nach oben in Drohnen-Lokalrichtung)
    const up = new CANNON.Vec3(0, 1, 0);
    body.quaternion.vmult(up, up);
    const liftForce = totalThrust - hoverForce;
    body.applyForce(up.scale(liftForce), body.position);

    // Drehmomente für Nick/Rollen/Gier
    // Roll um X-Achse, Pitch um Y (vereinfacht), Yaw um Z
    body.applyTorque(new CANNON.Vec3(pitchPID * 2, rollPID * 2, yawTorque));

    // Luftwiderstand (Dämpfung)
    body.velocity.scale(1 - P.DRAG_COEFFICIENT * 0.05, body.velocity);

    // Wind-Einfluss aus der Welt
    if (this.drone.game && this.drone.game.world && this.drone.game.world.weather) {
      // Wind wirkt als leichte konstante Kraft
      const wind = this.drone.game.world.weather; // Platzhalter
    }
  }
}
