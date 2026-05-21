import cockpitUrl from '../assets/sprites/cockpit.png';
import bombDownUrl from '../assets/sprites/button_down.png';
import bombUpUrl from '../assets/sprites/button_up.png';
import nukeDownUrl from '../assets/sprites/nuke_new_down.png';
import nukeUpUrl from '../assets/sprites/nuke_new_up.png';
import { createInput } from './systems/input.js';
import { createAudio } from './systems/audio.js';
import { initLayout, isMobileLayout } from './systems/layout.js';
import { applyIntegerCanvasScale } from './systems/displayScale.js';
import { loadSprites } from './render/spriteLoader.js';
import { Renderer } from './render/renderer.js';
import { registerSW } from 'virtual:pwa-register';
import { Game, GameState } from './game/Game.js';

const app = document.getElementById('app');
const canvas = document.getElementById('game');

function refreshDisplayScale() {
  applyIntegerCanvasScale(canvas);
}

initLayout(refreshDisplayScale);
window.addEventListener('resize', refreshDisplayScale);
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySub = document.getElementById('overlay-sub');
const levelComplete = document.getElementById('level-complete');
const levelCompleteTitle = document.getElementById('level-complete-title');
const levelCompleteAltitudeRow = document.getElementById('level-complete-altitude-row');
const levelCompleteAltitude = document.getElementById('level-complete-altitude');
const levelCompleteBonus = document.getElementById('level-complete-bonus');
const levelCompleteScore = document.getElementById('level-complete-score');
const levelCompleteBest = document.getElementById('level-complete-best');
const btnNextLevel = document.getElementById('btn-next-level');
const pausePanel = document.getElementById('pause-panel');
const pauseBtn = document.getElementById('btn-pause');
const resetBestBtn = document.getElementById('btn-reset-best');
const soundBtn = document.getElementById('btn-sound');
const hud = document.getElementById('hud');
const hudScore = document.getElementById('hud-score');
const hudBest = document.getElementById('hud-best');
const hudLevel = document.getElementById('hud-level');
const mobileControls = document.getElementById('mobile-controls');
const cockpitBg = document.getElementById('cockpit-bg');
const bombBtnUp = document.getElementById('bomb-btn-up');
const bombBtnDown = document.getElementById('bomb-btn-down');
const nukeBtn = document.getElementById('btn-nuclear');
const nukeBtnUp = document.getElementById('nuke-btn-up');
const nukeBtnDown = document.getElementById('nuke-btn-down');
const nukeCountEl = document.getElementById('nuke-count');

if (cockpitBg) cockpitBg.src = cockpitUrl;
if (bombBtnUp) bombBtnUp.src = bombUpUrl;
if (bombBtnDown) bombBtnDown.src = bombDownUrl;
if (nukeBtnUp) nukeBtnUp.src = nukeUpUrl;
if (nukeBtnDown) nukeBtnDown.src = nukeDownUrl;

function syncNuclearUi(nuclearBombs, state) {
  if (!isMobileLayout()) return;
  const count = Math.max(0, nuclearBombs | 0);
  if (nukeCountEl) nukeCountEl.textContent = String(count);
  if (!nukeBtn) return;
  const canUse = count > 0 && state === GameState.PLAYING;
  nukeBtn.disabled = !canUse;
  nukeBtn.setAttribute(
    'aria-label',
    count > 0
      ? `Nuclear bomb, ${count} kvar`
      : 'Nuclear bomb, inga kvar',
  );
}

function syncDomHud({ score, best, level }) {
  if (!isMobileLayout()) return;
  if (hudScore) hudScore.textContent = String(score);
  if (hudBest) hudBest.textContent = String(best);
  if (hudLevel) hudLevel.textContent = String(level);
}

function showLevelComplete({
  level,
  score,
  best,
  lastLevelBonus,
  lastAltitudeBonus,
  nextLevel,
}) {
  if (!levelComplete) return;
  levelComplete.hidden = false;
  levelComplete.classList.add('level-complete--visible');
  if (levelCompleteTitle) {
    levelCompleteTitle.textContent = `Level ${level} klar!`;
  }
  if (levelCompleteAltitudeRow && levelCompleteAltitude) {
    const showAlt = lastAltitudeBonus > 0;
    levelCompleteAltitudeRow.hidden = !showAlt;
    if (showAlt) levelCompleteAltitude.textContent = `+${lastAltitudeBonus}`;
  }
  if (levelCompleteBonus) {
    levelCompleteBonus.textContent = `+${lastLevelBonus}`;
  }
  if (levelCompleteScore) {
    levelCompleteScore.textContent = String(score);
  }
  if (levelCompleteBest) {
    levelCompleteBest.textContent = String(best);
  }
  if (btnNextLevel) {
    btnNextLevel.textContent = `Play Level ${nextLevel}`;
    btnNextLevel.setAttribute('aria-label', `Spela nivå ${nextLevel}`);
  }
}

function hideLevelComplete() {
  if (!levelComplete) return;
  levelComplete.hidden = true;
  levelComplete.classList.remove('level-complete--visible');
}

function showPausePanel() {
  if (pausePanel) pausePanel.hidden = false;
}

function hidePausePanel() {
  if (pausePanel) pausePanel.hidden = true;
}

function setWinUiMode(state, showWinSummary) {
  if (!app) return;
  app.classList.toggle('is-win-celebration', state === GameState.WIN && !showWinSummary);
  app.classList.toggle('is-win-summary', state === GameState.WIN && showWinSummary);
  const hideChrome = state === GameState.WIN;
  if (hud) hud.hidden = hideChrome;
  if (mobileControls) mobileControls.hidden = hideChrome;
}

const input = createInput(canvas);
const audio = createAudio();

function syncSoundButtonUi() {
  if (!soundBtn) return;
  const muted = audio.isMuted;
  soundBtn.setAttribute('aria-pressed', String(muted));
  soundBtn.setAttribute('aria-label', muted ? 'Ljud av' : 'Ljud på');
  soundBtn.classList.toggle('mobile-controls__sound--muted', muted);
}

if (soundBtn) {
  soundBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const wasLocked = !audio.unlocked;
    await unlockAudio();

    if (wasLocked) {
      audio.setMuted(false);
      syncSoundButtonUi();
      return;
    }

    audio.setMuted(!audio.isMuted);
    syncSoundButtonUi();
  });
}

const unlockOnPointer = (id) => {
  document.getElementById(id)?.addEventListener('pointerdown', () => {
    unlockAudio();
  });
};

unlockOnPointer('btn-pause');
unlockOnPointer('btn-bomb');
unlockOnPointer('btn-nuclear');

document.getElementById('mobile-controls')?.addEventListener(
  'pointerdown',
  (e) => {
    if (e.target.closest('button')) return;
    unlockAudio();
  },
  { passive: true },
);

document.addEventListener('keydown', () => unlockAudio(), { once: true });
const renderer = new Renderer(canvas);

function unlockAudio() {
  return audio.unlock();
}

function startNextLevel() {
  if (game.state !== GameState.WIN) return;
  unlockAudio();
  if (btnNextLevel) btnNextLevel.disabled = true;
  game.handlePrimaryAction();
}

if (btnNextLevel) {
  btnNextLevel.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    startNextLevel();
  });
}

if (resetBestBtn) {
  resetBestBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    unlockAudio();
    game.resetBestScore();
  });
}

pausePanel?.addEventListener('click', (e) => e.stopPropagation());
pausePanel?.addEventListener('pointerdown', (e) => e.stopPropagation());

const game = new Game({
  input,
  audio,
  onHudUpdate({
    score,
    best,
    level,
    state,
    lastLevelBonus,
    lastAltitudeBonus,
    nextLevel,
    nuclearBombs,
    showWinSummary,
  }) {
    syncNuclearUi(nuclearBombs, state);
    if (state === GameState.WIN) {
      overlay.hidden = true;
      setWinUiMode(state, showWinSummary);
      if (showWinSummary) {
        showLevelComplete({
          level,
          score,
          best,
          lastLevelBonus,
          lastAltitudeBonus,
          nextLevel,
        });
      } else {
        hideLevelComplete();
      }
      return;
    }

    setWinUiMode(state, false);
    hideLevelComplete();

    if (state === GameState.LEVEL_PREVIEW) {
      overlay.hidden = true;
      syncDomHud({ score, best, level });
      if (btnNextLevel) btnNextLevel.disabled = true;
      return;
    }

    if (btnNextLevel) btnNextLevel.disabled = false;

    if (state === GameState.PAUSED) {
      showPausePanel();
      overlay.hidden = true;
      syncDomHud({ score, best, level });
      if (pauseBtn && isMobileLayout()) {
        pauseBtn.textContent = 'RESUME';
        pauseBtn.setAttribute('aria-label', 'Fortsätt spelet');
      }
      return;
    }

    hidePausePanel();
    syncDomHud({ score, best, level });

    if (pauseBtn && isMobileLayout()) {
      pauseBtn.textContent = 'PAUSE';
      pauseBtn.setAttribute('aria-label', 'Pausa spelet');
    }

    if (state === GameState.PLAYING || state === GameState.LANDING) {
      overlay.hidden = true;
    } else {
      overlay.hidden = false;
      if (state === GameState.GAME_OVER) {
        overlayTitle.textContent = 'GAME OVER';
        overlaySub.textContent = `SCORE ${score}  BEST ${best} — tryck för att spela igen`;
      } else {
        overlayTitle.textContent = 'Blitz Bomber';
        overlaySub.textContent = 'Mellanslag eller tryck skärmen — släpp bomb';
      }
    }
  },
});

function tryRestart() {
  unlockAudio();
  if (game.state === GameState.MENU || game.state === GameState.GAME_OVER) {
    game.handlePrimaryAction();
  }
}

overlay.addEventListener('click', tryRestart);
canvas.addEventListener('click', tryRestart);
overlay.addEventListener('pointerdown', unlockAudio);
overlay.addEventListener('touchstart', (e) => {
  e.preventDefault();
  unlockAudio();
  if (game.state !== GameState.WIN) {
    game.handlePrimaryAction();
  }
});
canvas.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('button')) unlockAudio();
}, { passive: true });

let lastTime = 0;

function frame(time) {
  const dt = Math.min((time - lastTime) / 1000, 0.05);
  lastTime = time;

  game.update(dt);

  const shake =
    game.state === GameState.GAME_OVER ? game.shakeOffset : { x: 0, y: 0 };

  renderer.beginFrame(shake);
  renderer.drawCity(game.city);
  renderer.drawBomb(game.bomb);
  renderer.drawParticles(game.hitEffects.particles);

  if (game.state === GameState.WIN) {
    renderer.drawWinScene(game.plane, game.winTime);
  } else if (
    game.state === GameState.PLAYING ||
    game.state === GameState.LANDING ||
    game.state === GameState.LEVEL_PREVIEW
  ) {
    renderer.drawPlane(game.plane, time);
  }

  if (game.state === GameState.GAME_OVER) {
    renderer.drawCenterText([
      'GAME OVER',
      `LEVEL ${game.currentLevel}  SCORE ${game.score}`,
    ]);
  }

  renderer.endFrame(game.score, game.bestScore, game.currentLevel, {
    drawHud:
      !isMobileLayout() &&
      game.state !== GameState.WIN &&
      game.state !== GameState.LEVEL_PREVIEW,
  });

  requestAnimationFrame(frame);
}

if ('serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

async function boot() {
  if (!isMobileLayout()) {
    await audio.loadFloorHitSample().catch((err) => {
      console.warn('Bombträff-ljud kunde inte laddas:', err);
    });
  }
  try {
    const sprites = await loadSprites();
    renderer.setSprites(sprites);
  } catch (err) {
    console.warn('Sprites kunde inte laddas, använder reservgrafik:', err);
  }

  syncSoundButtonUi();
  game._syncHud();
  refreshDisplayScale();
  requestAnimationFrame(frame);
}

boot();
