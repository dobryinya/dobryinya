(() => {
  const controls = document.querySelector('.map-switch');
  const map = document.querySelector('[data-map]');
  const list = document.querySelector('.map-list');

  controls.hidden = false;
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-view]');
    if (!button) return;

    map.hidden = button.dataset.view === 'list';
    list.hidden = !map.hidden;
    for (const option of controls.children) {
      option.setAttribute('aria-pressed', String(option === button));
    }
  });
})();
