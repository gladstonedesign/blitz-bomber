/** roof_tops_2.png – 4 tak × 60×36 px (totalt 240×36) */
export const ROOF_SHEET_SIZE = { w: 240, h: 36 };

export const ROOF_TILE_SRC = { w: 60, h: 36 };

export const BUILDING_ROOF_TILES = [0, 1, 2, 3].map((i) => ({
  sx: i * ROOF_TILE_SRC.w,
  sy: 0,
  sw: ROOF_TILE_SRC.w,
  sh: ROOF_TILE_SRC.h,
}));

export function getBuildingRoofTile(roofType) {
  const idx = Math.min(Math.max(0, roofType | 0), BUILDING_ROOF_TILES.length - 1);
  return BUILDING_ROOF_TILES[idx];
}
