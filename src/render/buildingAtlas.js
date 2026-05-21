/** building_floors_2.png – 4 hustyper × 60×36 px (totalt 240×36) */
export const BUILDING_SHEET_SIZE = { w: 240, h: 36 };

/** Källruta i PNG – skalas till spelkolumnbredd × BLOCK_SIZE vid ritning */
export const FLOOR_TILE_SRC = { w: 60, h: 36 };

/** En våningsruta per hustyp (0–3), vänster till höger i sheet */
export const BUILDING_FLOOR_TILES = [0, 1, 2, 3].map((i) => ({
  sx: i * FLOOR_TILE_SRC.w,
  sy: 0,
  sw: FLOOR_TILE_SRC.w,
  sh: FLOOR_TILE_SRC.h,
}));

export function getBuildingFloorTile(styleType) {
  const idx = Math.min(Math.max(0, styleType | 0), BUILDING_FLOOR_TILES.length - 1);
  return BUILDING_FLOOR_TILES[idx];
}
