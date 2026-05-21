import { BOMB, BUILDING, FLOORS_PER_BOMB_HIT } from '../config.js';
import { aabbOverlap } from './collision.js';

function emitFloorHit(bomb, building, events) {
  const strip = building.getTopBlockStrip();
  building.damageOne();
  bomb.floorsRemoved += 1;
  bomb.y = building.y - BOMB.height;

  events.push({
    building,
    strip,
    bombX: bomb.centerX,
    floorIndex: Math.min(bomb.floorsRemoved - 1, 5),
    buildingDestroyed: building.destroyed,
  });
}

function stopDrilling(bomb) {
  bomb.drilling = false;
  bomb.drillingBuilding = null;
}

/** Efter max 6 våningar eller hus borta – bomben försvinner (VIC-beteende). */
function finishBombDrop(bomb) {
  stopDrilling(bomb);
  bomb.deactivate();
}

/**
 * Bomben faller lodrätt genom huset och tar en våning i taget
 * (max 6), i samma hastighet som i fri fall – som VIC City Bomber.
 */
export function updateBombDrilling(bomb, buildings, dt) {
  const events = [];
  if (!bomb.active) return { events };

  if (bomb.floorsRemoved >= FLOORS_PER_BOMB_HIT) {
    finishBombDrop(bomb);
    return { events };
  }

  const building = buildings.find(
    (b) => !b.destroyed && b.x === bomb.lockX,
  );

  if (!building) {
    stopDrilling(bomb);
    return { events };
  }

  if (!bomb.drilling) {
    if (bomb.floorsRemoved >= FLOORS_PER_BOMB_HIT) {
      return { events };
    }
    if (aabbOverlap(bomb.bounds, building.bounds)) {
      bomb.drilling = true;
      bomb.drillingBuilding = building;
      bomb.lockX = building.x;
      bomb.y = building.y - BOMB.height;
    } else {
      return { events };
    }
  }

  bomb.y += BOMB.drillSpeed * dt;

  while (
    !building.destroyed &&
    bomb.floorsRemoved < FLOORS_PER_BOMB_HIT &&
    bomb.bottom >= building.y + BUILDING.blockHeight
  ) {
    emitFloorHit(bomb, building, events);
  }

  if (building.destroyed || bomb.floorsRemoved >= FLOORS_PER_BOMB_HIT) {
    finishBombDrop(bomb);
  }

  return { events };
}
