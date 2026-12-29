'use strict';

function createWinterMusic(key, modal, track, greeting) {
  let music;
  function setMusicVolume() {
    if (music) music.volume = volume / (greeting && !greeting.paused ? 400 : 100);
  }
  let musicOn = true,
    volume = 12;
  try {
    musicOn = localStorage.getItem(key + '.music') !== 'off';
    volume = Number(localStorage.getItem(key + '.volume') ?? 12);
  } catch {}
  const musicButton = document.querySelector('#music');
  function syncMusic() {
    musicButton.setAttribute('aria-pressed', musicOn);
    musicButton.title = musicOn ? 'Выключить музыку' : 'Включить музыку';
    if (!musicOn || document.hidden) {
      music?.pause();
      return;
    }
    music ??= new Audio(track);
    music.preload = "none";
    music.loop = true;
    setMusicVolume();
    music.play().catch((error) => {
      if (error.name === 'AbortError' || error.name === 'NotAllowedError') return;
      musicOn = false;
      syncMusic();
      music = null;
      const msg = document.createElement('output');
      msg.textContent = `Музыка недоступна. Проверьте ${track}`;
      (modal.open ? modal : document.body).append(msg);
      setTimeout(() => msg.remove(), 3500);
    });
  }
  musicButton.onclick = () => {
    musicOn = !musicOn;
    try {
      localStorage.setItem(key + '.music', musicOn ? 'on' : 'off');
    } catch {}
    syncMusic();
  };
  // Retry playback after a user gesture when autoplay was blocked.
  function resumeMusic(event) {
    if (musicOn && music?.paused && !musicButton.contains(event.target)) syncMusic();
  }
  document.addEventListener('click', resumeMusic, true);
  document.addEventListener('keydown', resumeMusic, true);

  function bindVolume() {
    modal.querySelector('#volume').oninput = (event) => {
      volume = Number(event.target.value);
      modal.querySelector('#level').textContent = volume + '%';
      setMusicVolume();
      try {
        localStorage.setItem(key + '.volume', volume);
      } catch {}
    };
  }

  return {
    musicButton,
    syncMusic,
    setMusicVolume,
    bindVolume,
    get volume() {
      return volume;
    },
  };
}
