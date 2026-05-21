/**
 * Tar bort översta våningen på alla hus som fortfarande har våningar kvar.
 * @returns {{ strip: object, centerX: number }[]}
 */
export function stripTopFloorFromAllBuildings(buildings) {
  const hits = [];

  for (const building of buildings) {
    if (building.destroyed) continue;

    const strip = building.getTopBlockStrip();
    const centerX = building.x + building.width / 2;
    building.damageOne();
    hits.push({ strip, centerX });
  }

  return hits;
}
