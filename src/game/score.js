import { BLOCK_SIZE, GROUND_Y } from '../config.js';
import { getPlaneHitbox } from '../systems/collision.js';

/**
 * Retro-poäng per nivå N:
 * - N p per borttagen våning
 * - N×5 p per flygrad kvar till marken när sista huset är borta
 * - N×10 p nivåbonus vid landning
 */
export function getFloorPoints(level) {
  return Math.max(1, level | 0);
}

export function getAltitudeRowPoints(level, rowCount) {
  const rows = Math.max(0, rowCount | 0);
  return rows * getFloorPoints(level) * 5;
}

export function getLevelBonus(level) {
  return getFloorPoints(level) * 10;
}

/** Antal BLOCK_SIZE-rader från planet till marknivå. */
export function countAltitudeRowsToGround(plane) {
  const hb = getPlaneHitbox(plane);
  const bottom = hb.y + hb.height;
  return Math.max(0, Math.floor((GROUND_Y - bottom) / BLOCK_SIZE));
}
