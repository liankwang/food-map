import { text, reviewParagraph, showMapDialog } from './dom.js';

function openTasting(tasting, places, selectedFollowUp) {
  const dialog = document.querySelector('#tasting-dialog');
  dialog.querySelector('h2').textContent = tasting.title;
  const date = dialog.querySelector('#tasting-date');
  date.dateTime = tasting.date;
  date.textContent = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long', timeZone: 'UTC'
  }).format(new Date(tasting.date));
  const content = dialog.querySelector('#tasting-content');
  const photo = document.createElement('img');
  photo.src = tasting.photo;
  photo.alt = tasting.photoAlt;
  content.replaceChildren(photo, text('p', tasting.intro, 'tasting-intro'));
  for (const [index, { placeId, review }] of tasting.entries.entries()) {
    const heading = document.createElement('h3');
    heading.append(text('span', `${index + 1}.`, 'tasting-rank'), ' ' + places.get(placeId).name);
    content.append(heading, reviewParagraph(review));
  }
  let followUpStart;
  for (const followUp of tasting.followUps ?? []) {
    const heading = text('h3', followUp.title);
    const divider = text('hr', '', 'tasting-follow-up-divider');
    content.append(divider, heading, reviewParagraph(followUp.review));
    if (followUp === selectedFollowUp) followUpStart = divider;
  }
  showMapDialog(dialog);
  followUpStart?.scrollIntoView({ block: 'start' });
}

export function tastingButton(tasting, places, selectedFollowUp) {
  const button = text('button', tasting.title, 'tasting-link');
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.onclick = () => openTasting(tasting, places, selectedFollowUp);
  return button;
}
