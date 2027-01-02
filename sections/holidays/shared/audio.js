(function() {
  "use strict";

  const button = document.getElementById("sound");
  const key = "holidays-2027:sound";
  const music = new Audio();
  music.preload = "none";
  music.loop = true;
  music.volume = 0.13;
  music.src = button.dataset.music;
  let context;
  let lastTap = -Infinity;

  function enabled() {
    return button.getAttribute("aria-pressed") === "true";
  }

  function sync() {
    try {
      button.setAttribute("aria-pressed", String(localStorage.getItem(key) !== "off"));
    } catch {
      // При запрете хранилища оставляем текущее состояние кнопки.
    }
    if (!enabled()) {
      music.pause();
    }
  }

  // Короткий мягкий стук с плавной атакой и затуханием.
  function tap(knock) {
    if (!window.AudioContext || performance.now() - lastTap < 120) {
      return;
    }
    lastTap = performance.now();
    context ||= new AudioContext();
    if (context.state === "suspended") {
      context.resume();
    }
    const now = context.currentTime;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.frequency.setValueAtTime(knock ? 245 : 480, now);
    tone.frequency.exponentialRampToValueAtTime(knock ? 98 : 240, now + 0.055);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(knock ? 0.17 : 0.045, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    tone.connect(gain).connect(context.destination);
    tone.start(now);
    tone.stop(now + 0.1);
  }

  function play() {
    if (enabled() && music.paused && !document.hidden) {
      music.play().catch(function() {});
    }
  }

  button.addEventListener("click", function() {
    button.setAttribute("aria-pressed", String(!enabled()));
    if (!enabled()) {
      music.pause();
    }
    try {
      localStorage.setItem(key, enabled() ? "on" : "off");
    } catch {
      // Настройка действует до перезагрузки.
    }
  });

  document.addEventListener("click", function(event) {
    if (enabled() && event.target.closest("button")) {
      play();
      tap(event.target.closest("[data-knock]"));
    }
  });
  document.addEventListener("visibilitychange", function() {
    if (document.hidden) {
      music.pause();
    } else if (music.currentTime > 0) {
      play();
    }
  });
  window.addEventListener("pagehide", () => music.pause());
  window.addEventListener("pageshow", sync);
  window.addEventListener("storage", sync);
  sync();
})();
