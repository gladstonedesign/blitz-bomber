const KEY = 'blitz-bomber-best';

export function loadBestScore() {
  const n = parseInt(localStorage.getItem(KEY) || '0', 10);
  return Number.isFinite(n) ? n : 0;
}

export function saveBestScore(score) {
  const prev = loadBestScore();
  if (score > prev) {
    localStorage.setItem(KEY, String(score));
    return score;
  }
  return prev;
}

export function resetBestScore() {
  localStorage.removeItem(KEY);
  return 0;
}
