/** Intern logik-upplösning (VIC-20 / retro 4:3) */
export const GAME_WIDTH = 320;
export const GAME_HEIGHT = 240;

/** Regelverk: en grundenhet i höjdled */
export const MAX_FLOORS = 13;
export const FLOORS_PER_BOMB_HIT = 6;
export const SKY_TOP = 8;
export const GROUND_STRIP = 24;

/** Minst 8–10 block höjd för flygning ovanför högsta huset */
export const SKY_ROWS_ABOVE_BUILDINGS = 9;

export const BLOCK_SIZE = Math.floor(
  (GAME_HEIGHT - SKY_TOP - GROUND_STRIP) /
    (SKY_ROWS_ABOVE_BUILDINGS + MAX_FLOORS),
);

/** Överkant av högsta (13-vånings) hus */
export const BUILDING_SKYLINE_TOP =
  SKY_TOP + SKY_ROWS_ABOVE_BUILDINGS * BLOCK_SIZE;

/** Marknivå – underkant av sista våningsraden */
export const GROUND_Y = BUILDING_SKYLINE_TOP + MAX_FLOORS * BLOCK_SIZE;

export const PLANE = {
  spriteW: BLOCK_SIZE * 3,
  spriteH: BLOCK_SIZE * 2,
  startX: 0,
  startY: SKY_TOP,
  /** Horisontell passage nivå 1 – kalibrerat mot VIC-20 City Bomber (~3 s) */
  targetLapSeconds: 3.0,
  rowStep: BLOCK_SIZE,
  /** Träffyta = synligt plan (vingar/fuselage ned till botten) */
  hitbox: {
    insetX: 0.06,
    insetY: 0.22,
    widthRatio: 0.9,
    heightRatio: 0.78,
  },
  /** Käll-SVG (airplane.svg) – propellerankare i samma koordinatsystem */
  art: {
    srcW: 54,
    srcH: 36,
    propellerAnchorX: 58,
    propellerAnchorY: 18.5,
    propellerSrcW: 3,
    propellerSrcH: 19,
    /** Blinkintervall (ms) – arkad “snurr” i flyg */
    propellerBlinkMs: 50,
    /** Blink vid landning – ökar mot detta, sedan stilla */
    propellerBlinkLandMs: 520,
  },
};

export const LEVEL = {
  /** Planetshastighet per nivå (~4 % per nivå) */
  speedGrowth: 1.03,
  /** Nivå 1 – få 13-våningshus (lättare start) */
  level1MaxHeightChance: 0.006,
  baseMaxHeightChance: 0.04,
  maxHeightChanceStep: 0.028,
  maxHeightChanceCap: 0.52,
};

export const WIN = {
  planeMarginRight: 6,
  personGapFromPlane: 10,
  landDuration: 1.35,
  landArcDrop: BLOCK_SIZE * 2,
  /** Sekunder vinkande gubbe innan poäng + Play Level-knapp */
  summaryDelay: 2,
  /** Paus efter Play Level så spelaren hinner se stads-layouten */
  levelStartDelay: 1,
};

export const BUILDING_COUNT = 14;
export const GAP_RATIO = 1 / 9;
/** Luft vänster/höger – hus ska inte börja i skärmkant */
export const SKYLINE_SIDE_MARGIN = 14;

/**
 * Fyller spelbredden: 14 hus + luckor, marginal vänster/höger.
 */
export function computeSkylineLayout(
  screenWidth = GAME_WIDTH,
  count = BUILDING_COUNT,
  gapRatio = GAP_RATIO,
  sideMargin = SKYLINE_SIDE_MARGIN,
) {
  const gaps = count - 1;
  const usable = screenWidth - 2 * sideMargin;

  let columnWidth = Math.floor(usable / (count + gaps * gapRatio));
  let gapWidth = Math.max(1, Math.round(columnWidth * gapRatio));

  let totalWidth = count * columnWidth + gaps * gapWidth;
  while (totalWidth + count <= usable) {
    columnWidth += 1;
    gapWidth = Math.max(1, Math.round(columnWidth * gapRatio));
    totalWidth = count * columnWidth + gaps * gapWidth;
  }

  while (totalWidth > usable && columnWidth > 1) {
    columnWidth -= 1;
    gapWidth = Math.max(1, Math.round(columnWidth * gapRatio));
    totalWidth = count * columnWidth + gaps * gapWidth;
  }

  let spare = usable - totalWidth;
  if (spare > 0 && gaps > 0) {
    gapWidth += Math.floor(spare / gaps);
    totalWidth = count * columnWidth + gaps * gapWidth;
  }

  return {
    buildingCount: count,
    columnWidth,
    gapWidth,
    totalWidth,
    offsetX: sideMargin,
  };
}

const skyline = computeSkylineLayout();

export const COLUMN_WIDTH = skyline.columnWidth;
export const GAP_WIDTH = skyline.gapWidth;

/** Bomb faller i samma takt i luft och genom hus (~11 rutrader/s) */
export const BOMB = {
  width: COLUMN_WIDTH,
  height: BLOCK_SIZE,
  fallSpeed: BLOCK_SIZE * 11,
  drillSpeed: BLOCK_SIZE * 11,
  maxFloorsPerDrop: FLOORS_PER_BOMB_HIT,
};

export const BUILDING = {
  buildingCount: BUILDING_COUNT,
  columnWidth: COLUMN_WIDTH,
  gapWidth: GAP_WIDTH,
  gapRatio: GAP_RATIO,
  minBlocks: 4,
  maxBlocks: MAX_FLOORS,
  blockHeight: BLOCK_SIZE,
  /** Takhöjd i spelpixlar (källsprite 60×36 skalas ned) */
  roofHeight: 9,
};

/** Poänglogik – se src/game/score.js */
export const SCORE = {
  altitudeRowsPerPoint: 5,
  levelBonusMultiplier: 10,
};

export const COLORS = {
  background: '#ffffff',
  ground: '#44dd44',
  groundDark: '#22aa22',
  plane: '#dd2222',
  bomb: '#3355dd',
  nuclear: '#8844cc',
  building: '#0a0a0a',
  floorLine: '#f0f0f0',
  ui: '#8844cc',
  overlay: '#6633aa',
};
