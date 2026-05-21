const MOBILE_QUERY = '(max-width: 768px), (orientation: portrait) and (max-width: 1024px)';

/**
 * Sätter html[data-layout] till mobile eller desktop för responsiv skal.
 */
export function initLayout(onLayoutChange) {
  const mq = window.matchMedia(MOBILE_QUERY);

  const apply = () => {
    document.documentElement.dataset.layout = mq.matches ? 'mobile' : 'desktop';
    onLayoutChange?.();
  };

  apply();
  mq.addEventListener('change', apply);
  return mq;
}

export function isMobileLayout() {
  return document.documentElement.dataset.layout === 'mobile';
}
