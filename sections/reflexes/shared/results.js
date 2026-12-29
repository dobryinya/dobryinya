(() => {
  const panel = document.querySelector('.stats, .class-results, .class-progress');
  if (!panel) return;

  const openButton = document.createElement('button');
  openButton.className = 'show-results';
  openButton.type = 'button';
  openButton.textContent = 'Показать итоги классу';
  openButton.setAttribute('aria-haspopup', 'dialog');
  panel.after(openButton);

  const dialog = document.createElement('dialog');
  dialog.className = 'class-display';
  dialog.setAttribute('aria-labelledby', 'class-display-title');
  dialog.innerHTML = `
    <h2 id="class-display-title"></h2>
    <div></div>
    <form method="dialog"><button>Вернуться к игре</button></form>
  `;
  dialog.querySelector('h2').textContent = document.querySelector('h1').textContent;
  document.body.append(dialog);
  const rows = dialog.querySelector('div');

  function addResult(label, value) {
    const row = document.createElement('p');
    const number = document.createElement('strong');
    number.textContent = value;
    row.append(label, number);
    rows.append(row);
  }

  openButton.addEventListener('click', () => {
    rows.replaceChildren();
    if (panel.matches('.class-results')) {
      addResult('Ответов', panel.querySelector('#response-count').textContent);
      addResult('Средний заряд', panel.querySelector('#average-charge').textContent);
    }

    panel.querySelectorAll('.stats > div, .class-counts > div, .distribution-row').forEach(row => {
      const label = row.querySelector('span:not(.count-dot)');
      const number = row.querySelector('b, strong, .distribution-count');
      addResult(label.textContent, number.textContent);
    });

    if (panel.matches('.class-progress')) {
      addResult('Восхождение класса', panel.querySelector('#step-count').textContent);
    }
    dialog.showModal();
  });
})();
