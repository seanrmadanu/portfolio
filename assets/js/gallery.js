(() => {
  const viewer = document.querySelector('.shot-viewer');
  if (!viewer || !viewer.showModal) return;
  const links = [...document.querySelectorAll('.shots a')];
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('output');
  let index = 0;
  function show(i) {
    index = (i + links.length) % links.length;
    image.src = links[index].href;
    image.alt = links[index].querySelector('img').alt;
    caption.textContent = (index + 1) + ' / ' + links.length + ' · ' + image.alt;
  }
  links.forEach((link, i) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    show(i);
    viewer.showModal();
  }));
  viewer.querySelector('[data-prev]').onclick = () => show(index - 1);
  viewer.querySelector('[data-next]').onclick = () => show(index + 1);
  viewer.querySelector('[data-close]').onclick = () => viewer.close();
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
})();
