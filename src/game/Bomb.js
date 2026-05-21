import { BOMB, GROUND_Y } from '../config.js';
import { rect } from '../systems/collision.js';

/** Max en bomb i luften. Borrar max 6 våningar per släpp. */
export class Bomb {
  constructor() {
    this.reset();
  }

  reset() {
    this.active = false;
    this.lockX = 0;
    this.y = 0;
    this.drilling = false;
    this.drillingBuilding = null;
    this.floorsRemoved = 0;
  }

  get inAir() {
    return this.active;
  }

  /** Släpp klart – ny bomb kan släppas (träff klar eller miss på marken). */
  deactivate() {
    this.active = false;
    this.drilling = false;
    this.drillingBuilding = null;
  }

  drop(columnX, y) {
    if (this.active) return false;
    this.active = true;
    this.lockX = columnX;
    this.y = y;
    this.drilling = false;
    this.drillingBuilding = null;
    this.floorsRemoved = 0;
    return true;
  }

  update(dt) {
    if (!this.active || this.drilling) return;

    this.y += BOMB.fallSpeed * dt;

    if (this.y + BOMB.height >= GROUND_Y) {
      this.deactivate();
    }
  }

  get centerX() {
    return this.lockX + BOMB.width / 2;
  }

  get bottom() {
    return this.y + BOMB.height;
  }

  get bounds() {
    return rect(this.lockX, this.y, BOMB.width, BOMB.height);
  }
}
