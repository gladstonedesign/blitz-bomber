import { GAME_HEIGHT, GAME_WIDTH } from '../config.js';
import { isMobileLayout } from './layout.js';

/**
 * Skalar canvas: desktop = heltal (krisp), mobil = full bredd (plan i kant).
 */
export function applyIntegerCanvasScale(canvas) {
  const stage = document.getElementById('game-stage');
  const wrap = document.getElementById('game-wrap');
  if (!canvas || !stage || !wrap) return 1;

  const style = getComputedStyle(stage);
  const padX =
    parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const padY =
    parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
  const availW = Math.max(0, stage.clientWidth - padX);
  const availH = Math.max(0, stage.clientHeight - padY);

  if (availW < GAME_WIDTH || availH < GAME_HEIGHT) {
    canvas.style.width = `${GAME_WIDTH}px`;
    canvas.style.height = `${GAME_HEIGHT}px`;
    wrap.style.width = `${GAME_WIDTH}px`;
    wrap.style.height = `${GAME_HEIGHT}px`;
    return 1;
  }

  let cssW;
  let cssH;
  let scale;

  if (isMobileLayout()) {
    cssW = availW;
    cssH = Math.round((cssW * GAME_HEIGHT) / GAME_WIDTH);
    scale = cssW / GAME_WIDTH;
  } else {
    scale = Math.max(
      1,
      Math.floor(Math.min(availW / GAME_WIDTH, availH / GAME_HEIGHT)),
    );
    cssW = GAME_WIDTH * scale;
    cssH = GAME_HEIGHT * scale;
  }

  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  wrap.style.width = `${cssW}px`;
  wrap.style.height = `${cssH}px`;

  return scale;
}
