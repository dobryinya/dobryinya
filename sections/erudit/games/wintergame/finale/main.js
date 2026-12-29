'use strict';
const mission = $('#mission');
const greeting =
  'Дорогие ребята! Это я, Дед Мороз! Только поглядите, как сияет ёлочка! Все письма дошли, подарки уложены, а мои сани уже летят к вам. Спасибо, что помогали друг другу и не сдавались! Желаю вам в новом году верных друзей, весёлых открытий и побольше поводов для улыбок. С Новым годом, мои замечательные помощники!';
const voice = new Audio();
let sceneId = 0,
  drag = null;
function go(stage) {
  sceneId++;
  main.dataset.stage = stage;
  screen(stage === 'intro' ? 'intro' : stage === 'end' ? 'finish' : 'play');
  hero.hidden = stage !== 'intro' && stage !== 'flight';
  mission.replaceChildren();
  if (stage !== 'intro') {
    game.stage = stage;
    save();
  }
}
function intro() {
  voice.pause();
  go('intro');
  panel.innerHTML =
    '<h1>Операция<span>«Новый год»</span></h1>' +
    (saved && !saved.finished
      ? '<button class="primary" id="resume">Продолжить</button><button class="secondary" id="new">Новая игра</button>'
      : '<button class="primary" id="solo">Начать приключение</button>');
  bindMenu(start, fresh);
}
function fresh() {
  start({
    stage: 'ice',
    rings: [1, 2, 3].map(() => 1 + Math.floor(Math.random() * 3)),
    placed: [],
    round: 0,
    paths: [],
  });
}
function start(state) {
  game = state;
  play('open');
  ({ ice, pack, stars, flight })[game.stage]();
}
setup(
  '<p>Поверните кольца, чтобы соединить все лучи снежинки.</p><p>Затем выберите подарок и место для его верхнего левого угла. Коробку можно повернуть, перетащить или вернуть нажатием.</p><p>В небе повторите три звёздные мелодии. Последовательность можно посмотреть ещё раз.</p>',
  intro,
);
function layout(title, instruction, body) {
  mission.innerHTML = `<h2>${title}</h2><div id="prompt" role="status">${instruction}</div>${body}<div id="actions"></div>`;
}
function action(text, callback, primary = false) {
  const btn = document.createElement('button');
  btn.className = primary ? 'primary' : 'secondary';
  btn.textContent = text;
  btn.onclick = callback;
  $('#actions').append(btn);
  return btn;
}
function cleared(message, label, next) {
  $('#prompt').textContent = message;
  $('#actions').replaceChildren();
  action(label + ' →', next, true);
  play('correct');
}
function ice() {
  go('ice');
  layout(
    'Откройте ледяной замок',
    'Нажимайте на кольца, пока все лучи не соединятся.',
    '<div id="wheel"><svg viewBox="-200 -200 400 400" aria-label="Снежинка с тремя кольцами"></svg></div>',
  );
  const svg = $('#wheel svg');
  // Six identical arms cross the three rotating annuli and a fixed centre.
  const paths = [
    'M0 -42V-86 M-14 -56L0 -69 14 -56',
    'M0 -86V-137 M-24 -95L0 -117 24 -95 M-18 -114L0 -130 18 -114',
    'M0 -137V-181 M-15 -141L0 -157 15 -141 M0 -179L-7 -171 0 -163 7 -171Z',
  ];
  const arms = (path) =>
    Array.from({ length: 6 }, (_, i) => `<path transform="rotate(${60 * i})" d="${path}"/>`).join(
      '',
    );
  svg.innerHTML =
    '<circle r="193" class="rim"/>' +
    arms('M0 0V-42 M-12 -16L0 -29 12 -16') +
    paths
      .map(
        (path, i) =>
          `<g class="ring" role="button" tabindex="0" aria-label="Повернуть кольцо ${i + 1}"><circle r="${[64, 111.5, 163][i]}" stroke-width="${[44, 51, 52][i]}"/>${arms(path)}</g>`,
      )
      .join('') +
    '<circle r="9" class="gem"/>';
  const rings = Array.from(svg.querySelectorAll('.ring'));
  function refresh() {
    rings.forEach((ring, i) => {
      ring.style.transform = 'rotate(' + game.rings[i] * 15 + 'deg)';
      ring.classList.toggle('aligned', game.rings[i] % 4 === 0);
    });
    if (game.rings.every((v) => v % 4 === 0)) {
      svg.classList.add('solved');
      cleared('Замок открыт! В мастерской нас ждут подарки.', 'В мастерскую', pack);
    }
  }
  rings.forEach((ring, i) => {
    ring.onclick = () => {
      if (svg.classList.contains('solved')) return;
      game.rings[i]++;
      save();
      play([523 + i * 110]);
      refresh();
    };
    ring.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        ring.onclick();
      }
    };
  });
  action(
    'Подсказка',
    () =>
      ($('#prompt').textContent =
        'Продолжите линии от центра к краям. Верное кольцо светится золотом.'),
  );
  refresh();
}

const sizes = [
  [2, 2],
  [2, 3],
  [2, 1],
  [2, 2],
  [1, 2],
  [1, 2],
];
const names = ['Красный', 'Синий', 'Золотой', 'Зелёный', 'Сиреневый', 'Бирюзовый'];
const colors = ['#bf3740', '#3263b0', '#d87829', '#228456', '#8751af', '#218998'];
function cells({ x, y, w, h }) {
  return Array.from({ length: w * h }, (_, i) => x + (i % w) + 5 * (y + Math.floor(i / w)));
}
function fits(box, placed) {
  if (box.x < 0 || box.y < 0 || box.x + box.w > 5 || box.y + box.h > 4) return false;
  const taken = new Set(placed.flatMap(cells));
  return cells(box).every((i) => !taken.has(i));
}
// Fill the first free square recursively so hints work after arbitrary moves.
function solve(placed) {
  if (placed.length === sizes.length) return [];
  const taken = new Set(placed.flatMap(cells));
  let at = 0;
  while (taken.has(at)) at++;
  for (let id = 0; id < sizes.length; id++) {
    if (placed.some((b) => b.id === id)) continue;
    const [a, b] = sizes[id];
    for (const [w, h] of a === b
      ? [[a, b]]
      : [
          [a, b],
          [b, a],
        ]) {
      const box = { id, x: at % 5, y: Math.floor(at / 5), w, h };
      if (!fits(box, placed)) continue;
      const rest = solve([...placed, box]);
      if (rest) return [box, ...rest];
    }
  }
  return null;
}
function pack() {
  go('pack');
  layout(
    'Подарки в сани',
    'Выберите коробку и укажите место для её левого верхнего угла.',
    '<div id="packing"><div id="crate"></div><div id="tray"></div></div>',
  );
  const tray = $('#tray'),
    crate = $('#crate'),
    prompt = $('#prompt');
  let selected = null;
  const placed = game.placed;
  function available() {
    return sizes.findIndex((_, id) => !placed.some((b) => b.id === id));
  }
  function choose(id) {
    if (id < 0) {
      selected = null;
      return;
    }
    const [w, h] = sizes[id];
    selected = { id, w, h };
  }
  function boxButton(box) {
    const el = document.createElement('button');
    el.className = 'gift';
    el.style.setProperty('--color', colors[box.id]);
    el.setAttribute('aria-label', names[box.id] + ' подарок ' + box.w + ' на ' + box.h);
    el.style.gridArea = box.y + 1 + ' / ' + (box.x + 1) + ' / span ' + box.h + ' / span ' + box.w;
    return el;
  }
  function place(box) {
    if (!fits(box, placed)) {
      prompt.textContent = 'Здесь тесно. Поверните коробку или выберите другое место.';
      play('wrong');
      return;
    }
    placed.push(box);
    play('click');
    save();
    choose(available());
    drawBoard();
  }
  function mark(box) {
    crate
      .querySelectorAll('.cell')
      .forEach((el, i) => el.classList.toggle('suggested', !!box && cells(box).includes(i)));
  }
  function drawBoard() {
    crate.replaceChildren();
    tray.replaceChildren();
    $('#actions').replaceChildren();
    prompt.textContent =
      'Уложено ' + placed.length + ' из 6. Нажмите на уложенный подарок, чтобы вернуть его.';
    for (let i = 0; i < 20; i++) {
      const cell = document.createElement('button');
      cell.className = 'cell';
      const x = i % 5,
        y = Math.floor(i / 5);
      cell.style.gridArea = y + 1 + ' / ' + (x + 1);
      cell.setAttribute('aria-label', 'Ряд ' + (y + 1) + ', место ' + (x + 1));
      cell.disabled = placed.some((b) => cells(b).includes(i));
      cell.onclick = () => {
        if (selected) place({ ...selected, x, y });
      };
      crate.append(cell);
    }
    for (const box of placed) {
      const el = boxButton(box);
      el.onclick = () => {
        placed.splice(placed.indexOf(box), 1);
        selected = { ...box };
        play('click');
        save();
        drawBoard();
      };
      crate.append(el);
    }
    if (!selected) {
      cleared('Все подарки на месте! Осталось зажечь путь.', 'К звёздам', stars);
      return;
    }
    sizes.forEach(([w, h], id) => {
      if (placed.some((b) => b.id === id)) return;
      const slot = document.createElement('div');
      const active = id === selected.id;
      const box = active ? selected : { id, w, h };
      const el = boxButton({ ...box, x: 0, y: 0 });
      el.style.width = box.w * 30 + '%';
      el.style.height = box.h * 30 + '%';
      slot.className = active ? 'slot chosen' : 'slot';
      el.onclick = () => {
        choose(id);
        play('click');
        drawBoard();
      };
      el.onpointerdown = (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        el.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY };
      };
      el.onpointermove = (e) => {
        if (!drag || !el.hasPointerCapture(e.pointerId)) return;
        if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
        const r = crate.getBoundingClientRect(),
          unit = crate.clientWidth / 5;
        if (!drag.ghost) {
          drag.ghost = el.cloneNode(true);
          drag.ghost.classList.add('ghost');
          drag.ghost.style.width = unit * box.w + 'px';
          drag.ghost.style.height = unit * box.h + 'px';
          document.body.append(drag.ghost);
        }
        const left = e.clientX - (unit * box.w) / 2,
          top = e.clientY - (unit * box.h) / 2;
        drag.ghost.style.left = left + 'px';
        drag.ghost.style.top = top + 'px';
        drag.box = {
          ...box,
          x: Math.round((left - r.left - crate.clientLeft) / unit),
          y: Math.round((top - r.top - crate.clientTop) / unit),
        };
        mark(fits(drag.box, placed) ? drag.box : null);
      };
      el.onpointerup =
        el.onpointercancel =
        el.onlostpointercapture =
          (e) => {
            if (!drag) return;
            const moving = drag;
            drag = null;
            if (!moving.ghost) return;
            moving.ghost.remove();
            mark(null);
            if (e.type === 'pointerup' && fits(moving.box, placed)) place(moving.box);
          };
      slot.append(el);
      tray.append(slot);
    });
    const rotate = action('Повернуть', () => {
      [selected.w, selected.h] = [selected.h, selected.w];
      play('click');
      drawBoard();
    });
    rotate.disabled = selected.w === selected.h;
    action('Подсказка', () => {
      const solution = solve(placed);
      if (!solution) {
        prompt.textContent = 'Остальные подарки уже не поместятся. Верните одну из коробок.';
        return;
      }
      selected = solution[0];
      drawBoard();
      mark(selected);
      prompt.textContent =
        'Выбранная коробка подойдёт сюда. Нажмите на левую верхнюю клетку подсветки.';
    });
    const clear = action('Освободить', () => {
      placed.length = 0;
      save();
      choose(0);
      drawBoard();
    });
    clear.disabled = !placed.length;
  }
  choose(available());
  drawBoard();
  if (selected)
    prompt.textContent = 'Выберите подарок и нажмите на верхнюю левую клетку его места.';
}

const starPositions = [
  [9, 51],
  [29, 20],
  [48, 67],
  [69, 24],
  [91, 59],
];
const tones = [523, 587, 659, 784, 880];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function stars() {
  go('stars');
  const round = game.round;
  if (round === 3) {
    flight();
    return;
  }
  layout(
    'Звёздный путь',
    'Запомните порядок огоньков и повторите его.',
    '<div id="sky"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points=""/></svg></div>',
  );
  const sky = $('#sky'),
    prompt = $('#prompt'),
    line = $('#sky polyline');
  if (!game.paths[round]) {
    const path = [];
    while (path.length < round + 3) {
      const n = Math.floor(Math.random() * 5);
      if (!path.includes(n)) path.push(n);
    }
    game.paths.push(path);
    save();
  }
  const path = game.paths[round];
  let answer = [],
    showing = false;
  const buttons = starPositions.map(([x, y], i) => {
    const star = document.createElement('button');
    star.style.left = x + '%';
    star.style.top = y + '%';
    star.setAttribute('aria-label', 'Звезда ' + (i + 1));
    star.innerHTML =
      '<svg viewBox="0 0 100 100"><path d="M50 3 64 34 98 38 73 62 80 96 50 79 20 96 27 62 2 38 36 34Z"/></svg>';
    star.onclick = () => {
      if (showing || answer.length === path.length) return;
      if (i !== path[answer.length]) {
        play('wrong');
        prompt.textContent = 'Огоньки перепутались. Начните с первой звезды.';
        resetLine();
        return;
      }
      play([tones[i]]);
      star.classList.add('shining');
      answer.push(i);
      line.setAttribute('points', answer.map((n) => starPositions[n].join(',')).join(' '));
      prompt.textContent = 'Зажгли ' + answer.length + ' из ' + path.length;
      if (answer.length === path.length) {
        game.round++;
        save();
        const last = game.round === 3;
        cleared(
          last ? 'Путь открыт!' : 'Созвездие готово!',
          last ? 'Запустить сани' : 'Следующее созвездие',
          last ? flight : stars,
        );
      }
    };
    sky.append(star);
    return star;
  });
  function resetLine() {
    answer = [];
    buttons.forEach((b) => b.classList.remove('shining'));
    line.setAttribute('points', '');
  }
  const repeat = action('Повторить мелодию', demonstrate);
  async function demonstrate() {
    const token = sceneId;
    showing = repeat.disabled = true;
    resetLine();
    prompt.textContent = 'Созвездие ' + (round + 1) + ' из 3. Смотрите и слушайте…';
    await wait(550);
    for (const i of path) {
      while (token === sceneId && (modal.open || document.hidden)) await wait(200);
      if (token !== sceneId) return;
      buttons[i].classList.add('shining');
      play([tones[i]]);
      await wait(590);
      buttons[i].classList.remove('shining');
      await wait(180);
    }
    showing = repeat.disabled = false;
    prompt.textContent = 'Ваш ход! Повторите огоньки в том же порядке.';
  }
  demonstrate();
}
function burst(x, y) {
  if (reduced) return;
  const color = ['#ffcb60', '#ff8292', '#9aeaff', '#fff6c9'][Math.floor(Math.random() * 4)];
  for (let i = 0; i < 34; i++) {
    const dot = document.createElement('i');
    dot.className = 'fire';
    dot.style.cssText = 'left:' + x + '%;top:' + y + '%;color:' + color;
    mission.append(dot);
    const angle = i * 2.4,
      r = 4 + Math.random() * 14;
    const dx = Math.cos(angle) * r,
      dy = Math.sin(angle) * r;
    dot
      .animate(
        [
          { transform: 'scale(.4)' },
          { transform: 'translate(' + dx + 'vmin,' + dy + 'vmin)', offset: 0.65, opacity: 1 },
          { transform: 'translate(' + dx * 1.18 + 'vmin,' + (dy * 1.18 + 5) + 'vmin)', opacity: 0 },
        ],
        { duration: 1200 + Math.random() * 600, easing: 'ease-out' },
      )
      .finished.then(() => dot.remove());
  }
}
function flight() {
  go('flight');
  const token = sceneId;
  $('#restart').hidden = true;
  mission.innerHTML = '<button class="secondary" id="skip">К поздравлению →</button>';
  $('#skip').onclick = finish;
  play('finale');
  if (reduced) {
    finish();
    return;
  }
  const ride = hero.animate(
    [
      { transform: 'translate(-65vw,26vh) scale(.52) rotate(-9deg)' },
      { transform: 'translate(4vw,5vh) scale(.75) rotate(-13deg)', offset: 0.36 },
      { transform: 'translate(34vw,-12vh) scale(1.08) rotate(2deg)', offset: 0.65 },
      { transform: 'translate(110vw,-26vh) scale(.72) rotate(-8deg)' },
    ],
    { duration: 8000, easing: 'linear', fill: 'forwards' },
  );
  for (let i = 0; i < 10; i++)
    setTimeout(
      () => {
        if (sceneId === token) burst(10 + Math.random() * 78, 16 + Math.random() * 42);
      },
      500 + i * 730,
    );
  ride.finished
    .then(() => {
      if (sceneId === token) finish();
    })
    .catch(() => {});
}
function finish() {
  hero.getAnimations().forEach((anim) => anim.cancel());
  game.finished = true;
  go('end');
  hero.hidden = false;
  hero.alt = 'Дед Мороз';
  hero.src = 'images/erudit/wintergame/mail/ded-moroz.webp';
  panel.innerHTML = `<div id="postcard"><h2>С Новым годом!</h2><p>${greeting}</p>
    <button id="listen" disabled>Послушать</button><small id="voiceStatus" role="status"></small>
    <button id="diploma">Диплом для класса</button></div>
    <div class="finish-actions"><button class="secondary" id="again">Сыграть ещё</button>
    <a href="winter-tree.html" class="primary">К первой игре →</a></div>`;
  const listen = $('#listen'),
    status = $('#voiceStatus');
  function syncVoice() {
    duck = !voice.paused;
    setMusicVolume();
    listen.textContent = duck ? 'Остановить' : 'Послушать';
  }
  voice.onplay = voice.onpause = voice.onended = syncVoice;
  voice.onloadedmetadata = () => {
    listen.disabled = false;
    status.textContent = '';
  };
  voice.onerror = () => {
    listen.disabled = true;
    status.textContent = 'Запись пока недоступна';
    syncVoice();
  };
  voice.preload = 'auto';
  voice.src = 'sounds/ded-moroz-final.mp3';
  listen.onclick = () => {
    if (!voice.paused) {
      voice.pause();
      return;
    }
    voice.currentTime = 0;
    voice.play().catch(() => {
      status.textContent = 'Не удалось включить запись';
      syncVoice();
    });
  };
  $('#diploma').onclick = () => {
    voice.pause();
    show(
      'Диплом для класса',
      '<form><label>Кому вручить диплом?<br><input maxlength="32" placeholder="Например, 3 «Б» класс"></label><p>Можно оставить поле пустым. Для сохранения выберите PDF в окне печати.</p><button class="primary">Распечатать</button></form>',
    );
    $('form').onsubmit = (e) => {
      e.preventDefault();
      $('#className').textContent = $('form input').value.trim();
      modal.close();
      window.print();
    };
  };
  $('#again').onclick = () => {
    hero.alt = 'Волшебные сани';
    hero.src = 'images/erudit/wintergame/finale/flight.webp';
    intro();
  };
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) voice.pause();
});
function validProgress(s) {
  if (!['ice', 'pack', 'stars', 'flight'].includes(s.stage) || !inRange(s.round, 4)) return false;
  return (
    Array.isArray(s.rings) &&
    s.rings.length === 3 &&
    s.rings.every(Number.isSafeInteger) &&
    Array.isArray(s.paths) &&
    s.paths.length >= s.round &&
    s.paths.length <= 3 &&
    s.paths.every((path, i) => uniqueIds(path, 5) && path.length === i + 3) &&
    Array.isArray(s.placed) &&
    s.placed.every((box, i) => {
      if (!inRange(box?.id, sizes.length) || !Number.isInteger(box.x) || !Number.isInteger(box.y))
        return false;
      const [w, h] = sizes[box.id];
      const previous = s.placed.slice(0, i);
      return (
        ((box.w === w && box.h === h) || (box.w === h && box.h === w)) &&
        !previous.some((other) => other.id === box.id) &&
        fits(box, previous)
      );
    })
  );
}
if (saved && (saved.finished || !validProgress(saved))) saved = null;

intro();
