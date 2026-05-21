/** Grov mobil/pekplatta – används för lättare render/ljud */
export function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  return (
    navigator.maxTouchPoints > 1 ||
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
  );
}
