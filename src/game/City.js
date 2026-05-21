import { BUILDING_COUNT, PLANE, computeSkylineLayout } from '../config.js';
import { rect } from '../systems/collision.js';
import { Building } from './Building.js';

/**
 * Statisk skyline – 14 hus, lucka ≈ 1/9 av husbredd, marginal vänster/höger.
 */
export class City {
  constructor() {
    this.buildings = [];
    this.layout = computeSkylineLayout();
  }

  reset(level = 1) {
    this.layout = computeSkylineLayout();
    this.buildings = [];

    const { columnWidth, gapWidth, buildingCount, offsetX } = this.layout;
    let x = offsetX;

    for (let i = 0; i < buildingCount; i++) {
      this.buildings.push(Building.createAt(x, columnWidth, level));
      x += columnWidth + gapWidth;
    }

    if (this.buildings.length !== BUILDING_COUNT) {
      console.warn(
        `Expected ${BUILDING_COUNT} buildings, got ${this.buildings.length}`,
      );
    }
  }

  get columnWidth() {
    return this.layout.columnWidth;
  }

  get gapWidth() {
    return this.layout.gapWidth;
  }

  /**
   * Hus som planet horisontellt överlappar (hitbox, inte bara centrum).
   * Vid flera träffar: störst överlapp (t.ex. bredare plan än kolumn).
   */
  findBuildingForBombDrop(plane) {
    const zone = rect(plane.x, plane.y, PLANE.spriteW, PLANE.spriteH);
    let best = null;
    let bestOverlap = 0;

    for (const b of this.buildings) {
      if (b.destroyed) continue;
      const overlap =
        Math.min(zone.x + zone.width, b.x + b.width) -
        Math.max(zone.x, b.x);
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        best = b;
      }
    }

    return best;
  }

  findBuildingAtColumn(columnX) {
    return this.buildings.find(
      (b) => !b.destroyed && b.x === columnX,
    );
  }

  get cleared() {
    return this.buildings.every((b) => b.destroyed);
  }

  get activeBuildings() {
    return this.buildings.filter((b) => b.aliveBlocks > 0);
  }

  /** Tar bort kvarvarande våningsplattor när alla hus är borta */
  clearGroundRemnants() {
    for (const b of this.buildings) {
      b.aliveBlocks = 0;
    }
  }
}
