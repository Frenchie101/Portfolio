const gallery = document.querySelector('.lightbox');
const photo = gallery.querySelector('img');
const stage = gallery.querySelector('.gallery-stage');
const links = [...document.querySelectorAll('.project-page .enlarge')];
let index = 0;

function showImage(position) {
  stage.classList.remove('zoomed');
  index = (position + links.length) % links.length;
  photo.src = links[index].href;
  photo.alt = links[index].querySelector('img').alt;
}

links.forEach((link, position) => {
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showImage(position);
    gallery.showModal();
  });
});

gallery.addEventListener('click', event => {
  if (event.target === gallery) gallery.close();
});
gallery.querySelector('.close').onclick = () => gallery.close();
gallery.querySelector('.prev').onclick = () => showImage(index - 1);
gallery.querySelector('.next').onclick = () => showImage(index + 1);
gallery.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showImage(index - 1);
  if (event.key === 'ArrowRight') showImage(index + 1);
});

let start;
photo.addEventListener('touchstart', event => {
  start = !stage.classList.contains('zoomed') && event.touches.length === 1 ? event.touches[0] : null;
});
photo.addEventListener('touchend', event => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) {
    showImage(index + (dx < 0 ? 1 : -1));
  }
});

stage.addEventListener('click', event => {
  if (stage.classList.contains('zoomed')) {
    stage.classList.remove('zoomed');
    return;
  }
  if (!photo.naturalWidth) return;
  // Map the click to the artwork inside the fitted image, excluding letterboxing.
  const fit = Math.min(stage.clientWidth / photo.naturalWidth, stage.clientHeight / photo.naturalHeight);
  const x = (event.offsetX - stage.clientWidth / 2) / (photo.naturalWidth * fit);
  const y = (event.offsetY - stage.clientHeight / 2) / (photo.naturalHeight * fit);
  if (Math.abs(x) > .5 || Math.abs(y) > .5) {
    gallery.close();
    return;
  }
  stage.classList.add('zoomed');
  stage.scrollLeft = (x + .5) * photo.clientWidth - stage.clientWidth / 2;
  stage.scrollTop = (y + .5) * photo.clientHeight - stage.clientHeight / 2;
});
