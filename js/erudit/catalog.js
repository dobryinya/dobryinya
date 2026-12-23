(() => {
  const catalog = document.querySelector('.catalog');
  const filters = catalog.querySelector('.catalog-filters');
  const search = catalog.querySelector('input[type="search"]');
  const status = catalog.querySelector('.catalog-status');
  const empty = catalog.querySelector('.catalog-empty');
  const groups = [...catalog.querySelectorAll('.subject')];
  const cards = [...catalog.querySelectorAll('.activities li')];
  const normalize = text => text.toLowerCase().replaceAll('ё', 'е').trim();
  const index = new Map();

  // Источник категорий, счётчиков и поиска — сама разметка каталога.
  const all = filters.querySelector('button');
  for (const group of groups) {
    const {topic, label} = group.dataset;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.filter = topic;
    button.textContent = label;
    filters.append(button);
    for (const card of group.querySelectorAll('li')) {
      index.set(card, normalize([label, group.querySelector('h2').textContent,
        card.querySelector('h3').textContent, card.querySelector('p').textContent,
        card.dataset.keywords].join(' ')));
    }
  }
  const buttons = [...filters.querySelectorAll('button')];
  for (const button of buttons) {
    const count = document.createElement('span');
    count.textContent = button === all ? cards.length :
      groups.find(g => g.dataset.topic === button.dataset.filter).querySelectorAll('li').length;
    button.append(count);
  }

  let selected = 'all';
  function render() {
    const words = normalize(search.value).split(/\s+/);
    let total = 0;
    for (const group of groups) {
      const match = selected === 'all' || group.dataset.topic === selected;
      let shown = 0;
      for (const card of group.querySelectorAll('li')) {
        card.hidden = !match || !words.every(word => index.get(card).includes(word));
        if (!card.hidden) shown++;
      }
      group.hidden = !shown;
      total += shown;
    }
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === selected));
    }
    status.textContent = search.value.trim() ? (total ? 'Найдено игр: ' + total : 'Таких игр не нашлось') : '';
    empty.hidden = total !== 0;
  }

  // Сохраняем вид каталога при возврате из игры без отдельной записи на каждую букву.
  function update() {
    render();
    const url = new URL(location.href);
    if (selected === 'all') url.searchParams.delete('topic');
    else url.searchParams.set('topic', selected);
    if (search.value.trim()) url.searchParams.set('q', search.value);
    else url.searchParams.delete('q');
    if (location.protocol !== 'file:') history.replaceState(history.state, '', url);
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    const topic = params.get('topic');
    selected = groups.some(group => group.dataset.topic === topic) ? topic : 'all';
    search.value = (params.get('q') || '').slice(0, search.maxLength);
    render();
  }

  filters.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    selected = button.dataset.filter;
    update();
  });
  search.addEventListener('input', update);
  empty.querySelector('button').addEventListener('click', () => {
    selected = 'all';
    search.value = '';
    update();
    search.focus();
  });
  window.addEventListener('popstate', restore);
  restore();
  filters.hidden = search.parentElement.hidden = false;
})();
