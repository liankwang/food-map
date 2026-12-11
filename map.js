import { text, reviewParagraph, showMapDialog } from './dom.js';
import { placePresentation, reviewCard } from './place-popup.js?v=photo-carousel';
import { tastingButton } from './tasting-article.js';
import { keepPopupClearOfOverlays, POPUP_WIDTH } from './popup-layout.js';
import { createPinIcons } from './pin-icons.js';
import { updateScrollIndicator } from './scroll-indicator.js';

const PHILADELPHIA_CENTER = [39.9495, -75.1719];
const CHINA_BOUNDS = [[18, 73], [54, 135]];
const CITY_ZOOM = 16;
const FULL_MAP_CODE = 'squibmap';
const status = document.querySelector('#status');

function showStatus(message) {
  status.textContent = message;
  status.hidden = false;
}

async function readJSON(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(path);
  return response.json();
}

async function addStreetMap(map) {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const file = local ? 'config.local.json' : 'config.json';
  let key;
  try {
    key = (await readJSON(file)).maptilerKey?.trim();
  } catch { /* Show the setup message below if configuration is missing. */ }
  if (!key) {
    showStatus('Add your MapTiler browser key to ' + file + ' to load streets.');
    return;
  }
  const layer = L.tileLayer('https://api.maptiler.com/maps/dataviz-v4/256/{z}/{x}/{y}.png?key=' + encodeURIComponent(key), {
    attribution: '<a href="https://www.maptiler.com/copyright/">© MapTiler</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
    maxZoom: 20,
    crossOrigin: true
  });
  layer.on('tileerror', () => showStatus('Street tiles could not load. Check your connection and MapTiler key’s allowed origins.'));
  layer.on('tileload', () => { status.hidden = true; });
  layer.addTo(map);
  const brand = L.control({ position: 'bottomleft' });
  brand.onAdd = () => {
    const link = document.createElement('a');
    link.className = 'map-brand';
    link.href = 'https://www.maptiler.com/';
    const logo = document.createElement('img');
    logo.alt = 'MapTiler';
    logo.src = 'https://api.maptiler.com/resources/logo.svg';
    link.append(logo);
    return link;
  };
  brand.addTo(map);
}

const filters = {
  all: { description: "See all the places we've logged.", matches: () => true },
  spots: { description: 'We like food a lot. Here are some of our favorite places.', matches: place => place.ourSpot === true },
  croissants: { description: 'Lian is a big croissant fan. Jasper has recently been brought aboard the croissant ship.',
    matches: place => place.visits?.some(visit => visit.food === 'Croissant') },
  chinese: { description: 'Here are some Chinese restaurants we like.',
    matches: place => place.categories?.includes('Chinese') ||
      place.visits?.some(visit => visit.food === 'Chinese') }
};

const categorySlugs = { all: 'all', spots: 'favorites', croissants: 'croissants', chinese: 'chinese' };

const regionLabels = {
  philly: 'Philly',
  bayArea: 'the Bay Area',
  newYork: 'New York',
  china: 'China'
};

const chinaCities = {
  beijing: 'Beijing',
  chengdu: 'Chengdu',
  guangzhou: 'Guangzhou',
  hongKong: 'Hong Kong',
  shenzhen: 'Shenzhen'
};

function placeRegion({ place }) {
  return place.region ?? (place.address.endsWith(', CA') ? 'bayArea' :
    place.address.endsWith(', NY') ? 'newYork' : 'philly');
}

function setUpPanelToggles(map, stack) {
  if (!stack) return () => {};
  if (new URL(location.href).searchParams.get('panels') === 'scroll') {
    stack.dataset.layout = 'scroll';
    return () => {};
  }
  const toggles = [...stack.querySelectorAll('.panel-toggle')];
  const closeButtons = [...stack.querySelectorAll('.panel-close')];
  function openPanel(id = '') {
    stack.dataset.openPanel = id;
    for (const button of toggles) {
      button.setAttribute('aria-expanded', button.getAttribute('aria-controls') === id);
    }
  }
  for (const button of toggles) {
    button.addEventListener('click', () => {
      const id = button.getAttribute('aria-controls');
      openPanel(stack.dataset.openPanel === id ? '' : id);
      if (stack.dataset.openPanel) document.getElementById(id)?.querySelector('.panel-close')?.focus();
    });
  }
  const closePanels = () => openPanel();
  map.on('click popupopen', closePanels);
  function closeAndRestoreFocus() {
    const trigger = toggles.find(button => button.getAttribute('aria-controls') === stack.dataset.openPanel);
    closePanels();
    trigger?.focus();
  }
  for (const button of closeButtons) button.addEventListener('click', closeAndRestoreFocus);
  stack.addEventListener('keydown', event => {
    if (event.key === 'Escape' && stack.dataset.openPanel) closeAndRestoreFocus();
  });
  return closePanels;
}

function openPlaceList(map, category, filter, region, entries) {
  const dialog = document.querySelector('#place-list-dialog');
  const title = category === 'All' ? 'All places' : category;
  dialog.querySelector('h2').textContent = `${title} in ${region}`;
  const content = dialog.querySelector('#place-list-content');
  content.replaceChildren();
  if (entries.length) {
    const sortedEntries = [...entries].sort((a, b) => a.place.name.localeCompare(b.place.name, 'en'));
    for (const { place, marker } of sortedEntries) {
      const section = document.createElement('section');
      const { review } = placePresentation(place, filter);
      const heading = document.createElement('h3');
      const button = text('button', place.name, 'place-list-link');
      button.type = 'button';
      button.onclick = () => {
        dialog.close();
        map.setView(marker.getLatLng(), CITY_ZOOM, { animate: false });
        marker.openPopup();
      };
      heading.append(button);
      section.append(heading);
      if (review) section.append(reviewParagraph(review));
      content.append(section);
    }
  } else {
    content.append(text('p', 'No places in this category here yet.'));
  }
  showMapDialog(dialog);
}

function setUpFilters(map, entries, placesById, tastings, icons) {
  const buttons = [...document.querySelectorAll('.filters button[data-filter]')];
  const description = document.querySelector('#filter-description');
  const panel = document.querySelector('#filter-places');
  const panelBox = panel.closest('.map-info');
  const regionList = document.querySelector('#region-places');
  const regionPanel = regionList.closest('.region-panel');
  const panelStack = panelBox.closest('.map-panel-stack');
  const panelScroll = panelStack?.querySelector('.map-panel-scroll');
  const closePanels = setUpPanelToggles(map, panelStack);
  const title = document.querySelector('main > header');
  const pins = L.layerGroup().addTo(map);
  let fullMap = false;

  if (panelScroll) {
    function updatePanelFade() {
      const remaining = panelScroll.scrollHeight - panelScroll.clientHeight - panelScroll.scrollTop;
      const fade = distance => `${Math.max(0, Math.min(12, distance))}px`;
      panelScroll.style.setProperty('--fade-top', fade(panelScroll.scrollTop));
      panelScroll.style.setProperty('--fade-bottom', fade(remaining));
    }
    panelScroll.addEventListener('scroll', updatePanelFade, { passive: true });
    const panelObserver = new ResizeObserver(() => {
      if (!panelScroll.clientHeight) return;
      updatePanelFade();
      updateScrollIndicator(panelScroll);
    });
    [panelScroll, panelBox, regionPanel].forEach(element => panelObserver.observe(element));
  }

  function frameRegion(places) {
    const bounds = map.getContainer().getBoundingClientRect();
    const top = Math.ceil(title.getBoundingClientRect().bottom - bounds.top) + 24;
    const stackRect = panelStack?.getBoundingClientRect();
    const visiblePanels = [panelBox, regionPanel].map(panel => panel.getBoundingClientRect())
      .filter(rect => rect.height);
    const panelTop = stackRect?.height ? stackRect.top :
      Math.min(bounds.bottom, ...visiblePanels.map(rect => rect.top));
    const bottom = Math.ceil(bounds.bottom - panelTop) + 24;
    map.closePopup();
    map.fitBounds(places.map(({ marker }) => marker.getLatLng()), {
      paddingTopLeft: [28, top],
      paddingBottomRight: [28, Math.min(bottom, Math.max(24, bounds.height - top - 80))],
      maxZoom: CITY_ZOOM
    });
  }

  function select(filter) {
    const { description: caption, matches } = filters[filter];
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === filter));
    description.textContent = caption;
    const previousFilter = panelBox.dataset.filter;
    panelBox.dataset.filter = filter;
    map.closePopup();
    if (previousFilter && previousFilter !== filter) {
      if (filter === 'chinese') {
        map.fitBounds(CHINA_BOUNDS, { padding: [24, 24], animate: false });
      } else {
        map.setView(PHILADELPHIA_CENTER, CITY_ZOOM, { animate: false });
      }
    }
    pins.clearLayers();
    panel.replaceChildren();
    regionList.replaceChildren();
    const accessible = fullMap ? entries : entries.filter(({ place }) => !place.hidden);
    const visible = accessible.filter(({ place }) => matches(place));
    for (const { place, marker } of visible) {
      let card;
      marker.setIcon(icons[filter]);
      marker.setPopupContent(() => card ??= reviewCard(place, filter, placesById, tastings));
      pins.addLayer(marker);
    }

    if (filter === 'croissants') {
      const list = document.createElement('ul');
      for (const tasting of tastings) {
        const item = document.createElement('li');
        item.append(tastingButton(tasting, placesById));
        list.append(item);
      }
      panel.append(list);
    }

    const category = buttons.find(button => button.dataset.filter === filter).textContent;
    function addRegion(container, region, label, includesRegion = key => key === region) {
      const includesPlace = entry => includesRegion(placeRegion(entry));
      const places = visible.filter(includesPlace);
      const showEmptyRegion = filter === 'spots' && (region === 'philly' || region === 'bayArea');
      if (!places.length && !showEmptyRegion) return false;
      const target = places.length ? places : accessible.filter(includesPlace);
      if (!target.length) return false;
      const button = text('button', label);
      button.type = 'button';
      button.onclick = () => {
        closePanels();
        frameRegion(target);
      };
      const listButton = text('button', '(view list)', 'view-list');
      listButton.type = 'button';
      listButton.setAttribute('aria-label', `View list for ${label}`);
      listButton.setAttribute('aria-haspopup', 'dialog');
      listButton.onclick = () => openPlaceList(map, category, filter, label, places);
      const row = document.createElement('div');
      row.className = 'region-row';
      row.append(button, listButton);
      container.append(row);
      return true;
    }

    const regions = filter === 'chinese'
      ? ['china', 'newYork', 'philly']
      : Object.keys(regionLabels);
    for (const region of regions) {
      const label = regionLabels[region];
      if (region === 'china') {
        const hasChina = addRegion(regionList, region, label, key => Object.hasOwn(chinaCities, key));
        if (hasChina && filter === 'chinese') {
          const cities = document.createElement('div');
          cities.className = 'region-cities';
          for (const [city, cityLabel] of Object.entries(chinaCities)) {
            addRegion(cities, city, cityLabel);
          }
          regionList.append(cities);
        }
      } else {
        addRegion(regionList, region, label);
      }
    }
  }

  const defaultFilter = buttons.find(button => button.getAttribute('aria-pressed') === 'true').dataset.filter;
  function selectFromUrl() {
    const category = new URL(location.href).searchParams.get('category');
    const filter = Object.keys(categorySlugs).find(key => categorySlugs[key] === category) ?? defaultFilter;
    if (panelBox.dataset.filter !== filter || !regionList.hasChildNodes()) select(filter);
  }

  for (const button of buttons) {
    button.onclick = () => {
      const filter = button.dataset.filter;
      if (panelBox.dataset.filter === filter) return;
      const url = new URL(location.href);
      url.searchParams.set('category', categorySlugs[filter]);
      history.pushState(null, '', url);
      select(filter);
    };
  }
  const access = L.control({ position: 'bottomright' });
  const accessButton = text('button', '☺︎', 'map-access');
  accessButton.type = 'button';
  accessButton.setAttribute('aria-label', 'Unlock full map');
  accessButton.setAttribute('aria-haspopup', 'dialog');
  access.onAdd = () => {
    L.DomEvent.disableClickPropagation(accessButton);
    return accessButton;
  };
  access.addTo(map);

  const dialog = document.querySelector('#map-access-dialog');
  const form = dialog.querySelector('#map-access-form');
  const input = form.querySelector('input');
  const error = form.querySelector('[role="status"]');
  accessButton.onclick = () => {
    if (fullMap) {
      fullMap = false;
      accessButton.setAttribute('aria-label', 'Unlock full map');
      select(panelBox.dataset.filter);
      return;
    }
    form.reset();
    error.textContent = '';
    showMapDialog(dialog);
    input.focus();
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (input.value.trim() !== FULL_MAP_CODE) {
      error.textContent = 'Incorrect code.';
      input.select();
      return;
    }
    fullMap = true;
    accessButton.setAttribute('aria-label', 'Return to public map');
    dialog.close();
    if (panelBox.dataset.filter === 'all') select('all');
    else buttons.find(button => button.dataset.filter === 'all').click();
  };

  window.addEventListener('popstate', selectFromUrl);
  selectFromUrl();
}

async function start() {
  if (!window.L) {
    showStatus('The map could not load. Check your connection and reload.');
    return;
  }
  const [places, tastings] = await Promise.all([
    readJSON('./places.json'), readJSON('./tastings.json')
  ]);
  const placesById = new Map(places.filter(place => place.id).map(place => [place.id, place]));
  const map = L.map('map').setView(PHILADELPHIA_CENTER, CITY_ZOOM);
  keepPopupClearOfOverlays(map);
  const icons = createPinIcons(L);
  const entries = places.map(place => {
    const marker = L.marker([place.latitude, place.longitude], {
      icon: icons.all, title: place.name, alt: place.name
    }).bindPopup('', {
      autoPan: false, minWidth: POPUP_WIDTH, maxWidth: POPUP_WIDTH,
      maxHeight: Math.min(420, Math.floor(map.getSize().y * .55))
    });
    return { place, marker };
  });
  setUpFilters(map, entries, placesById, tastings, icons);
  await addStreetMap(map);
}

start().catch(error => {
  console.error('Food map initialization failed:', error);
  showStatus('The food map could not start. Check places.json and tastings.json, then reload.');
});
