const BigGameMechanics = (() => {
  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  function randomInt(min, max) {
    return Math.floor(random(min, max + 1));
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function initYear() {
    const yearEl = document.getElementById("year");
    if (yearEl instanceof HTMLElement) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  function getSpeedMultiplier(stages, elapsed) {
    let multiplier = 1;
    stages.forEach(function(stage) {
      if (elapsed >= stage.from) {
        multiplier = stage.multiplier;
      }
    });
    return multiplier;
  }

  function updateRaceHud(state, duration, timeEl, speedEl, progressBar) {
    if (timeEl instanceof HTMLElement) {
      timeEl.textContent = String(Math.max(0, Math.ceil(state.timeLeft)));
    }

    if (speedEl instanceof HTMLElement) {
      speedEl.textContent = state.speedMultiplier.toFixed(2).replace(/0$/, "") + "x";
    }

    if (progressBar instanceof HTMLElement) {
      progressBar.style.width = (state.elapsed / duration * 100) + "%";
    }
  }

  return { random, randomInt, clamp, initYear, getSpeedMultiplier, updateRaceHud };
})();
