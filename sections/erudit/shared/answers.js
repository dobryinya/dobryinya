function renderAnswerArea(mode, answer, buildAnswerOptions) {
  const answerArea = document.querySelector('[data-role="answer-area"]');
  if (mode === 'mixed') {
    mode = Math.random() < 0.5 ? 'choice' : 'input';
  }

  if (mode === 'input') {
    answerArea.innerHTML = `
      <div class="input-answer">
        <input data-role="answer-input" type="number" inputmode="numeric"
               min="0" autocomplete="off" aria-label="Введите ответ">
        <button class="trainer-btn trainer-btn--primary" type="button"
                data-action="check-input">Проверить</button>
      </div>`;
    requestAnimationFrame(() => answerArea.querySelector('[data-role="answer-input"]')?.focus());
    return;
  }

  const buttons = buildAnswerOptions(answer).map(value => `
    <button type="button" class="answer-card" data-answer="${value}">${value}</button>
  `);
  answerArea.innerHTML = `<div class="answer-grid">${buttons.join('')}</div>`;
}

function disableAnswers() {
  const controls = '[data-answer], [data-role="answer-input"], [data-action="check-input"]';
  document.querySelectorAll(controls).forEach(control => {
    control.disabled = true;
  });
}
