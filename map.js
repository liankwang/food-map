const status = document.querySelector('#status');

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
  const address = text('a', place.address, 'street');
  address.href = 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(place.name + ', ' + place.address);
  address.target = '_blank';
  address.rel = 'noopener';
  card.append(text('h3', place.name), address);
  if (place.photo) {
    const photo = document.createElement('img');
    photo.className = 'review-photo';
    photo.alt = place.photoAlt || place.name;
    photo.src = place.photo;
    card.append(photo);
  }
  if (place.review) card.append(text('p', place.review));

  const visitCount = place.visitCountLabel ?? place.visits?.length ?? (place.date ? 1 : 0);
  card.append(text('p', `Times we’ve been: ${visitCount}`, 'visit-count'));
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

async function start() {
  const places = await readJSON('./places.json');
  if (!window.L) {
    showStatus('The map could not load. Check your connection and reload.');
    return;
  }
  const map = L.map('map');
  for (const place of places) {
    const icon = L.divIcon({
      className: '', html: '<span class="pin" aria-hidden="true"></span>',
      iconSize: [28, 34], iconAnchor: [14, 33], popupAnchor: [0, -29]
    });
    L.marker([place.latitude, place.longitude], {
      icon, title: place.name, alt: place.name
    }).addTo(map).bindPopup(reviewCard(place), {
      maxWidth: 300, maxHeight: Math.min(420, Math.floor(map.getSize().y * .55))
    }).on('popupopen', ({ popup }) => {
      const card = popup.getContent();
      const photo = card.querySelector('img');
      if (photo) photo.onload = () => popup.update();
    });
  }
  map.setView([39.9495, -75.1719], 16);
  await addStreetMap(map);
}

start().catch(() => showStatus('The food map could not start. Check places.json and reload.'));
