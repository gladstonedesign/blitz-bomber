import bombUrl from '../../assets/sprites/bomb.svg';
import airplaneUrl from '../../assets/sprites/airplane.svg';
import propellerUrl from '../../assets/sprites/Propeller.svg';
import buildingsUrl from '../../assets/sprites/building_floors_2.png';
import roofsUrl from '../../assets/sprites/roof_tops_2.png';
import cloud1Url from '../../assets/sprites/cloud_1.svg';
import cloud2Url from '../../assets/sprites/cloud_2.svg';
import cloud3Url from '../../assets/sprites/cloud_3.svg';
import cloud4Url from '../../assets/sprites/cloud_4.svg';
import { BUILDING_FLOOR_TILES } from './buildingAtlas.js';
import { BUILDING_ROOF_TILES } from './roofAtlas.js';

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Kunde inte ladda sprite: ${url}`));
    img.src = url;
  });
}

/** Laddar alla sprites (SVG/PNG) som ska ritas på canvas. */
export async function loadSprites() {
  const [bomb, airplane, propeller, buildingsSheet, roofsSheet, c1, c2, c3, c4] =
    await Promise.all([
      loadImage(bombUrl),
      loadImage(airplaneUrl),
      loadImage(propellerUrl),
      loadImage(buildingsUrl),
      loadImage(roofsUrl),
      loadImage(cloud1Url),
      loadImage(cloud2Url),
      loadImage(cloud3Url),
      loadImage(cloud4Url),
    ]);

  return {
    bomb,
    airplane,
    propeller,
    clouds: [c1, c2, c3, c4],
    buildings: {
      sheet: buildingsSheet,
      floors: BUILDING_FLOOR_TILES,
    },
    roofs: {
      sheet: roofsSheet,
      tiles: BUILDING_ROOF_TILES,
    },
  };
}
