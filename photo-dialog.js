import { showMapDialog } from './dom.js';

const dialog = document.querySelector('#photo-dialog');
const stage = dialog.querySelector('.photo-viewer');
let frame;
let frameWidth;
let frameHeight;

function fitPhoto() {
  if (!frame || !frameWidth || !frameHeight) return;
  const scale = Math.min(stage.clientWidth / frameWidth, stage.clientHeight / frameHeight);
  frame.style.width = `${frameWidth * scale}px`;
  frame.style.height = `${frameHeight * scale}px`;
}

const observer = new ResizeObserver(fitPhoto);
dialog.addEventListener('click', event => {
  if (event.target === stage || event.target === stage.parentElement) dialog.close();
});
dialog.addEventListener('close', () => observer.disconnect());
dialog.addEventListener('keydown', event => {
  // Let the dialog handle Escape without passing it to the map underneath.
  if (event.key === 'Escape') event.stopPropagation();
});

export function openPhoto(place, thumbnail) {
  dialog.setAttribute('aria-label', `Photo of ${place.name}`);
  const bounds = thumbnail.getBoundingClientRect();
  frameWidth = bounds.width;
  frameHeight = bounds.height;
  // Reuse the thumbnail's framing rules and original image at a larger size.
  frame = document.createElement('div');
  frame.className = thumbnail.className;
  frame.append(thumbnail.querySelector('img').cloneNode(true));
  stage.replaceChildren(frame);
  showMapDialog(dialog);
  observer.observe(stage);
  fitPhoto();
}
