'use strict';
const $ = (selector) => document.querySelector(selector);
const panel = $('#panel'),
  modal = $('dialog'),
  route = $('#route'),
  stack = $('#stack');
const root = 'images/erudit/wintergame/mail/';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const key = 'dobrynya.mail.v1';
let game,
  saved,
  busy = false,
  drag = null,
  enabled = true,
  context;
try {
  saved = JSON.parse(localStorage.getItem(key));
  enabled = localStorage.getItem(key + '.sound') !== 'off';
} catch {}
function save() {
  saved = game;
  try {
    localStorage.setItem(key, JSON.stringify(game));
  } catch {}
}
const notes = {
  click: [660],
  open: [523, 659],
  correct: [659, 880, 1318],
  wrong: [392, 330],
  finale: [523, 659, 784, 1046, 988, 880, 784, 659, 784, 1046],
};
function play(name) {
  if (!enabled || !window.AudioContext || document.hidden) return;
  context ??= new AudioContext();
  context.resume();
  if (name === 'paper') {
    const buffer = context.createBuffer(
      1,
      Math.floor(context.sampleRate * 0.4),
      context.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      gain = context.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = 1700;
    const t = context.currentTime;
    [0, 0.09, 0.02, 0.07, 0].forEach((v, i) => gain.gain.linearRampToValueAtTime(v, t + i * 0.095));
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
    return;
  }
  notes[name].forEach((freq, i) => {
    const start =
      context.currentTime + i * (name === 'lights' ? 0.25 : name === 'finale' ? 0.32 : 0.14);
    const osc = context.createOscillator(),
      gain = context.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.075, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + (name === 'click' ? 0.12 : 0.85));
    osc.connect(gain).connect(context.destination);
    osc.start(start);
    osc.stop(start + 1);
  });
}
const greeting = new Audio();
greeting.preload = 'metadata';
const soundtrack = createWinterMusic(key, modal, 'music/wintermusic2.mp3', greeting);
function updateSound() {
  if (document.hidden) greeting.pause();
  $('#sound').setAttribute('aria-pressed', enabled);
  if (!enabled || document.hidden) {
    context?.suspend();
  }
  soundtrack.syncMusic();
}

updateSound();
document.addEventListener('visibilitychange', updateSound);
$('#sound').onclick = () => {
  enabled = !enabled;
  try {
    localStorage.setItem(key + '.sound', enabled ? 'on' : 'off');
  } catch {}
  updateSound();
  play('click');
};
const { show, closeMenu } = createWinterMenu(modal, soundtrack.musicButton, play);

$('#help').onclick = () => {
  show(
    'Как играть',
    `<p>Откройте конверт и прочитайте письмо. По подсказкам Деда Мороза угадайте получателя.</p>
  <p>Нажмите на его ящик или перетащите туда письмо. Чтобы перечитать, нажмите на конверт.</p>
  <p>За каждое письмо зверёк подарит марку. Из девяти марок сложите тайное слово.</p>
  <p>За доставку с первой попытки даётся одно очко. Если ошиблись, попробуйте ещё раз. Ход переходит после доставки.</p>
  <p>У каждой команды по четыре письма. Девятое доставьте вместе, оно не меняет счёт команд.</p>
  <label>Громкость музыки <span id="level">${soundtrack.volume}%</span><br><input id="volume" type="range" min="0" max="100" value="${soundtrack.volume}"></label>
  <button class="primary">Понятно</button>`,
  );
  soundtrack.bindVolume();
  $('dialog .primary').onclick = () => modal.close();
};
const secretWord = 'ПОЧТАЛЬОН';
const replies = [
  'Ура! Покажу письмо зайчатам!',
  'Вот тебе марка из моего дупла!',
  'А я уж думала, метель унесла письмо!',
  'Только бы не наколоть марку на иголки!',
  'Прочту перед сном. Спасибо!',
  'Ух ты! Почта даже ночью работает!',
  'Отвезу ответ на Север!',
  'Пи-пи! Да это же мне!',
  'Ау-у-у! Вся стая рада!',
];
const boxes = residents.map(([id, name], i) => {
  const btn = document.createElement('button');
  btn.className = 'recipient';
  btn.innerHTML = `<img src="${root}${id}.webp" alt=""><span>${name}</span>`;
  btn.onclick = () => deliver(i);
  $('#boxes').append(btn);
  return btn;
});
function screen(mode) {
  $('#cover').hidden = mode !== 'intro';
  $('#cover').classList.toggle('intro', mode === 'intro');
  $('#restart').hidden = mode !== 'play';
  $('#sleigh').hidden = mode !== 'finish';
  $('#secret').hidden = mode !== 'secret';
  panel.hidden = mode === 'play' || mode === 'secret';
  route.hidden = mode !== 'play';
}
function intro() {
  screen('intro');
  const resume = saved && !saved.finished;
  panel.innerHTML =
    '<h1>Почта<span>Деда Мороза</span></h1>' +
    (resume
      ? '<button class="primary" id="resume">Продолжить</button><button class="secondary" id="new">Новая игра</button>'
      : '<button class="primary" id="solo">Весь класс</button><button class="secondary" id="teams">Две команды</button>');
  if (resume) {
    $('#resume').onclick = () => start(saved);
    $('#new').onclick = reset;
    return;
  }
  $('#solo').onclick = () => fresh([]);
  $('#teams').onclick = () => {
    show(
      'Названия команд',
      '<form><label>Первая команда<br><input maxlength="16" value="Снежинки"></label><label>Вторая команда<br><input maxlength="16" value="Мандаринки"></label><button class="primary">Начать игру</button></form>',
    );
    $('form').onsubmit = (e) => {
      e.preventDefault();
      const teams = Array.from(
        document.querySelectorAll('form input'),
        (el) => el.value.trim() || el.defaultValue,
      );
      modal.close();
      fresh(teams);
    };
  };
}
function reset() {
  if (busy) return;
  show(
    'Начать заново?',
    '<p>Доставленные письма и очки будут сброшены.</p><button class="primary">Начать заново</button>',
  );
  $('dialog .primary').onclick = () => {
    modal.close();
    game = null;
    save();
    intro();
  };
}
$('#restart').onclick = reset;
function fresh(teams) {
  const letters = residents.map((row, i) => ({
    i,
    text: 2 + Math.floor(Math.random() * (row.length - 2)),
  }));
  for (let j = letters.length - 1; j > 0; j--) {
    const k = Math.floor(Math.random() * (j + 1));
    [letters[j], letters[k]] = [letters[k], letters[j]];
  }
  start({ letters, teams, index: 0, points: [0, 0], read: false, missed: false, total: 0 });
}
function start(state) {
  game = state;
  save();
  play('open');
  if (game.index === 9) {
    puzzle();
    return;
  }
  screen('play');
  render();
}
function render() {
  const { index: n, letters, teams, points, read, missed } = game;
  $('#count').textContent = 'Письмо ' + (n + 1) + ' из 9   ·   Марок ' + n;
  $('#turn').textContent = teams.length
    ? n === 8
      ? 'Доставим вместе!'
      : 'Ход команды «' + teams[n % 2] + '»'
    : read
      ? 'Кому письмо?'
      : 'Откройте письмо';
  $('#points').textContent = teams.length
    ? teams[0] + ' ' + points[0] + ' : ' + points[1] + ' ' + teams[1]
    : 'С первой попытки — ' + game.total;
  $('#hint').textContent = !read
    ? 'Нажмите на конверт'
    : missed
      ? 'Не тот адрес. Перечитайте письмо или выберите другой ящик.'
      : 'Выберите ящик или перетащите письмо';
  if (n === 0 && !read) $('#hint').textContent = 'Откройте конверт. Соберите 9 марок с буквами!';
  if (n && !read) {
    const id = letters[n - 1].i;
    $('#hint').innerHTML =
      '<img alt="" src="' + root + residents[id][0] + '.webp"><span>«' + replies[id] + '»</span>';
  }
  stack.className = n === 8 ? 'last' : n === 7 ? 'two' : '';
  stack.setAttribute('aria-label', read ? 'Перечитать письмо' : 'Открыть письмо');
  boxes.forEach((btn, i) => {
    const done = letters.slice(0, n).some((l) => l.i === i);
    btn.querySelector('.stamp')?.remove();
    if (done) {
      const badge = document.createElement('b');
      badge.className = 'stamp';
      badge.textContent = secretWord[i];
      btn.append(badge);
    }
    btn.disabled = done || !read;
    btn.classList.toggle('done', done);
    btn.setAttribute(
      'aria-label',
      residents[i][1] + (done ? ', доставлено, марка ' + secretWord[i] : ''),
    );
  });
}
function animate(el, frames, duration, options = {}) {
  if (reduced) return Promise.resolve();
  return el
    .animate(frames, { duration, easing: 'ease-in-out', ...options })
    .finished.catch(() => {});
}
function flying(rect) {
  const img = new Image();
  img.src = root + 'envelope-closed.webp';
  img.className = 'flying';
  Object.assign(img.style, {
    left: rect.left + 'px',
    top: rect.top + 'px',
    width: rect.width + 'px',
  });
  document.body.append(img);
  return img;
}
const opened = new Image();
opened.src = root + 'envelope-open.webp';
function lock(value) {
  busy = value;
  $('header').inert = value;
  route.inert = value;
}
async function readLetter() {
  if (busy || drag || modal.open) return;
  lock(true);
  const rect = $('#stack img').getBoundingClientRect();
  const img = flying(rect);
  stack.classList.add('sending');
  play('paper');
  const scale = Math.min(innerWidth * 0.88, innerHeight * 0.76) / rect.width;
  const pose = `translate(${innerWidth / 2 - rect.left - rect.width / 2}px,${innerHeight * 0.54 - rect.top - rect.height / 2}px) scale(${scale})`;
  await animate(img, [{ transform: 'none' }, { transform: pose }], 380, { fill: 'forwards' });
  img.src = opened.src;
  await animate(img, [{ opacity: 0.72 }, { opacity: 1 }], 260);
  img.remove();
  stack.classList.remove('sending');
  game.read = true;
  save();
  render();
  const { i, text } = game.letters[game.index];
  modal.className = 'paper';
  show(
    'Дорогой друг!',
    `<p>${residents[i][text]}</p><p class="signature">Твой Дед Мороз</p><button class="primary">К ящикам</button>`,
  );
  modal.addEventListener(
    'close',
    () => {
      modal.className = '';
      play('paper');
      animate(stack, [{ transform: 'translateY(-25%) scale(1.25)' }, { transform: 'none' }], 330);
    },
    { once: true },
  );
  $('dialog .primary').onclick = () => modal.close();
  animate(
    modal,
    [
      { transform: 'translateY(28%) scale(.54)', opacity: 0.3 },
      { transform: 'none', opacity: 1 },
    ],
    360,
  );
  lock(false);
}
stack.onclick = readLetter;

function sparkle(rect) {
  if (reduced) return;
  for (let j = 0; j < 16; j++) {
    const spark = document.createElement('i'),
      angle = (Math.PI * j) / 8;
    spark.className = 'spark';
    spark.style.left = rect.left + rect.width / 2 + 'px';
    spark.style.top = rect.top + rect.height * 0.46 + 'px';
    document.body.append(spark);
    const radius = rect.width * (0.45 + Math.random() * 0.35);
    animate(
      spark,
      [
        { opacity: 1 },
        {
          transform: `translate(${Math.cos(angle) * radius}px,${Math.sin(angle) * radius}px) scale(.2)`,
          opacity: 0,
        },
      ],
      600,
    ).then(() => spark.remove());
  }
}
async function deliver(i, img) {
  if (busy || !game.read || boxes[i].disabled) {
    img?.remove();
    return;
  }
  lock(true);
  const box = boxes[i],
    rect = box.getBoundingClientRect();
  const home = $('#stack img').getBoundingClientRect();
  img ??= flying(home);
  stack.classList.add('sending');
  const from = img.getBoundingClientRect();
  const x = rect.left + rect.width / 2 - from.left - from.width / 2;
  // Bottom edge of the envelope meets the slot at 45% of box height.
  const scale = (rect.width * 0.58) / from.width;
  const y = rect.top + rect.height * 0.45 - from.top - from.height / 2 - rect.width * 0.16;
  const arrival = `translate(${x}px,${y}px) scale(${scale})`;
  play('paper');
  await animate(img, [{ transform: 'none' }, { transform: arrival }], 360, { fill: 'forwards' });
  if (i !== game.letters[game.index].i) {
    game.missed = true;
    save();
    play('wrong');
    await animate(
      box,
      [0, -6, 5, -3, 0].map((angle) => ({ transform: 'rotate(' + angle + 'deg)' })),
      320,
    );
    await animate(
      img,
      [
        { transform: arrival },
        {
          transform: `translate(${home.left - from.left}px,${home.top - from.top}px) scale(${home.width / from.width})`,
        },
      ],
      340,
    );
  } else {
    const n = game.index;
    if (!game.missed) {
      game.total++;
      if (n < 8) game.points[n % 2]++;
    }
    game.index++;
    game.read = false;
    game.missed = false;
    save();
    await animate(
      img,
      [
        { transform: arrival, clipPath: 'inset(0 0 22%)' },
        {
          transform: `translate(${x}px,${y + rect.width * 0.32}px) scale(${scale})`,
          clipPath: 'inset(0 0 78%)',
        },
      ],
      350,
      { fill: 'forwards' },
    );
    play('correct');
    sparkle(rect);
    await animate(
      box,
      [{ transform: 'none' }, { transform: 'translateY(-7%)' }, { transform: 'none' }],
      300,
    );
  }
  img.remove();
  if (game.index === 9) puzzle();
  else {
    render();
    stack.focus({ preventScroll: true });
  }
  lock(false);
}

// Capture the pointer so a drag remains stable outside the envelope.
stack.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || busy || !game.read) return;
  stack.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
};
stack.onpointermove = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.img) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    drag.img = flying($('#stack img').getBoundingClientRect());
    drag.img.style.width = boxes[0].offsetWidth * 0.91 + 'px';
    stack.classList.add('sending');
  }
  const w = drag.img.offsetWidth;
  drag.img.style.left = e.clientX - w / 2 + 'px';
  drag.img.style.top = e.clientY - w / 2 + 'px';
  const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.recipient');
  boxes.forEach((btn) => btn.classList.toggle('target', btn === target && !btn.disabled));
};
function release(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const { img } = drag;
  drag = null;
  if (!img) return;
  stack.classList.remove('sending');
  boxes.forEach((btn) => btn.classList.remove('target'));
  const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.recipient');
  if (e.type === 'pointerup' && target && !target.disabled) deliver(boxes.indexOf(target), img);
  else img.remove();
  // A released drag must not also open the letter.
  stack.onclick = null;
  setTimeout(() => (stack.onclick = readLetter), 0);
}
stack.onpointerup = stack.onpointercancel = stack.onlostpointercapture = release;

// The stamps keep their animal portraits, even when two letters are the same.
function puzzle() {
  screen('secret');
  const lastId = game.letters[8].i;
  $('#secret p').textContent =
    residents[lastId][1] + ' дарит последнюю марку. Кто разносит почту? Соберите слово.';
  const word = $('#word'),
    stamps = $('#stamps'),
    clue = $('#clue'),
    last = $('#last');
  word.replaceChildren();
  stamps.replaceChildren();
  const used = (game.used ??= []);
  const order = game.letters.map((l) => l.i);
  if (order.map((i) => secretWord[i]).join('') === secretWord) order.reverse();
  for (const letter of secretWord) {
    const slot = document.createElement('span');
    word.append(slot);
  }
  for (const i of order) {
    const stamp = document.createElement('button');
    stamp.className = 'stamp';
    stamp.innerHTML = '<img alt="" src="' + root + residents[i][0] + '.webp">' + secretWord[i];
    stamp.onclick = () => {
      if (secretWord[i] !== secretWord[used.length]) {
        play('wrong');
        animate(
          stamp,
          [0, -7, 7, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })),
          250,
        );
        clue.onclick();
        return;
      }
      used.push(i);
      save();
      play('correct');
      refresh();
      const slot = word.children[used.length - 1];
      animate(slot, [{ transform: 'scale(1.65)' }, { transform: 'none' }], 260);
      if (used.length === 9) sparkle(word.getBoundingClientRect());
    };
    stamps.append(stamp);
  }
  function refresh() {
    used.forEach((id, j) => (word.children[j].textContent = secretWord[id]));
    Array.from(stamps.children).forEach((btn, j) => {
      btn.disabled = used.includes(order[j]);
      btn.classList.remove('suggest');
    });
    stamps.hidden = clue.hidden = used.length === 9;
    last.hidden = !clue.hidden;
    if (!last.hidden) last.focus();
  }
  clue.onclick = () => {
    Array.from(stamps.children)
      .find((btn, j) => !btn.disabled && secretWord[order[j]] === secretWord[used.length])
      ?.classList.add('suggest');
  };
  last.onclick = finish;
  refresh();
}
function finish() {
  game.finished = true;
  save();
  screen('finish');
  const { total, teams, points } = game;
  const message =
    'Дорогие почтальоны! Спасибо вам за помощь! Метель замела все адреса, а вы доставили каждое письмо. С Новым годом!';
  panel.innerHTML =
    '<div class="speech"><strong>Дед Мороз</strong><p>' +
    message +
    '</p><button id="listen" hidden>Послушать</button></div><p class="result"></p><div class="finish-actions"><button class="secondary" id="again">Сыграть ещё</button><a class="primary" href="winter-detective.html" aria-label="Следующая игра — Новогодний детектив">Следующая игра →</a></div>';
  $('.result').textContent = 'С первой попытки — ' + total + ' из 9';
  if (teams.length) {
    const scores = document.createElement('div');
    scores.textContent =
      teams[0] +
      ' ' +
      points[0] +
      ' : ' +
      points[1] +
      ' ' +
      teams[1] +
      (points[0] === points[1] ? ' · Ничья!' : '');
    $('.result').append(scores);
  }
  const listen = $('#listen');
  function updateListen() {
    listen.textContent = greeting.paused ? 'Послушать' : 'Остановить';
    soundtrack.setMusicVolume();
  }
  greeting.oncanplay = () => {
    listen.hidden = false;
  };
  greeting.onplay = greeting.onpause = greeting.onended = updateListen;
  greeting.onerror = () => {
    listen.hidden = true;
    soundtrack.setMusicVolume();
  };
  greeting.src = 'sounds/ded-moroz.mp3';
  greeting.onloadedmetadata = () => {
    listen.hidden = false;
  };
  listen.onclick = () => {
    if (!greeting.paused) {
      greeting.pause();
      return;
    }
    greeting.currentTime = 0;
    greeting.play().catch(updateListen);
  };
  $('#again').onclick = () => {
    greeting.pause();
    intro();
  };
  play('finale');
  animate(
    $('#sleigh'),
    [
      { transform: 'translate(-110vw,45%) scale(.45)' },
      { transform: 'translate(-42vw,35%) scale(.65) rotate(-5deg)' },
      { transform: 'none' },
    ],
    1900,
  );
  animate(
    $('.speech'),
    [
      { opacity: 0, transform: 'scale(.7)' },
      { opacity: 1, transform: 'none' },
    ],
    420,
    { delay: 1450, fill: 'backwards' },
  );
}

function validProgress(s) {
  const used = s.used ?? [];
  return (
    validTeams(s.teams) &&
    validPoints(s.points) &&
    inRange(s.index, 10) &&
    inRange(s.total, s.index + 1) &&
    typeof s.read === 'boolean' &&
    typeof s.missed === 'boolean' &&
    Array.isArray(s.letters) &&
    s.letters.length === 9 &&
    s.letters.every(
      (l) =>
        inRange(l?.i, residents.length) && l.text >= 2 && inRange(l.text, residents[l.i].length),
    ) &&
    new Set(s.letters.map((l) => l.i)).size === 9 &&
    uniqueIds(used, 9) &&
    used.every((id, i) => secretWord[id] === secretWord[i])
  );
}
if (saved && (saved.finished || !validProgress(saved))) saved = null;

intro();

const drawSnow = createSnowfall($('canvas'), reduced);
drawSnow(0);
