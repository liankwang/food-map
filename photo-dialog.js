import { showMapDialog } from './dom.js';

const dialog = document.querySelector('#photo-dialog');
const stage = dialog.querySelector('.photo-viewer');
const controls = dialog.querySelector('.photo-controls');
const position = controls.querySelector('output');
let frame;
let createFrame;
let count;
let index;
let thumbnailAspect;

function fitPhoto() {
  if (!frame) return;
  const [numerator, denominator = 1] = getComputedStyle(frame).aspectRatio.split('/').map(Number);
  const aspect = numerator > 0 && denominator > 0 ? numerator / denominator : thumbnailAspect;
  const width = Math.min(stage.clientWidth, stage.clientHeight * aspect);
  frame.style.width = `${width}px`;
  frame.style.height = `${width / aspect}px`;
}

function showPhoto(offset) {
  index = (index + offset + count) % count;
  frame = createFrame(index);
  stage.replaceChildren(frame);
  position.textContent = `${index + 1} / ${count}`;
  fitPhoto();
}

const observer = new ResizeObserver(fitPhoto);
dialog.addEventListener('click', event => {
  if (event.target === stage || event.target === stage.parentElement) dialog.close();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  observer.disconnect();
  stage.replaceChildren();
  frame = undefined;
  createFrame = undefined;
});
dialog.addEventListener('keydown', event => {
  if (event.key === 'Escape') event.stopPropagation();
  if (count > 1 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    event.preventDefault();
    event.stopPropagation();
    showPhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
controls.querySelector('.photo-previous').addEventListener('click', () => showPhoto(-1));
controls.querySelector('.photo-next').addEventListener('click', () => showPhoto(1));

export function openPhoto(place, thumbnail, photoCount, renderPhoto) {
  const bounds = thumbnail.getBoundingClientRect();
  thumbnailAspect = bounds.width && bounds.height ? bounds.width / bounds.height : 3 / 2;
  dialog.setAttribute('aria-label', `Photos of ${place.name}`);
  count = photoCount;
  index = 0;
  createFrame = renderPhoto;
  controls.hidden = count === 1;
  showPhoto(0);
  showMapDialog(dialog);
  fitPhoto();
  observer.observe(stage);
}
