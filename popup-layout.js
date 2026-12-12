import { updateScrollIndicator } from './scroll-indicator.js';

export const POPUP_WIDTH = 300;

function panPopupIntoView(map, popup, title, panels) {
  const bounds = map.getContainer().getBoundingClientRect();
  const card = popup.getElement().getBoundingClientRect();
  const gap = 12;
  const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));
  const position = (minLeft, right, bottom) => {
    const left = clamp(card.left, minLeft, right - card.width);
    const underTitle = left < title.right && left + card.width > title.left;
    const minTop = (underTitle ? title.bottom : bounds.top) + gap;
    const top = clamp(card.top, minTop, bottom - card.height);
    return { left, top, fits: left + card.width <= right && top + card.height <= bottom };
  };
  const leftEdges = [bounds.left + gap, ...panels.map(panel => panel.right + gap)];
  const rightEdges = [bounds.right - gap, ...panels.map(panel => panel.left - gap)];
  const bottomEdges = [bounds.bottom - gap, ...panels.map(panel => panel.top - gap)];
  const distance = point => Math.hypot(point.left - card.left, point.top - card.top);
  const candidates = leftEdges.flatMap(left => rightEdges.flatMap(right =>
    bottomEdges.map(bottom => position(left, right, bottom))));
  const target = candidates.filter(point => point.fits && panels.every(panel =>
    point.left + card.width <= panel.left - gap || point.left >= panel.right + gap ||
    point.top + card.height <= panel.top - gap || point.top >= panel.bottom + gap
  )).sort((a, b) => distance(a) - distance(b))[0]
    ?? position(bounds.left + gap, bounds.right - gap, Math.min(...bottomEdges));
  const dx = Math.round(card.left - target.left);
  const dy = Math.round(card.top - target.top);
  if (dx || dy) map.panBy([dx, dy], { animate: false });
}

export function keepPopupClearOfOverlays(map) {
  let frame;
  const title = document.querySelector('main > header');
  const panels = ['.region-panel', '.map-info'].map(selector => document.querySelector(selector));
  const panelStack = document.querySelector('.map-panel-stack');
  let activePopup;
  let needsInitialPan = false;
  const observer = new ResizeObserver(schedule);

  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!activePopup?.isOpen()) return;
      const bounds = map.getContainer().getBoundingClientRect();
      const titleRect = title.getBoundingClientRect();
      const stackRect = panelStack?.getBoundingClientRect();
      const panelRects = stackRect?.height ? [stackRect] : panels.map(panel => panel.getBoundingClientRect())
        .filter(panel => panel.top < bounds.bottom && panel.bottom > bounds.top);
      const width = Math.max(1, Math.min(POPUP_WIDTH, Math.floor(bounds.width - 70)));
      const [leftPanel, rightPanel] = panelRects;
      const bottom = leftPanel && (!rightPanel || rightPanel.left - leftPanel.right < width + 70)
        ? Math.min(...panelRects.map(panel => panel.top))
        : bounds.bottom;
      const maxHeight = Math.max(40, Math.min(420, Math.floor(bounds.height * .55),
        Math.floor(bottom - titleRect.bottom - 88)));
      const options = activePopup.options;
      if (options.maxHeight !== maxHeight || options.maxWidth !== width) {
        Object.assign(options, { maxHeight, minWidth: width, maxWidth: width });
        activePopup.update();
      }
      updateScrollIndicator(activePopup.getElement().querySelector('.leaflet-popup-content'));
      if (needsInitialPan) {
        needsInitialPan = false;
        panPopupIntoView(map, activePopup, titleRect, panelRects);
      }
    });
  }

  map.on('popupopen', ({ popup }) => {
    activePopup = popup;
    needsInitialPan = true;
    observer.disconnect();
    observer.observe(title);
    panels.forEach(panel => observer.observe(panel));
    if (panelStack) observer.observe(panelStack);
    observer.observe(popup.getElement());
    schedule();
  });
  map.on('popupclose', ({ popup }) => {
    if (popup !== activePopup) return;
    activePopup = undefined;
    needsInitialPan = false;
    popup.getElement().querySelector('.popup-scroll-thumb')?.classList.remove('is-scrolling');
    observer.disconnect();
    cancelAnimationFrame(frame);
  });
  map.on('dragstart', () => { needsInitialPan = false; });
  map.on('resize', schedule);
}
