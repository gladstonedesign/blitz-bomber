import { COLORS } from '../config.js';
import { isMobileDevice } from '../utils/device.js';

const PARTICLES_PER_HIT = isMobileDevice() ? 5 : 8;

/** Partiklar vid bombträff – samma blå som bomben. */
export class HitEffects {
  constructor() {
    this.particles = [];
  }

  clear() {
    this.particles = [];
  }

  spawnFloorHit(strip, bombX) {
    this._spawnParticles(strip, bombX, COLORS.bomb);
  }

  /** Lila partiklar vid nuclear strike */
  spawnNuclearHit(strip, centerX) {
    const count = isMobileDevice() ? 6 : 10;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: centerX + (Math.random() - 0.5) * strip.width,
        y: strip.y + Math.random() * strip.height,
        vx: (Math.random() - 0.5) * 64,
        vy: 16 + Math.random() * 72,
        life: 0.38 + Math.random() * 0.28,
        age: 0,
        color: COLORS.nuclear,
        size: 2 + (Math.random() > 0.35 ? 2 : 1),
      });
    }
  }

  _spawnParticles(strip, bombX, color) {
    for (let i = 0; i < PARTICLES_PER_HIT; i++) {
      this.particles.push({
        x: bombX + (Math.random() - 0.5) * strip.width,
        y: strip.y + Math.random() * strip.height,
        vx: (Math.random() - 0.5) * 48,
        vy: 24 + Math.random() * 56,
        life: 0.32 + Math.random() * 0.22,
        age: 0,
        color,
        size: 2 + (Math.random() > 0.4 ? 1 : 0),
      });
    }
  }

  update(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }
}
