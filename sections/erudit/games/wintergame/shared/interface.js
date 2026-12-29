'use strict';

function createWinterMenu(modal, musicButton, play) {
  const $ = (selector) => document.querySelector(selector);
  if (!document.fullscreenEnabled) $('#full').hidden = true;
  $('#full').onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
  document.onfullscreenchange = () =>
    ($('#full').textContent = document.fullscreenElement
      ? 'Выйти из полноэкранного режима'
      : 'На весь экран');

  function show(title, body, tag = '', closable = true) {
    play('open');
    modal.innerHTML =
      (closable ? '<button class="close" aria-label="Закрыть">×</button>' : '') +
      `${tag ? '<small>' + tag + '</small>' : ''}<h2 id="title">${title}</h2>${body}`;
    if (closable) $('.close').onclick = () => modal.close();
    modal.oncancel = (e) => {
      if (!closable) e.preventDefault();
    };
    closeMenu();
    modal.prepend(musicButton);
    modal.showModal();
    modal.scrollTop = 0;
  }
  modal.onclose = () => {
    if (!modal.open) $('#sound').before(musicButton);
  };

  const settings = $('#settings'),
    controls = $('#controls');
  function closeMenu() {
    controls.hidden = true;
    settings.setAttribute('aria-expanded', 'false');
  }
  settings.onclick = () => {
    controls.hidden = !controls.hidden;
    settings.setAttribute('aria-expanded', !controls.hidden);
  };
  document.addEventListener('click', (event) => {
    if (!event.target.closest('header')) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !controls.hidden) {
      closeMenu();
      settings.focus();
    }
  });

  return { show, closeMenu };
}

function createSnowfall(canvas, reduced, isVisible = () => true) {
  const ctx = canvas.getContext('2d');
  const snow = Array.from({ length: 135 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.6 + Math.random() * 2.1,
  }));
  function resize() {
    canvas.width = canvas.parentNode.clientWidth;
    canvas.height = canvas.parentNode.clientHeight;
  }
  resize();
  addEventListener('resize', resize);
  let snowTimer;
  function draw(t) {
    cancelAnimationFrame(snowTimer);
    if (!isVisible()) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    for (const { x, y, r } of snow) {
      ctx.globalAlpha = r * 0.24;
      ctx.beginPath();
      ctx.arc(
        x * canvas.width + 14 * Math.sin(t * 0.0006 + y * 80),
        (y * canvas.height + r * t * 0.019) % canvas.height,
        r,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    if (!reduced) snowTimer = requestAnimationFrame(draw);
  }

  return draw;
}
