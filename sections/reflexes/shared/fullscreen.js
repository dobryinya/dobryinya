(() => {
  const bar = document.querySelector('.page-bar');
  const root = document.documentElement;
  if (!document.fullscreenEnabled) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'fullscreen-toggle';
  button.innerHTML = `
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none"
         stroke="currentColor" stroke-width="2" stroke-linecap="round"
         stroke-linejoin="round" aria-hidden="true">
      <path />
    </svg>`;

  function update() {
    const active = Boolean(document.fullscreenElement);
    button.title = active ? 'Выйти из полноэкранного режима' : 'На весь экран';
    button.setAttribute('aria-label', button.title);
    button.querySelector('path').setAttribute('d', active
      ? 'M3 8h5V3 M16 3v5h5 M21 16h-5v5 M8 21v-5H3'
      : 'M3 8V3h5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5');
  }

  button.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.requestFullscreen();
    } catch {
      button.title = 'Браузер не разрешил полноэкранный режим';
    }
  });

  document.addEventListener('fullscreenchange', update);
  update();
  (bar.querySelector('.page-controls') || bar).append(button);
})();
