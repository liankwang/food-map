export function text(tag, value, className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  return node;
}

export function reviewParagraph(review) {
  const label = "Lian's review:";
  if (!review.startsWith(label)) return text('p', review);
  const paragraph = document.createElement('p');
  paragraph.append(text('em', label), review.slice(label.length));
  return paragraph;
}
import { updateScrollIndicator } from './scroll-indicator.js';

export function showMapDialog(dialog) {
  dialog.showModal();
  const scroller = dialog.querySelector('.dialog-scroll');
  scroller.scrollTop = 0;
  updateScrollIndicator(scroller);
}

for (const dialog of document.querySelectorAll('.map-dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.querySelector('.popup-scroll-thumb')?.classList.remove('is-scrolling');
  });
}

