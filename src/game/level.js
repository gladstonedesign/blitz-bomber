import { BUILDING, GAME_WIDTH, LEVEL, PLANE } from '../config.js';

/** Flyghastighet: en skärmvarv på targetLapSeconds, växer med LEVEL.speedGrowth */
export function getPlaneSpeed(level) {
  const lapDistance = GAME_WIDTH - PLANE.startX;
  const base = lapDistance / PLANE.targetLapSeconds;
  return base * LEVEL.speedGrowth ** (level - 1);
}

/** Sannolikhet för 13-våningshus – låg på nivå 1, stiger därefter */
export function getMaxHeightChance(level) {
  if (level <= 1) {
    return LEVEL.level1MaxHeightChance;
  }
  const chance =
    LEVEL.baseMaxHeightChance + (level - 2) * LEVEL.maxHeightChanceStep;
  return Math.min(LEVEL.maxHeightChanceCap, chance);
}

export function rollBuildingFloors(level) {
  if (Math.random() < getMaxHeightChance(level)) {
    return BUILDING.maxBlocks;
  }
  const span = BUILDING.maxBlocks - BUILDING.minBlocks;
  const t = Math.random();
  const bias = t * t;
  return BUILDING.minBlocks + Math.floor(bias * (span + 1));
}
