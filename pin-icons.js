const pinShape = 'M16 37.5C12.2 32.8 2.2 23.8 2.2 15.5a13.8 13.8 0 0 1 27.6 0c0 8.3-10 17.3-13.8 22Z';
const croissantFolds = 'M18.5 8c1.4.8 2.3 2 2.7 3.1m-9.8-.5c2.1-.1 4 .9 5.2 2.5m-8 5.1c1.4-1.6 3.4-2.3 5.4-2.1m-2.9 6.7c.7-1.5 2.3-2.6 4-2.8';
const symbols = {
  all: 'M16 10.5a5 5 0 1 0 0 10a5 5 0 1 0 0-10Z',
  spots: 'M16 7l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z',
  croissants: 'M21.7 8.6c3.5 1.6 4.2 4.2 1.8 4.7-3.2-.4-5.7 1.5-6.1 4.2-.4 2.1 1.4 3.1 3.1 3.2 2.3.3 2.2 2.3.1 3.3-3.4 1.7-7.4.6-9.8-1.5-3.1-2.7-3.4-7.2-.8-10.5 2.7-3.4 7.5-5.2 11.7-3.4Z',
  chinese: 'M20.7 7.5l1.8 1.4L10 22.5l-.8-.7Z M25 10.4l1.4 1.7-16.1 12-.7-.9Z'
};

export function createPinIcons(leaflet) {
  const icon = html => leaflet.divIcon({
    className: '', html,
    iconSize: [28, 34], iconAnchor: [14, 33], popupAnchor: [0, -29]
  });
  const icons = {};
  for (const [filter, symbol] of Object.entries({ ...symbols, muted: symbols.all })) {
    icons[filter] = icon(`
      <svg class="category-pin" viewBox="0 0 32 39" aria-hidden="true" focusable="false">
        <path ${filter === 'muted' ? 'fill="#aeb5b2"' : ''} d="${pinShape}"/>
        <path class="category-pin-edge" d="${pinShape}"/>
        <path fill="#fff" d="${symbol}"/>
        ${filter === 'croissants' ? `<path class="category-pin-folds" d="${croissantFolds}"/>` : ''}
      </svg>
    `);
  }
  return icons;
}
