/**
 * Bomb, nuclear, paus (P / pause-knapp).
 * Mobil: köad begäran + pointer capture (undviker missade tryck).
 */
export function createInput(canvas) {
  const keys = new Set();
  let spaceWasDown = false;
  let nuclearKeyWasDown = false;
  let bombDropPending = false;
  let nuclearBombPending = false;
  let touchPause = false;

  const onKeyDown = (e) => {
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'KeyP' || e.code === 'KeyN') {
      e.preventDefault();
    }
  };

  const onKeyUp = (e) => keys.delete(e.code);

  const queueBombDrop = () => {
    bombDropPending = true;
  };

  const queueNuclearBomb = () => {
    nuclearBombPending = true;
  };

  const bindActionButton = (id, queueAction, onVisual) => {
    const el = document.getElementById(id);
    if (!el) return;

    const press = (e) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* äldre webbläsare */
      }
      queueAction();
      onVisual?.(true);
    };

    const release = (e) => {
      if (e?.pointerId != null) {
        try {
          if (el.hasPointerCapture(e.pointerId)) {
            el.releasePointerCapture(e.pointerId);
          }
        } catch {
          /* ignore */
        }
      }
      onVisual?.(false);
    };

    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  };

  const bombBtn = document.getElementById('btn-bomb');
  bindActionButton('btn-bomb', queueBombDrop, (pressed) =>
    bombBtn?.classList.toggle('is-pressed', pressed),
  );

  const nukeBtn = document.getElementById('btn-nuclear');
  bindActionButton('btn-nuclear', queueNuclearBomb, (pressed) =>
    nukeBtn?.classList.toggle('is-pressed', pressed),
  );

  const pauseBtn = document.getElementById('btn-pause');
  if (pauseBtn) {
    pauseBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      touchPause = true;
      requestAnimationFrame(() => {
        touchPause = false;
      });
    });
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.overlay:not([hidden])')) return;
      if (e.target.closest('button')) return;
      e.preventDefault();
      queueBombDrop();
    });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    poll() {
      let bombDrop = false;
      if (bombDropPending) {
        bombDropPending = false;
        bombDrop = true;
      }

      let nuclearBomb = false;
      if (nuclearBombPending) {
        nuclearBombPending = false;
        nuclearBomb = true;
      }

      const spaceDown = keys.has('Space');
      if (spaceDown && !spaceWasDown) {
        bombDrop = true;
      }
      spaceWasDown = spaceDown;

      const nuclearDown = keys.has('KeyN');
      if (nuclearDown && !nuclearKeyWasDown) {
        nuclearBomb = true;
      }
      nuclearKeyWasDown = nuclearDown;

      return {
        bombDrop,
        nuclearBomb,
        pause: keys.has('KeyP') || touchPause,
      };
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}
