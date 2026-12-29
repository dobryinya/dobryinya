const BigGameAudio = (() => {
  function createAudio(src, loop, volume) {
    const audio = new Audio(src);
    audio.loop = loop;
    audio.volume = volume;
    audio.preload = loop ? "none" : "auto";
    return audio;
  }

  function stopAudio(audio) {
    audio.pause();
    audio.currentTime = 0;
  }

  function playAudio(audio, restart) {
    if (restart) stopAudio(audio);
    audio.play().catch(() => {});
  }

  return { createAudio, playAudio, stopAudio };
})();
