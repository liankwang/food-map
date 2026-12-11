import { text, reviewParagraph } from './dom.js';
import { tastingButton } from './tasting-article.js';
import { openPhoto } from './photo-dialog.js?v=photo-carousel';

export function placePresentation(place, filter) {
  return { ...place, ...place.popupByFilter?.[filter] };
}

function photoFrame(place, { photo, photoAlt, photoPosition, photoCrop, rotatePhoto }, tag = 'div') {
  const image = document.createElement('img');
  image.className = 'review-photo';
  image.alt = photoAlt || place.name;
  image.src = photo;
  if (photoPosition) image.style.objectPosition = photoPosition;
  const frame = document.createElement(tag);
  frame.className = 'review-photo-frame';
  if (photoCrop === 'soft-serve') frame.classList.add('soft-serve-crop');
  if (photoCrop === 'landscape') frame.classList.add('landscape-crop');
  if (photoCrop === 'menu') frame.classList.add('menu-crop');
  frame.classList.toggle('rotate-photo', Boolean(rotatePhoto));
  frame.classList.toggle('rotate-photo-left', rotatePhoto === 'left');
  const fitPortrait = () => {
    frame.classList.toggle('portrait-photo',
      !rotatePhoto && photoCrop !== 'landscape' && image.naturalHeight > image.naturalWidth);
  };
  image.addEventListener('load', fitPortrait);
  if (image.complete) fitPortrait();
  frame.append(image);
  return frame;
}

export function reviewCard(place, filter, places, tastings) {
  const presentation = placePresentation(place, filter);
  const { review } = presentation;
  const card = document.createElement('div');
  card.className = 'entry';
  const address = text('a', place.address, 'street');
  address.href = 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(place.name + ', ' + place.address);
  address.target = '_blank';
  address.rel = 'noopener';
  card.append(text('h3', place.name), address);
  const photos = [
    ...(presentation.photo ? [presentation] : []),
    ...(presentation.additionalPhotos ?? [])
  ];
  if (photos.length) {
    const thumbnail = photoFrame(place, photos[0], 'button');
    thumbnail.type = 'button';
    thumbnail.setAttribute('aria-label', photos.length > 1
      ? `View ${photos.length} photos of ${place.name}`
      : `Enlarge photo: ${thumbnail.querySelector('img').alt}`);
    thumbnail.setAttribute('aria-haspopup', 'dialog');
    thumbnail.setAttribute('aria-controls', 'photo-dialog');
    thumbnail.addEventListener('click', event => {
      event.stopPropagation();
      openPhoto(place, thumbnail, photos.length, index => photoFrame(place, photos[index]));
    });
    card.append(thumbnail);
  }
  if (review) card.append(reviewParagraph(review));

  const footer = document.createElement('footer');
  footer.className = 'place-footer';
  const visitCount = place.visitCountLabel ?? place.visits?.length ?? (place.date ? 1 : 0);
  if (visitCount) footer.append(text('p', `Times we’ve been: ${visitCount}`));
  for (const tasting of tastings) {
    const followUp = tasting.followUps?.find(entry => entry.placeId === place.id);
    if (!followUp && !tasting.entries.some(entry => entry.placeId === place.id)) continue;
    const line = text('p', 'Part of ');
    line.append(tastingButton(tasting, places, followUp));
    footer.append(line);
  }
  if (footer.childElementCount) card.append(footer);
  return card;
}
