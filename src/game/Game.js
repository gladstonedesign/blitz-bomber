import { GROUND_Y, PLANE, WIN } from '../config.js';
import {
  countAltitudeRowsToGround,
  getAltitudeRowPoints,
  getFloorPoints,
  getLevelBonus,
} from './score.js';
import { getPlaneSpeed } from './level.js';
import { checkPlaneBuildingCrash } from '../systems/collision.js';
import { updateBombDrilling } from '../systems/updateBombDrilling.js';
import { stripTopFloorFromAllBuildings } from '../systems/nuclearStrike.js';
import {
  loadBestScore,
  resetBestScore as clearStoredBestScore,
  saveBestScore,
} from '../systems/scoreStore.js';
import { HitEffects } from '../effects/HitEffects.js';
import { Plane } from './Plane.js';
import { Bomb } from './Bomb.js';
import { City } from './City.js';

export const GameState = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LANDING: 'landing',
  LEVEL_PREVIEW: 'level_preview',
  GAME_OVER: 'game_over',
  WIN: 'win',
};

export class Game {
  constructor({ input, audio, onHudUpdate }) {
    this.input = input;
    this.audio = audio;
    this.onHudUpdate = onHudUpdate;

    this.plane = new Plane();
    this.bomb = new Bomb();
    this.city = new City();
    this.hitEffects = new HitEffects();

    this.state = GameState.MENU;
    this.currentLevel = 1;
    this.score = 0;
    this.bestScore = loadBestScore();
    this.shakeTime = 0;
    this.winTime = 0;
    this.lastLevelBonus = 0;
    this.lastAltitudeBonus = 0;
    this._altitudeAwarded = false;
    this._hudDomState = '';
    this.pausePressed = false;
    /** Antal nuclear bomber (0 på nivå 1, +1 per klarad nivå) */
    this.nuclearBombs = 0;
    this.levelPreviewTime = 0;
  }

  get shakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const mag = 4 * (this.shakeTime / 0.45);
    return {
      x: (Math.random() - 0.5) * mag * 2,
      y: (Math.random() - 0.5) * mag * 2,
    };
  }

  start() {
    this.currentLevel = 1;
    this.nuclearBombs = 0;
    this.score = 0;
    this.shakeTime = 0;
    this.winTime = 0;
    this.lastLevelBonus = 0;
    this.lastAltitudeBonus = 0;
    this._setupLevel();
    this.state = GameState.PLAYING;
    this._syncHud();
  }

  togglePause() {
    if (this.state === GameState.PLAYING) {
      this.state = GameState.PAUSED;
      this.audio.setEngineActive(false);
    } else if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
    }
    this._syncHud();
  }

  resetBestScore() {
    this.bestScore = clearStoredBestScore();
    this._hudDomState = '';
    this._syncHud();
  }

  handlePrimaryAction() {
    if (this.state === GameState.MENU || this.state === GameState.GAME_OVER) {
      this.start();
      return;
    }
    if (this.state === GameState.WIN) {
      this._beginLevelPreview();
    }
  }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    const engineOn =
      (this.state === GameState.PLAYING || this.state === GameState.LANDING) &&
      this.plane.alive &&
      !this.plane.landed;
    this.audio.setEngineActive(engineOn);

    if (this.state === GameState.PAUSED) {
      const actions = this.input.poll();
      if (actions.pause && !this.pausePressed) {
        this.togglePause();
      }
      this.pausePressed = actions.pause;
      this._syncHud();
      return;
    }

    this.hitEffects.update(dt);

    if (this.state === GameState.MENU) {
      this._syncHud();
      return;
    }

    if (this.state === GameState.LANDING) {
      if (this.plane.updateSoftLanding(dt)) {
        this._finishLevel();
      }
      this._syncHud();
      return;
    }

    if (this.state === GameState.WIN) {
      this.winTime += dt;
      this._syncHud();
      return;
    }

    if (this.state === GameState.LEVEL_PREVIEW) {
      this.levelPreviewTime += dt;
      if (this.levelPreviewTime >= WIN.levelStartDelay) {
        this.state = GameState.PLAYING;
        this.levelPreviewTime = 0;
      }
      this._syncHud();
      return;
    }

    if (this.state !== GameState.PLAYING) {
      this._syncHud();
      return;
    }

    const actions = this.input.poll();

    if (actions.pause && !this.pausePressed) {
      this.togglePause();
    }
    this.pausePressed = actions.pause;

    if (actions.nuclearBomb && this._tryNuclearStrike()) {
      /* nuclear hanteras före vanlig bomb */
    } else if (actions.bombDrop && !this.bomb.inAir) {
      const building = this.city.findBuildingForBombDrop(this.plane);
      if (building) {
        const dropped = this.bomb.drop(
          building.x,
          this.plane.y + PLANE.spriteH,
        );
        if (dropped) this.audio.playBombDrop();
      }
    }

    this.plane.update(dt);

    const floorsBefore = this.bomb.floorsRemoved;
    const bombWasActive = this.bomb.inAir;
    this.bomb.update(dt);

    const { events } = updateBombDrilling(
      this.bomb,
      this.city.buildings,
      dt,
    );
    for (const ev of events) {
      this._awardFloorScore();
      this.hitEffects.spawnFloorHit(ev.strip, ev.bombX);
      this.audio.playBombHit(ev.floorIndex);
    }

    if (this.city.cleared) {
      this._awardAltitudeRows();
      this.city.clearGroundRemnants();
      this._startSoftLanding();
      this._syncHud();
      return;
    }

    this._resolvePlaneCollision();
    this._syncHud();
  }

  _awardFloorScore() {
    this.score += getFloorPoints(this.currentLevel);
    this.bestScore = saveBestScore(this.score);
  }

  _tryNuclearStrike() {
    if (this.nuclearBombs <= 0 || this.bomb.inAir) return false;

    const hits = stripTopFloorFromAllBuildings(this.city.buildings);
    if (hits.length === 0) return false;

    this.nuclearBombs -= 1;
    for (const hit of hits) {
      this._awardFloorScore();
      this.hitEffects.spawnNuclearHit(hit.strip, hit.centerX);
    }
    this.audio.playNuclearStrike();

    if (this.city.cleared) {
      this._awardAltitudeRows();
      this.city.clearGroundRemnants();
      this._startSoftLanding();
    }

    return true;
  }

  _awardAltitudeRows() {
    if (this._altitudeAwarded) return;
    this._altitudeAwarded = true;
    const rows = countAltitudeRowsToGround(this.plane);
    const points = getAltitudeRowPoints(this.currentLevel, rows);
    if (points <= 0) return;
    this.lastAltitudeBonus = points;
    this.score += points;
    this.bestScore = saveBestScore(this.score);
  }

  _setupLevel() {
    const speed = getPlaneSpeed(this.currentLevel);
    this.plane.reset(speed);
    this.bomb.reset();
    this.city.reset(this.currentLevel);
    this.hitEffects.clear();
    this.pausePressed = false;
    this.lastAltitudeBonus = 0;
    this._altitudeAwarded = false;
  }

  _resolvePlaneCollision() {
    if (!this.plane.alive) return;

    if (
      checkPlaneBuildingCrash(this.plane, this.city.buildings)
    ) {
      this._crash();
      return;
    }

    if (this.plane.bottom >= GROUND_Y) {
      if (this.city.cleared) {
        this._startSoftLanding();
      } else {
        this._crash();
      }
    }
  }

  _startSoftLanding() {
    if (this.state === GameState.LANDING || this.state === GameState.WIN) return;

    this.bomb.reset();
    this.plane.beginSoftLanding();
    this.state = GameState.LANDING;
  }

  _finishLevel() {
    this.lastLevelBonus = getLevelBonus(this.currentLevel);
    this.score += this.lastLevelBonus;
    this.bestScore = saveBestScore(this.score);

    this.plane.snapToWinPose();
    this.state = GameState.WIN;
    this.winTime = 0;
    this.audio.setEngineActive(false);
  }

  _beginLevelPreview() {
    this.currentLevel += 1;
    this.nuclearBombs += 1;
    this._setupLevel();
    this.plane.alive = true;
    this.plane.landed = false;
    this.state = GameState.LEVEL_PREVIEW;
    this.levelPreviewTime = 0;
    this.winTime = 0;
    this.audio.setEngineActive(false);
    this._syncHud();
  }

  _crash() {
    this.plane.alive = false;
    this.state = GameState.GAME_OVER;
    this.shakeTime = 0.45;
    this.bestScore = saveBestScore(this.score);
    this.audio.setEngineActive(false);
    this.audio.playCrash();
    this._syncHud();
  }

  _syncHud() {
    const showWinSummary =
      this.state === GameState.WIN && this.winTime >= WIN.summaryDelay;
    const domState = `${this.state}|${this.currentLevel}|${this.lastLevelBonus}|${this.lastAltitudeBonus}|${this.score}|${this.bestScore}|${this.nuclearBombs}|${showWinSummary ? 1 : 0}|${this.winTime.toFixed(1)}`;
    if (domState === this._hudDomState) return;
    this._hudDomState = domState;

    this.onHudUpdate?.({
      score: this.score,
      best: this.bestScore,
      level: this.currentLevel,
      state: this.state,
      lastLevelBonus: this.lastLevelBonus,
      lastAltitudeBonus: this.lastAltitudeBonus,
      nextLevel: this.currentLevel + 1,
      nuclearBombs: this.nuclearBombs,
      showWinSummary,
    });
  }
}
