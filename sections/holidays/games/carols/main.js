(function() {
  "use strict";

  const $ = id => document.getElementById(id);
  const dialog = document.querySelector("dialog");
  const houses = document.querySelectorAll("[data-house]");
  const prefix = "holidays-2027:";
  const path = "images/holidays/carols/";
  const hosts = {
    grandma: {
      name: "Бабушка",
      title: "Бабушкин дом",
      gift: "cookies",
      treat: "Пряники",
      thanks: "Спасибо за добрые слова! Вот вам к чаю медовые пряники.",
      play: missingWords
    },
    grandpa: {
      name: "Дедушка",
      title: "Дедушкин дом",
      gift: "nuts",
      treat: "Орехи",
      thanks: "Ай да колядовщики! Угощайтесь орехами, я их ещё осенью припас.",
      play: arrangeLines
    },
    master: {
      name: "Мастер",
      title: "Дом мастера",
      gift: "sweets",
      treat: "Конфеты",
      thanks: "С Рождеством, дорогие гости! Берите конфеты, на всех хватит!",
      play: findCarol
    }
  };

  function read(key) {
    try {
      return localStorage.getItem(prefix + key);
    } catch {
      return null;
    }
  }

  function readList(key) {
    try {
      const result = JSON.parse(read(key));
      return Array.isArray(result) ? result : [];
    } catch {
      return [];
    }
  }

  const visits = new Set(readList("carols").filter(id => Object.hasOwn(hosts, id)));
  const cookies = readList("gingerbread").filter(cookie =>
    /^data:image\/(webp|png);base64,/.test(cookie?.image)
  );
  let saved = true;

  function save() {
    try {
      localStorage.setItem(prefix + "carols", JSON.stringify([...visits]));
      if (visits.size === houses.length) localStorage.setItem(prefix + "day-7", "done");
      saved = true;
    } catch {
      saved = false;
    }
  }

  function add(parent, tag, text = "", className = "") {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    parent.append(node);
    return node;
  }

  function button(parent, text, click, className) {
    const node = add(parent, "button", text, className);
    node.onclick = click;
    return node;
  }

  function image(parent, name, alt = "") {
    const img = add(parent, "img");
    img.alt = alt;
    img.src = path + name + ".webp";
    return img;
  }

  function shuffle(items) {
    const shuffled = items.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function refresh() {
    const full = visits.size === houses.length;
    $("score").textContent = visits.size + " из " + houses.length;
    $("treats").replaceChildren();
    houses.forEach(house => {
      const id = house.dataset.house;
      const done = visits.has(id);
      house.classList.toggle("done", done);
      house.setAttribute("aria-label", hosts[id].title + (done ? " · Угощение получено" : ""));
      const slot = add($("treats"), "span", done ? "" : "?");
      if (done) image(slot, hosts[id].gift);
    });
    $("guide").textContent = full ? "Все дома пройдены! Открой мешочек" :
      visits.size ? "К кому пойдём дальше?" : "Выбери дом и постучи в дверь";
    if (!saved) $("guide").textContent = "Не удалось сохранить прогресс в браузере";
  }

  function panel(label, heading, id) {
    dialog.className = id ? "" : "simple";
    $("picture").replaceChildren();
    if (id) image($("picture"), id);
    $("label").textContent = label;
    $("heading").textContent = heading;
    $("feedback").textContent = "";
    $("game").replaceChildren();
    $("actions").replaceChildren();
    if (!dialog.open) dialog.showModal();
    $("heading").focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }

  function visit(id) {
    if (visits.has(id)) {
      reward(id);
      return;
    }
    const host = hosts[id];
    panel(host.title, "Постучи три раза", id + "-door");
    dialog.classList.add("knocking");
    let knocks = 0;
    $("feedback").textContent = "Нажимай на дверь или на кнопку";
    const door = button($("picture"), "", knock, "door");
    door.setAttribute("aria-label", "Постучать в дверь");
    const tap = button($("actions"), "Тук-тук!", knock, "gold");
    door.dataset.knock = tap.dataset.knock = "";

    function knock() {
      knocks++;
      if (knocks === 3) {
        host.play();
        return;
      }
      $("feedback").textContent = knocks === 1 ? "Ещё два раза" : "Ещё разок!";
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        $("picture").firstChild.animate([
          { transform: "scale(1.04) translateX(-3px)" },
          { transform: "scale(1.04) translateX(3px)" },
          { transform: "scale(1)" }
        ], 190);
      }
    }
  }

  function retry(choice, text) {
    choice.classList.add("wrong");
    $("feedback").textContent = text;
  }

  function recite(id, lines) {
    panel(hosts[id].name, "Прочитай колядку вслух", id);
    add($("game"), "p", lines.join("\n"), "poem");
    if (id === "master") {
      add($("game"), "p", "Верно! В этой колядке мы поздравляем хозяев с Рождеством и желаем им мира.");
    }
    button($("actions"), "Получить угощение", () => reward(id), "primary");
  }

  function missingWords() {
    const words = ["окошко", "дорожку", "желаем"];
    const clues = [
      "Загляни в домик. Через что видно свет?",
      "Что ведёт от дома к дому по снегу?",
      "Прислушайся к рифме со словом «поздравляем»."
    ];
    const lines = [
      "Коляда стучит в окошко,",
      "Снег укутал всю дорожку.",
      "С Рождеством вас поздравляем,",
      "Мира всей семье желаем!"
    ];
    panel("Бабушка", "Вставь пропущенные слова", "grandma");
    const verse = add($("game"), "div", "", "poem");
    const blanks = [];
    for (const line of lines) {
      const row = add(verse, "div");
      const word = words.find(item => line.includes(item));
      if (!word) {
        row.textContent = line;
        continue;
      }
      const [before, after] = line.split(word);
      row.append(before);
      blanks.push(add(row, "span", "…", "gap"));
      row.append(after);
    }
    let index = 0;
    blanks[0].classList.add("current");
    const choices = add($("game"), "div", "", "choices");
    shuffle([...words, "снежинки", "считаем"]).forEach(word => {
      const choice = button(choices, word, () => {
        if (word !== words[index]) {
          retry(choice, clues[index]);
          return;
        }
        blanks[index].textContent = word;
        blanks[index].className = "filled";
        index++;
        if (index === words.length) {
          recite("grandma", lines);
          return;
        }
        choice.remove();
        blanks[index].classList.add("current");
        $("feedback").textContent = "";
        for (const item of choices.children) item.classList.remove("wrong");
        choices.firstChild.focus({ preventScroll: true });
      });
    });
  }

  function arrangeLines() {
    const lines = [
      "По тропинке мы шагали,",
      "К вашей двери прибежали.",
      "Постучали: «Тук-тук-тук!»",
      "Дверь открылась — свет вокруг!",
      "С Рождеством вас поздравляем,",
      "Вам здоровья мы желаем!"
    ];
    const clues = [
      "С чего начался наш путь? Вспомни тропинку.",
      "Куда привела нас тропинка?",
      "Как позвать хозяев, если дверь закрыта?",
      "Что случилось после стука?",
      "С каким праздником поздравим хозяев?",
      "Теперь пожелаем хозяевам здоровья."
    ];
    panel("Дедушка", "Собери колядку", "grandpa");
    const list = add($("game"), "div", "", "lines");
    let index = 0;
    $("feedback").textContent = "Нажми на первую строчку";
    const order = shuffle(lines);
    if (order[0] === lines[0]) order.reverse();
    for (const line of order) {
      const choice = button(list, line, () => {
        if (line !== lines[index]) {
          retry(choice, clues[index]);
          return;
        }
        list.insertBefore(choice, list.children[index]);
        choice.disabled = true;
        choice.dataset.number = ++index;
        choice.className = "placed";
        if (index === lines.length) {
          recite("grandpa", lines);
          return;
        }
        for (const item of list.children) item.classList.remove("wrong");
        list.children[index].focus({ preventScroll: true });
        $("feedback").textContent = "Выбери следующую строчку";
      });
    }
  }

  function findCarol() {
    const poems = [
      {
        lines: ["С Рождеством вас, с добрым днём!", "Мы к вам с песенкой идём.", "Пусть у вас в дому живут", "Мир, согласие, уют!"]
      },
      {
        lines: ["Под окном на Рождество", "Снег укрыл дорожки.", "Я нашёл в снегу следы", "Нашей рыжей кошки."],
        clue: "Здесь рассказывают о следах на снегу. А где поздравляют хозяев дома?"
      },
      {
        lines: ["С горки санки полетели,", "На ухабах заскрипели.", "Я лечу, и снег летит,", "А внизу дружок кричит!"],
        clue: "Это стихи о зимней забаве. Ищи добрые пожелания хозяевам."
      }
    ];
    panel("Мастер", "Где здесь колядка?", "master");
    const list = add($("game"), "div", "", "lines");
    shuffle(poems).forEach(({ lines, clue }, i) => {
      const choice = button(list, lines.join("\n"), () => {
        if (clue) retry(choice, clue);
        else recite("master", lines);
      });
      choice.dataset.number = i + 1;
    });
  }

  function showTreat(parent, host) {
    if (host !== hosts.grandma || cookies.length !== 3) {
      image(parent, host.gift).className = "illustration";
      return;
    }
    const tray = add(parent, "div", "", "cookies");
    for (const cookie of cookies) {
      const img = add(tray, "img");
      img.alt = "Твой расписной пряник";
      img.onerror = () => {
        if (!tray.isConnected) return;
        const fallback = image(parent, host.gift);
        fallback.className = "illustration";
        tray.replaceWith(fallback);
      };
      img.src = cookie.image;
    }
  }

  function reward(id) {
    const host = hosts[id];
    const personal = id === "grandma" && cookies.length === 3;
    const received = visits.has(id);
    panel(host.name, host.treat, id);
    showTreat($("game"), host);
    add($("game"), "p", personal ? "Узнаёшь свои узоры? Вот те самые пряники, что мы с тобой испекли!" : host.thanks);
    if (received) {
      button($("actions"), "К домикам", () => dialog.close(), "primary");
      button($("actions"), "Ещё раз", host.play);
    } else {
      button($("actions"), "В мешочек", () => {
        visits.add(id);
        save();
        refresh();
        if (visits.size === houses.length) bag();
        else dialog.close();
      }, "primary");
    }
  }

  function bag() {
    const full = visits.size === houses.length;
    panel(full ? "7 января · Задание выполнено" : "Угощения · " + $("score").textContent,
      full ? "С Рождеством!" : "Мой мешочек");
    if (visits.size) {
      const prizes = add($("game"), "div", "", "prizes");
      for (const id of visits) {
        const host = hosts[id];
        const figure = add(prizes, "figure");
        showTreat(figure, host);
        add(figure, "figcaption", host.treat);
      }
    } else {
      image($("game"), "bag").className = "illustration";
    }
    if (full) {
      dialog.classList.add("finale");
      add($("game"), "p", "Мы поздравили всех соседей! А теперь домой, пить чай и делиться угощениями.");
      const diploma = [3, 4, 5, 6, 7].every(day => read("day-" + day) === "done");
      const finale = diploma && !read("ending-seen");
      if (diploma) add($("game"), "p", finale
        ? "Все пять приключений позади. Заглянем в альбом перед отъездом?"
        : "Все пять приключений позади. Твой диплом готов!");
      const label = finale ? "Финал каникул" : diploma ? "Мой диплом" : "В деревню";
      const link = add($("actions"), "a", label, "primary");
      link.href = diploma ? "holidays.html#diploma" : "holidays.html";
    } else {
      add($("game"), "p", "Спой колядку у каждого дома и собери три угощения.");
    }
    if (!saved) $("feedback").textContent = "Не удалось сохранить прогресс в этом браузере.";
    button($("actions"), "К домикам", () => dialog.close(), full ? "" : "primary");
  }

  $("restart").onclick = () => {
    panel("Пойдём колядовать!", "Начать заново?");
    add($("game"), "p", "Мешочек опустеет. Пряники из мастерской и отметка в календаре останутся.");
    button($("actions"), "Продолжить", () => dialog.close(), "primary");
    button($("actions"), "Заново", () => {
      visits.clear();
      save();
      refresh();
      dialog.close();
    });
  };
  $("close").onclick = () => dialog.close();
  $("bag").onclick = bag;
  $("full").hidden = !document.fullscreenEnabled;
  $("full").onclick = () => document.fullscreenElement ?
    document.exitFullscreen() : document.documentElement.requestFullscreen();
  houses.forEach(house => {
    house.onclick = () => visit(house.dataset.house);
  });
  refresh();
})();
