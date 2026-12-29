function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createTrainer(state, renderQuestion) {
  function resetRun(reviewMode = false) {
    state.index = 0;
    state.firstTryCorrect = 0;
    state.attempts = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.currentMistakes = 0;
    state.currentResolved = false;
    state.mistakes = [];
    state.finished = false;
    state.reviewMode = reviewMode;
  }

  function updateHud() {
    const total = state.questions.length;

    document.querySelector('[data-role="question-counter"]').textContent =
      `${Math.min(state.index + 1, total)} из ${total}`;

    document.querySelector('[data-role="score-counter"]').textContent =
      state.firstTryCorrect;

    document.querySelector('[data-role="streak-counter"]').textContent =
      state.streak;
  }

  function renderProgress() {
    const total = state.questions.length;
    let progress = "";

    for (let i = 0; i < total; i++) {
      if (i < state.index) progress += "😊";
      else if (i === state.index) progress += "🙂";
      else progress += "⚪";
    }

    document.querySelector('[data-role="emoji-progress"]').textContent = progress;
  }

  function showScreen(name) {
    document.querySelectorAll(".trainer-screen").forEach(screen => {
      screen.classList.toggle("is-active", screen.dataset.screen === name);
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startMistakeReview() {
    if (!state.mistakes.length) return;

    state.questions = shuffle(
      state.mistakes.map(q => ({
        ...structuredClone(q),
        id: createId()
      }))
    );

    resetRun(true);
    showScreen("training");
    renderQuestion();
  }

  return { resetRun, updateHud, renderProgress, showScreen, startMistakeReview };
}
