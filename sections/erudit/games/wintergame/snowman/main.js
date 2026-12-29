'use strict';
// A balanced deck: draw six true and six invented stories without repeats.
const tales = [
  [
    true,
    'Я почти целиком состою из воды. Даже мой снежный живот!',
    'Снег состоит из кристалликов льда. Лёд — это замёрзшая вода.',
  ],
  [
    false,
    'Я сам видел, как белый медведь на Северном полюсе гонялся за дикими пингвинами!',
    'Белые медведи живут в Арктике. Диких пингвинов на Северном полюсе нет.',
  ],
  [
    true,
    'А у меня в лесу птица есть, которая даже зимой птенцов выводит!',
    'Клесты могут гнездиться зимой, когда в шишках много семян.',
  ],
  [
    false,
    'Вчера видел, как бурые медведи выстроились клином и полетели на юг!',
    'Бурые медведи не умеют летать. Зиму они обычно проводят в берлоге.',
  ],
  [
    true,
    'Я укрыл грядки снегом, чтобы растениям было теплее!',
    'Воздух между снежинками плохо проводит тепло. Под снегом почва остывает медленнее.',
  ],
  [
    false,
    'Я знаю календарь наизусть. Декабрь, февраль, январь — вот так и идёт зима!',
    'Сначала идёт декабрь, затем январь и только потом февраль.',
  ],
  [
    true,
    'Я видел дерево, которое к зиме сбросило все иголки!',
    'Лиственница каждую осень сбрасывает хвою. Весной у неё вырастают новые иголки.',
  ],
  [
    false,
    'Если растопить целое ведро рыхлого снега, получится полное ведро воды!',
    'В рыхлом снегу много воздуха. Когда снег растает, вода займёт лишь часть ведра.',
  ],
  [
    true,
    'Я ходил по сугробам и слышал, как снег скрипит под ногами!',
    'В мороз под ногами ломаются кристаллики льда. Вместе они создают слышимый скрип.',
  ],
  [
    false,
    'А ещё я точно знаю, что каждая снежинка — крохотная замёрзшая капля дождя!',
    'Снежные кристаллы растут в облаке из водяного пара. Замёрзшая капля дождя — ледяная крупинка.',
  ],
  [
    true,
    'Я однажды целый день ждал восхода, а солнце так и не появилось. Дело было за Полярным кругом!',
    'Во время полярной ночи солнце не поднимается над горизонтом даже днём.',
  ],
  [
    false,
    'Мне сказали, что зимой все зайцы на свете обязательно становятся белыми. Я проверил — точно все!',
    'Заяц-беляк меняет окраску. А вот заяц-русак даже зимой обычно сохраняет тёмные участки шерсти.',
  ],
  [
    true,
    'Я видел, как на морозе вода в бутылке замёрзла и распёрла её изнутри!',
    'При замерзании вода расширяется. Если в ёмкости нет места, лёд может её повредить.',
  ],
  [
    false,
    'Зимой я никогда не встречаю комаров. Значит, к зиме они все до одного погибают!',
    'Некоторые взрослые комары зимуют в укрытиях. У других видов зиму переживают яйца или личинки.',
  ],
  [
    true,
    'На озере я видел льдину размером с дом. Она плавала и не тонула!',
    'Лёд менее плотный, чем жидкая вода. Даже очень большая льдина может держаться на поверхности.',
  ],
  [
    false,
    'Чем длиннее у меня нос-морковка, тем сильнее мороз. По моему носу можно узнать температуру!',
    'Длину носа выбрали те, кто слепил снеговика. Температуру воздуха измеряют термометром.',
  ],
  [
    true,
    'Я видел, как лиса прислушалась, нырнула носом в сугроб и поймала мышь!',
    'Лисица слышит шорохи грызунов даже под снегом. Такую охоту называют мышкованием.',
  ],
  [
    false,
    'Я знаю секрет: снегири летом превращаются в малиновок!',
    'Это разные птицы. Летом снегири обычно держатся в лесу, поэтому их реже замечают.',
  ],
  [
    true,
    'А вы знали, что в Антарктиде Новый год наступает летом?',
    'В Южном полушарии времена года противоположны нашим. В январе там лето.',
  ],
  [
    false,
    'Я как-то сосчитал: у всех снежинок в форме звёздочки ровно пять лучей!',
    'У обычной снежинки-звёздочки шесть основных лучей. Это связано со строением кристаллов льда.',
  ],
  [
    true,
    'Я знаю, кто всю зиму носит на лапках пушистые снегоступы. Это заяц-беляк!',
    'Широкие лапы беляка покрыты густой шерстью. Благодаря этому он меньше проваливается в снег.',
  ],
  [
    false,
    'Зимой на деревьях не бывает почек. Весной они выскакивают прямо из коры за одну ночь!',
    'У многих деревьев почки закладываются ещё летом. Зимой их защищают плотные чешуйки.',
  ],
];
const reactions = [
  ['Вот это да! Вы меня раскусили!', 'Эх, выдумка не прошла!', 'Ну ладно, чуть-чуть сочинил!'],
  ['А я ведь прав!', 'Вот видите, я знаю!', 'Честное снежное слово!'],
];
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function pose(name) {
  hero.src = 'images/erudit/wintergame/snowman/' + name + '.webp';
  if (!reduced) hero.animate([{ rotate: '-3deg' }, { rotate: '2deg' }, { rotate: '0deg' }], 420);
}
for (const name of ['happy', 'confused'])
  new Image().src = 'images/erudit/wintergame/snowman/' + name + '.webp';
const round = $('#round');
function intro() {
  screen('intro');
  pose('talking');
  panel.innerHTML =
    '<h1>Снеговик<span>хвастается</span></h1>' +
    (saved && !saved.finished
      ? '<button class="primary" id="resume">Продолжить</button><button class="secondary" id="new">Новая игра</button>'
      : '<button class="primary" id="solo">Весь класс</button><button class="secondary" id="teams">Две команды</button>');
  bindMenu(start, fresh);
}
function fresh(teams) {
  const ids = tales.map((_, i) => i);
  const draw = (truth) => shuffle(ids.filter((i) => tales[i][0] === truth)).slice(0, 6);
  start({ teams, deck: shuffle([...draw(true), ...draw(false)]), answers: [], index: 0 });
}
function score(side) {
  return game.answers.filter(
    (answer, i) => (side === undefined || i % 2 === side) && answer === tales[game.deck[i]][0],
  ).length;
}
function start(state) {
  game = state;
  save();
  screen('play');
  render();
}
function render() {
  const { index, teams, deck, answers } = game;
  const [truth, story, reason] = tales[deck[index]];
  const answered = answers.length > index;
  const correct = answers[index] === truth;
  const response = truth
    ? reactions[1][index % 3]
    : correct
      ? reactions[0][index % 3]
      : 'Ага, попались! Я это придумал!';
  pose(!answered ? 'talking' : truth ? 'happy' : 'confused');
  round.innerHTML = `<div class="turn"></div><div class="trail" aria-label="История ${index + 1} из 12"></div>
    <div class="bubble" aria-live="polite"><small>История ${index + 1} из 12</small><h2>${answered ? response : story}</h2>
    ${answered ? `<b class="${correct ? 'right' : 'wrong'}">${correct ? 'Угадали!' : 'Не угадали.'} Это ${truth ? 'правда' : 'выдумка'}.</b><p>${reason}</p>` : ''}</div>
    ${
      answered
        ? `<button class="primary" id="continue">${index === 11 ? 'К итогам' : 'Следующая история'} →</button>`
        : '<button class="primary" id="believe">Верю!</button><button class="secondary" id="doubt">Не верю!</button>'
    }`;
  $('.turn').textContent = teams.length
    ? 'Ход команды «' + teams[index % 2] + '» · ' + score(0) + ' : ' + score(1)
    : 'Угадали ' + score() + ' из 12';
  deck.forEach((id, i) => {
    const dot = document.createElement('i');
    dot.className =
      i < answers.length
        ? answers[i] === tales[id][0]
          ? 'hit'
          : 'miss'
        : i === index
          ? 'current'
          : '';
    $('.trail').append(dot);
  });
  if (answered) {
    $('#continue').onclick = () => {
      if (index === 11) return finish();
      game.index++;
      save();
      render();
      play('open');
    };
  } else {
    $('#believe').onclick = () => answer(true);
    $('#doubt').onclick = () => answer(false);
  }
}
function answer(value) {
  if (game.answers.length !== game.index) return;
  game.answers.push(value);
  save();
  play(value === tales[game.deck[game.index]][0] ? 'correct' : 'wrong');
  render();
}
function finish() {
  game.finished = true;
  save();
  screen('finish');
  pose('happy');
  panel.innerHTML =
    '<small>Угадали ' +
    score() +
    ' из 12</small><h2>Все истории раскрыты!</h2><div class="score"></div><div class="finish-actions"><button class="secondary" id="again">Сыграть ещё</button><a class="primary" href="winter-finale.html">Следующая игра →</a></div>';
  $('.score').textContent = game.teams.length
    ? game.teams[0] +
      ' ' +
      score(0) +
      ' : ' +
      score(1) +
      ' ' +
      game.teams[1] +
      (score(0) === score(1) ? ' · Ничья!' : '')
    : '«Пора мне поменьше хвастаться и побольше читать!»';
  $('#again').onclick = intro;
  play('finale');
}
setup(
  '<p>Снеговик расскажет 12 историй. Поднимите руки, если верите ему, и скрестите их, если заметили выдумку. Затем выберите ответ на экране.</p><p>За верный ответ — одно очко. В командной игре у каждой команды по шесть ходов. Дальше переходите после обсуждения.</p>',
  intro,
);
function validProgress(s) {
  return (
    validTeams(s.teams) &&
    uniqueIds(s.deck, tales.length) &&
    s.deck.length === 12 &&
    inRange(s.index, 12) &&
    Array.isArray(s.answers) &&
    [s.index, s.index + 1].includes(s.answers.length) &&
    s.answers.every((a) => typeof a === 'boolean')
  );
}
if (saved && (saved.finished || !validProgress(saved))) saved = null;

intro();
