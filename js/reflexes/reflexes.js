/* Единый конфиг каталога. Для публикации игры установите enabled: true. */
const REFLEXES_CONFIG = {
  "site": {
    "brand": "Уроки с Добрыней",
    "title": "Мастерская рефлексии"
  },
  "games": [
    {
      "id": "tree-success",
      "title": "Дерево успеха",
      "type": "Результат урока",
      "description": "Выбери листочек и покажи, что получилось, а над чем ещё хочется поработать.",
      "image": "tree-empty.png",
      "theme": "forest",
      "href": "tree-success.html",
      "enabled": true
    },
    {
      "id": "achievement-chest",
      "title": "Сундук достижений",
      "type": "Личный прогресс",
      "description": "Положи в сундук то, чем сегодня гордишься.",
      "image": "achievement-chest/chest-open.png",
      "theme": "treasure",
      "href": "achievement-chest.html",
      "enabled": true
    },
    {
      "id": "mood-balloon",
      "title": "Воздушный шар настроения",
      "type": "Настроение",
      "description": "Отправь в небо шар с эмоцией, которую сейчас чувствуешь.",
      "image": "mood-balloon/balloon-happy.png",
      "theme": "sky",
      "href": "mood-balloon.html",
      "enabled": true
    },
    {
      "id": "achievement-mountain",
      "title": "Гора достижений",
      "type": "Самооценка",
      "description": "Отметь свой шаг к вершине и посмотри, как далеко продвинулся класс.",
      "image": "achievement-mountain/mountain-landscape.png",
      "theme": "mountain",
      "href": "achievement-mountain.html",
      "enabled": true
    },
    {
      "id": "energy-battery",
      "title": "Батарейка энергии",
      "type": "Самочувствие",
      "description": "Сколько сил осталось после урока? Узнай общий заряд класса.",
      "image": "",
      "theme": "energy",
      "href": "energy-battery.html",
      "enabled": true
    }
  ]
};

(() => {
  "use strict";
  const cfg = REFLEXES_CONFIG;
  const $ = (selector) => document.querySelector(selector);
  const el = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  };
  const setText = (selector, value) => { const node = $(selector); if (node) node.textContent = value; };
  setText("#hero-title", cfg.site.title);
  setText("#year", new Date().getFullYear());
  document.title = `${cfg.site.title} — ${cfg.site.brand}`;

  const list = $("#games-list");
  for (const game of cfg.games) {
    const card = el(game.enabled ? "a" : "article", "workshop-item");
    if (game.enabled) card.href = game.href;
    card.dataset.theme = game.theme;
    const art = el("div", "workshop-art");
    art.setAttribute("aria-hidden", "true");
    if (game.image) {
      const img = document.createElement("img");
      img.src = "images/reflexes/" + game.image;
      img.alt = "";
      art.append(img);
    } else {
      art.append(el("span", "charge-icon"));
    }
    const content = el("div", "workshop-copy");
    content.append(el("span", "workshop-topic", game.type),
      el("h2", "", game.title), el("p", "", game.description),
      el("span", "workshop-action", game.enabled ? "Начать →" : "Скоро появится"));
    card.append(art, content);
    list.append(card);
  }
  if (!cfg.games.length) list.append(el("p", "reflexes-empty", "Игры скоро появятся."));
})();
