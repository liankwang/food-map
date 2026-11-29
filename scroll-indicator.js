export function updateScrollIndicator(content) {
  let thumb = content.parentElement.querySelector('.popup-scroll-thumb');
  if (!thumb) {
    thumb = document.createElement('span');
    thumb.className = 'popup-scroll-thumb';
    thumb.setAttribute('aria-hidden', 'true');
    content.parentElement.append(thumb);
    let hideTimer;
    content.addEventListener('scroll', () => {
      updatePopupScrollThumb(content, thumb);
      if (thumb.hidden) return;
      thumb.classList.add('is-scrolling');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => thumb.classList.remove('is-scrolling'), 500);
    });
  }
  updatePopupScrollThumb(content, thumb);
}

function updatePopupScrollThumb(content, thumb) {
  const available = content.clientHeight;
  const overflow = content.scrollHeight - available;
  thumb.hidden = overflow <= 0;
  if (thumb.hidden) return;
  const inset = 3;
  const trackHeight = Math.max(0, available - inset * 2);
  const height = Math.min(trackHeight, Math.max(12, trackHeight * available / content.scrollHeight));
  const progress = Math.min(1, Math.max(0, content.scrollTop / overflow));
  thumb.style.height = height + 'px';
  thumb.style.top = content.offsetTop + inset + (trackHeight - height) * progress + 'px';
}
