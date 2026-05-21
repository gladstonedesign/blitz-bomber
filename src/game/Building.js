import { BUILDING, GROUND_Y } from '../config.js';
import { rollBuildingFloors } from './level.js';
import { rect } from '../systems/collision.js';

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export class Building {
  constructor(x, width, blockCount, styleType, roofType) {
    this.x = x;
    this.width = width;
    this.baseY = GROUND_Y;
    this.blockHeight = BUILDING.blockHeight;
    this.totalBlocks = blockCount;
    this.aliveBlocks = blockCount;
    this.hitCount = 0;
    /** 0–3: fasad från building_floors_2.png */
    this.styleType = styleType;
    /** 0–3: tak från roof_tops_2.png */
    this.roofType = roofType;
  }

  static createAt(x, width = BUILDING.columnWidth, level = 1) {
    const blocks = rollBuildingFloors(level);
    const styleType = randInt(0, 3);
    const roofType = randInt(0, 3);
    return new Building(x, width, blocks, styleType, roofType);
  }

  get roofHeight() {
    return this.aliveBlocks > 0 ? BUILDING.roofHeight : 0;
  }

  get height() {
    return this.aliveBlocks * this.blockHeight + this.roofHeight;
  }

  get y() {
    return this.baseY - this.height;
  }

  get destroyed() {
    return this.aliveBlocks <= 0;
  }

  get bounds() {
    if (this.destroyed || this.height <= 0) return null;
    return rect(this.x, this.y, this.width, this.height);
  }

  damageOne() {
    if (this.destroyed) return 0;
    this.aliveBlocks -= 1;
    return 1;
  }

  /**
   * Drar av exakt `count` våningar; om färre kvar blir höjden 0.
   * @returns {number} antal borttagna våningar
   */
  damageFloors(count) {
    if (this.destroyed) return 0;

    this.hitCount += 1;
    const before = this.aliveBlocks;

    if (this.aliveBlocks <= count) {
      this.aliveBlocks = 0;
    } else {
      this.aliveBlocks -= count;
    }

    return before - this.aliveBlocks;
  }

  /** Rektangel för den översta delen som förstörs vid nästa träff */
  getTopDamageStrip(floorsToRemove) {
    const floors = Math.min(floorsToRemove, this.aliveBlocks);
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: floors * this.blockHeight,
    };
  }

  getTopBlockStrip() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.blockHeight,
    };
  }
}
