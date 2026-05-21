import { BOMB, PLANE } from '../config.js';

export function aabbOverlap(a, b) {
  if (!a || !b || a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) {
    return false;
  }
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function rect(x, y, width, height) {
  return { x, y, width, height };
}

/** Synlig kropp – krasch när denna ruta skär ett hus. */
export function getPlaneHitbox(plane) {
  const { spriteW, spriteH, hitbox } = PLANE;
  const ix = hitbox?.insetX ?? 0;
  const iy = hitbox?.insetY ?? 0;
  const wr = hitbox?.widthRatio ?? 1;
  const hr = hitbox?.heightRatio ?? 1;
  return rect(
    plane.x + spriteW * ix,
    plane.y + spriteH * iy,
    spriteW * wr,
    spriteH * hr,
  );
}

/**
 * GAME OVER: planet krockar när hitboxen överlappar byggnad (inte “flyger ovanför”).
 */
export function checkPlaneBuildingCrash(plane, buildings) {
  const hitbox = getPlaneHitbox(plane);

  for (const building of buildings) {
    if (building.destroyed) continue;
    const bounds = building.bounds;
    if (!bounds) continue;
    if (aabbOverlap(hitbox, bounds)) {
      return building;
    }
  }

  return null;
}

/** Bombens undersida når toppen av byggnaden i samma kolumn. */
export function checkBombHitsBuildingTop(bomb, building) {
  if (!bomb.active || building.destroyed) return false;
  if (bomb.lockX !== building.x) return false;

  const bombBottom = bomb.y + BOMB.height;
  return bombBottom >= building.y;
}
