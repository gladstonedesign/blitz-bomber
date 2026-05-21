import { BLOCK_SIZE, GAME_WIDTH, GROUND_Y, PLANE, WIN } from '../config.js';
import { getPlaneSpeed } from './level.js';
import { getPlaneHitbox, rect } from '../systems/collision.js';

export class Plane {
  constructor() {
    this.reset();
  }

  reset(speed = getPlaneSpeed(1)) {
    this.x = PLANE.startX;
    this.y = PLANE.startY;
    this.speed = speed;
    this.lap = 0;
    this.alive = true;
    this.landed = false;
    this.landingInProgress = false;
    this.landT = 0;
    this.landFromX = 0;
    this.landFromY = 0;
  }

  get winX() {
    return GAME_WIDTH - PLANE.spriteW - WIN.planeMarginRight;
  }

  get winY() {
    return GROUND_Y - PLANE.spriteH;
  }

  get bottom() {
    const hb = getPlaneHitbox(this);
    return hb.y + hb.height;
  }

  snapToWinPose() {
    this.landed = true;
    this.landingInProgress = false;
    this.x = this.winX;
    this.y = this.winY;
  }

  beginSoftLanding() {
    this.landingInProgress = true;
    this.landed = false;
    this.landT = 0;
    this.landFromX = this.x;
    this.landFromY = this.y;
  }

  updateSoftLanding(dt) {
    if (!this.landingInProgress) return false;

    this.landT += dt;
    const u = Math.min(1, this.landT / WIN.landDuration);
    const e = u * u * (3 - 2 * u);

    const toX = this.winX;
    const toY = this.winY;
    const ctrlX = this.landFromX + (toX - this.landFromX) * 0.55;
    const ctrlY = this.landFromY + WIN.landArcDrop;

    const inv = 1 - e;
    this.x =
      inv * inv * this.landFromX + 2 * inv * e * ctrlX + e * e * toX;
    this.y =
      inv * inv * this.landFromY + 2 * inv * e * ctrlY + e * e * toY;

    if (u >= 1) {
      this.snapToWinPose();
      return true;
    }
    return false;
  }

  update(dt) {
    if (!this.alive || this.landed || this.landingInProgress) return;

    this.x += this.speed * dt;

    /** VIC-20: vid högerkant – tillbaka till vänster, en flygrad ned */
    if (this.x >= GAME_WIDTH) {
      this.x = PLANE.startX;
      this.y += PLANE.rowStep;
      this.lap += 1;
    }
  }

  get bounds() {
    return getPlaneHitbox(this);
  }
}
