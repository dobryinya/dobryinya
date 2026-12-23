// Подключайте этот скрипт на месте шапки. Для нового раздела добавьте запись в sections.
(() => {
  const sections = [
    { page: 'tropa', title: 'Тропа Добра',
      games: ['backpack', 'balloons', 'bridge', 'dishes', 'granny', 'puppy', 'tower', 'vase', 'wordsearch'] },
    { page: 'biggame', title: 'Народы России',
      games: ['eagle', 'farfish', 'kladovka', 'kuresh', 'memory', 'northgame', 'ruhie', 'sabantuy', 'taiga'] },
    { page: 'erudit', title: 'Добрыня-эрудит',
      games: ['area-perimeter', 'components', 'expressions', 'math-rebus', 'measures', 'mental-chain',
        'multiplication', 'multiplication_division', 'pushkin-quiz', 'river-puzzle', 'vpr-shop'] },
    { page: 'reflexes', title: 'Мастерская рефлексии' }
  ];
  const styles = document.createElement('link');
  styles.rel = 'stylesheet';
  styles.href = new URL('../../css/core/navigation.css', document.currentScript.src).href;
  document.head.append(styles);

  const current = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
  const nav = document.createElement('nav');
  nav.className = 'top-nav';
  nav.setAttribute('aria-label', 'Основная навигация');
  nav.innerHTML = `
    <div class="top-nav__inner">
      <a class="top-nav__brand" href="index.html">Уроки с Добрыней</a>
      <button class="top-nav__burger" id="nav-burger" type="button" aria-expanded="false"
              aria-controls="nav-menu" aria-label="Открыть меню">
        <span></span><span></span><span></span>
      </button>
      <div class="top-nav__menu" id="nav-menu"></div>
    </div>`;
  const brand = nav.querySelector('a');
  const burger = nav.querySelector('button');
  const menu = nav.querySelector('#nav-menu');
  if (current === 'index') {
    brand.href = '#top';
    brand.classList.add('is-active');
    brand.setAttribute('aria-current', 'page');
  }
  for (const {page, title, games = []} of sections) {
    const link = document.createElement('a');
    link.href = page + '.html';
    link.className = 'top-nav__link';
    link.textContent = title;
    if (current === page || games.includes(current)) {
      link.classList.add('is-active');
      link.setAttribute('aria-current', current === page ? 'page' : 'location');
    }
    menu.append(link);
  }
  document.currentScript.replaceWith(nav);

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  burger.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  document.addEventListener('click', event => {
    if (!nav.contains(event.target) || event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      burger.focus();
    }
  });
  nav.addEventListener('focusout', event => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) setOpen(false);
  });
  window.addEventListener('resize', () => {
    if (!burger.offsetWidth) setOpen(false);
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) setOpen(false);
  });
})();
