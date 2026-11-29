const nav = document.querySelector('#places');
const status = document.querySelector('#status');
const detail = document.querySelector('#detail');

function showStatus(message) {
  status.textContent = message;
  status.hidden = false;
}

async function readJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(path);
  return response.json();
}

function text(tag, value, className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  return node;
}

function reviewCard(place) {
  const card = document.createElement('div');
  card.className = 'entry';
  const visit = text('time', new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(place.date + 'T00:00:00Z')));
  visit.dateTime = place.date;
  const metadata = document.createElement('footer');
  metadata.append(text('span', place.food), visit);
  card.append(text('h3', place.name), text('span', place.address, 'street'),
    text('p', place.review), metadata);
  return card;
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
  const layer = L.tileLayer('https://api.maptiler.com/maps/streets-v4/256/{z}/{x}/{y}.png?key=' + encodeURIComponent(key), {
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

async function start() {
  const places = await readJSON('./places.json');
  const map = window.L ? L.map('map') : null;
  document.querySelector('#count').textContent = places.length;
  for (const place of places) {
    const button = text('button', place.name);
    button.append(text('span', place.address.split(',')[0], 'street'));
    nav.append(button);
    if (!map) {
      button.onclick = () => {
        detail.replaceChildren(reviewCard(place));
        detail.hidden = false;
      };
      continue;
    }
    const icon = L.divIcon({
      className: '', html: '<span class="pin" aria-hidden="true"></span>',
      iconSize: [28, 34], iconAnchor: [14, 33], popupAnchor: [0, -29]
    });
    const marker = L.marker([place.latitude, place.longitude], {
      icon, title: place.name, alt: place.name
    }).addTo(map).bindPopup(reviewCard(place), { maxWidth: 260 });
    button.setAttribute('aria-pressed', 'false');
    marker.on('popupopen', () => button.setAttribute('aria-pressed', 'true'));
    marker.on('popupclose', () => button.setAttribute('aria-pressed', 'false'));
    button.onclick = () => marker.openPopup();
  }
  if (!map) {
    showStatus('The map could not load. Select a place to read its review.');
    return;
  }
  if (places.length) {
    map.fitBounds(places.map(p => [p.latitude, p.longitude]), { padding: [40, 40], maxZoom: 16 });
  } else {
    map.setView([39.95, -75.17], 14);
  }
  await addStreetMap(map);
}

start().catch(() => showStatus('The food map could not start. Check places.json and reload.'));
