/**
 * Ultimate Drone Simulator - XP- und Levelsystem
 * Vergütet Flüge, Erkundung und Missionen mit Erfahrungspunkten
 */

export class XPSystem {
  constructor(game) {
    this.game = game;
    this.xp = 0;
    this.level = 1;
    this.xpToNext = 100;
  }

  addXP(amount, reason) {
    this.xp += amount;
    if (amount > 0) this.game.hud.addSystemMessage(`+${amount} XP (${reason})`, 'success');

    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.xpToNext = Math.floor(this.xpToNext * 1.5);
      this.game._log(`Level aufgestiegen: ${this.level}!`, 'success');
      this.game.hud.addSystemMessage(`LEVEL AUFSTIEG: ${this.level}`, 'success');
    }
  }

  update(dt) {
    // Passiver XP für Flugzeit (sehr wenig)
    if (this.game.drone && this.game.drone.motorsOn) {
      // alle 10 Sekunden 1 XP
      this._tick = (this._tick || 0) + dt;
      if (this._tick >= 10) {
        this._tick = 0;
        this.addXP(1, 'Flugzeit');
      }
    }
  }

  getStats() {
    return { xp: this.xp, level: this.level, xpToNext: this.xpToNext };
  }
}
