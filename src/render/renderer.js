import {
  BLOCK_SIZE,
  BOMB,
  COLORS,
  GAME_HEIGHT,
  GAME_WIDTH,
  GROUND_Y,
  PLANE,
  WIN,
} from '../config.js';
import { getBuildingFloorTile } from './buildingAtlas.js';
import { getBuildingRoofTile } from './roofAtlas.js';
import { SKY_CLOUDS } from './skyClouds.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', {
      alpha: false,
    });
    this.sprites = {};
    canvas.width = GAME_WIDTH;
    canvas.height = GAME_HEIGHT;

    this._groundCanvas = document.createElement('canvas');
    this._groundCanvas.width = GAME_WIDTH;
    this._groundCanvas.height = GAME_HEIGHT - GROUND_Y;
    this._buildGroundCache();
  }

  setSprites(sprites) {
    this.sprites = sprites;
  }

  _buildGroundCache() {
    const g = this._groundCanvas.getContext('2d');
    const h = this._groundCanvas.height;
    g.fillStyle = COLORS.ground;
    g.fillRect(0, 0, GAME_WIDTH, h);
    g.fillStyle = COLORS.groundDark;
    for (let y = 0; y < h; y += 2) {
      const offset = (y / 2) % 2;
      for (let x = offset; x < GAME_WIDTH; x += 4) {
        g.fillRect(x, y, 2, 1);
        if (y + 1 < h) g.fillRect(x + 2, y + 1, 2, 1);
      }
    }
  }

  beginFrame(shake = { x: 0, y: 0 }) {
    const { ctx } = this;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.drawClouds();
    ctx.drawImage(this._groundCanvas, 0, GROUND_Y);
    ctx.translate(Math.round(shake.x), Math.round(shake.y));
  }

  endFrame(score, best, level = 1, { drawHud = true } = {}) {
    const { ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (drawHud) {
      this.drawHud(score, best, level);
    }
    ctx.restore();
  }

  drawClouds() {
    const clouds = this.sprites.clouds;
    if (!clouds?.length) return;

    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;

    for (const def of SKY_CLOUDS) {
      const img = clouds[def.cloud];
      if (!img?.naturalWidth) continue;
      const h = Math.round((def.w * img.naturalHeight) / img.naturalWidth);
      ctx.drawImage(img, def.x | 0, def.y | 0, def.w, h);
    }

    ctx.restore();
  }

  drawHud(score, best, level) {
    const { ctx } = this;
    ctx.fillStyle = COLORS.ui;
    ctx.font = 'bold 11px monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${score}`, 10, 8);
    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${level}`, GAME_WIDTH / 2, 8);
    ctx.textAlign = 'right';
    ctx.fillText(`BEST ${best}`, GAME_WIDTH - 10, 8);
  }

  drawCity(city) {
    for (const b of city.buildings) {
      this.drawBuilding(b);
    }
  }

  drawBuilding(building) {
    if (building.destroyed) return;

    const floorSheet = this.sprites.buildings?.sheet;
    if (floorSheet) {
      this._drawBuildingSprite(building, floorSheet);
      return;
    }

    this._drawBuildingFallback(building);
  }

  _drawBuildingSprite(building, floorSheet) {
    const { ctx } = this;
    const { x, width, blockHeight, aliveBlocks, baseY, styleType, roofType } =
      building;
    const tile = getBuildingFloorTile(styleType);
    const ix = Math.floor(x);
    const iw = Math.floor(width);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    for (let i = 0; i < aliveBlocks; i++) {
      const floorY = Math.floor(baseY - (i + 1) * blockHeight);
      ctx.drawImage(
        floorSheet,
        tile.sx,
        tile.sy,
        tile.sw,
        tile.sh,
        ix,
        floorY,
        iw,
        blockHeight,
      );
    }

    const roofSheet = this.sprites.roofs?.sheet;
    if (roofSheet && aliveBlocks > 0) {
      const roof = getBuildingRoofTile(roofType);
      const roofY = Math.floor(building.y);
      ctx.drawImage(
        roofSheet,
        roof.sx,
        roof.sy,
        roof.sw,
        roof.sh,
        ix,
        roofY,
        iw,
        building.roofHeight,
      );
    }

    ctx.restore();
  }

  _drawBuildingFallback(building) {
    const { ctx } = this;
    const { x, width, blockHeight, aliveBlocks, baseY } = building;
    const ix = Math.floor(x);
    const iw = Math.floor(width);
    const topY = Math.floor(building.y + building.roofHeight);
    const bodyH = aliveBlocks * blockHeight;

    ctx.fillStyle = COLORS.building;
    ctx.fillRect(ix, topY, iw, bodyH);

    if (aliveBlocks > 0 && building.roofHeight > 0) {
      ctx.fillRect(ix, Math.floor(building.y), iw, building.roofHeight);
    }

    if (aliveBlocks > 1) {
      ctx.fillStyle = COLORS.floorLine;
      for (let i = 1; i < aliveBlocks; i++) {
        const lineY = Math.floor(baseY - i * blockHeight);
        ctx.fillRect(ix, lineY, iw, 1);
      }
    }
    ctx.fillStyle = COLORS.floorLine;
    ctx.fillRect(ix, topY, iw, 1);
  }

  drawParticles(particles) {
    if (particles.length === 0) return;
    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    for (const p of particles) {
      const life = 1 - p.age / p.life;
      if (life <= 0) continue;
      ctx.globalAlpha = Math.min(1, life * 1.15);
      ctx.fillStyle = p.color ?? COLORS.bomb;
      const s = p.size ?? 3;
      ctx.fillRect((p.x | 0) - (s >> 1), (p.y | 0) - (s >> 1), s, s);
    }
    ctx.restore();
  }

  drawPlane(plane, timeMs = 0) {
    if (!plane.alive && !plane.landed && !plane.landingInProgress) return;

    const airplane = this.sprites.airplane;
    if (airplane) {
      this._drawPlaneSvg(plane, timeMs);
      return;
    }

    this._drawPlaneFallback(plane);
  }

  _drawPlaneSvg(plane, timeMs) {
    const { ctx } = this;
    const px = plane.x | 0;
    const py = plane.y | 0;
    const w = PLANE.spriteW;
    const h = PLANE.spriteH;
    const { art } = PLANE;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.sprites.airplane, px, py, w, h);

    const propeller = this.sprites.propeller;
    if (propeller && this._isPropellerVisible(plane, timeMs)) {
      const propW = Math.max(2, Math.round((w * art.propellerSrcW) / art.srcW));
      const propH = Math.max(4, Math.round((h * art.propellerSrcH) / art.srcH));
      const ax = px + (w * art.propellerAnchorX) / art.srcW;
      const ay = py + (h * art.propellerAnchorY) / art.srcH;

      ctx.drawImage(
        propeller,
        (ax - propW / 2) | 0,
        (ay - propH / 2) | 0,
        propW,
        propH,
      );
    }
    ctx.restore();
  }

  /**
   * Propeller: snabb blink i flyg → långsammare under landning → still (alltid synlig).
   */
  _isPropellerVisible(plane, timeMs) {
    const { propellerBlinkMs, propellerBlinkLandMs } = PLANE.art;

    if (plane.landed) {
      return true;
    }

    let periodMs = propellerBlinkMs;

    if (plane.landingInProgress) {
      const u = Math.min(1, plane.landT / WIN.landDuration);
      const ease = u * u;
      periodMs =
        propellerBlinkMs + (propellerBlinkLandMs - propellerBlinkMs) * ease;
      if (u >= 0.9) {
        return true;
      }
    }

    return Math.floor(timeMs / periodMs) % 2 === 0;
  }

  _drawPlaneFallback(plane) {
    const { ctx } = this;
    const px = plane.x | 0;
    const py = plane.y | 0;
    const w = PLANE.spriteW;
    const h = PLANE.spriteH;
    ctx.fillStyle = COLORS.plane;

    ctx.fillRect(px + ((w * 0.06) | 0), py, (w * 0.2) | 0, (h * 0.38) | 0);
    ctx.fillRect(px, py + ((h * 0.26) | 0), w, (h * 0.34) | 0);
    ctx.fillRect(
      px + ((w * 0.2) | 0),
      py + ((h * 0.42) | 0),
      (w * 0.52) | 0,
      (h * 0.52) | 0,
    );
    ctx.fillRect(
      px + w - ((w * 0.36) | 0),
      py + ((h * 0.3) | 0),
      (w * 0.36) | 0,
      (h * 0.42) | 0,
    );
  }

  drawWavingPerson(plane, time) {
    const { ctx } = this;
    const planeX = plane.x | 0;
    const x = planeX - WIN.personGapFromPlane - 8;
    const feetY = GROUND_Y;
    const waveUp = Math.sin(time * 7) > 0;

    ctx.fillStyle = COLORS.building;

    ctx.fillRect(x + 3, feetY - 18, 5, 5);
    ctx.fillRect(x + 4, feetY - 13, 3, 9);
    ctx.fillRect(x + 3, feetY - 4, 2, 4);
    ctx.fillRect(x + 6, feetY - 4, 2, 4);

    if (waveUp) {
      ctx.fillRect(x, feetY - 17, 2, 2);
      ctx.fillRect(x - 1, feetY - 18, 1, 1);
      ctx.fillRect(x + 9, feetY - 17, 2, 2);
      ctx.fillRect(x + 11, feetY - 18, 1, 1);
    } else {
      ctx.fillRect(x + 1, feetY - 14, 2, 2);
      ctx.fillRect(x + 8, feetY - 14, 2, 2);
    }
  }

  drawWinScene(plane, time) {
    this.drawPlane(plane, time * 1000);
    this.drawWavingPerson(plane, time);
  }

  drawBomb(bomb) {
    if (!bomb.inAir) return;
    const { ctx } = this;
    const x = bomb.lockX | 0;
    const y = bomb.y | 0;
    const w = BOMB.width;
    const h = BOMB.height;
    const sprite = this.sprites.bomb;

    if (sprite) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, x, y, w, h);
      return;
    }

    ctx.fillStyle = COLORS.bomb;
    const topH = 3;
    const topW = w - 4;
    ctx.fillRect(x + 2, y, topW, topH);
    ctx.fillRect(x, y + topH, w, h - topH);
  }

  drawCenterText(lines) {
    const { ctx } = this;
    ctx.fillStyle = COLORS.overlay;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const centerY = GAME_HEIGHT / 2;

    if (lines[0]) {
      ctx.font = 'bold 16px monospace';
      ctx.fillText(lines[0], GAME_WIDTH / 2, centerY - 12);
    }
    if (lines[1]) {
      ctx.font = '11px monospace';
      ctx.fillText(lines[1], GAME_WIDTH / 2, centerY + 10);
    }
  }
}
