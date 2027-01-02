(function() {
  "use strict";

  const $ = id => document.getElementById(id);
  const scene = $("scene");
  const actions = $("actions");
  const key = "holidays-2027:gingerbread";
  const shapes = { tree: "Ёлочка", star: "Звезда", man: "Человечек" };
  const ingredients = {
    honey: "Мёд", butter: "Масло", milk: "Молоко",
    egg: "Яйцо", cinnamon: "Корица", flour: "Мука",
    sugar: "Сахар", ginger: "Имбирь", "ground-ginger": "Молотый имбирь"
  };
  const recipe = [
    ["flour", 2, "стакана"],
    ["butter", 100, "г", 50],
    ["honey", 3, "столовые ложки"],
    ["egg", 1, "шт."],
    ["ground-ginger", 1, "чайная ложка"],
    ["cinnamon", 1, "чайная ложка"]
  ];
  let cookies = [];
  let timer;

  function add(parent, tag, className = "") {
    const node = document.createElement(tag);
    node.className = className;
    parent.append(node);
    return node;
  }

  function image(parent, name, className) {
    const img = add(parent, "img", className);
    img.alt = "";
    img.onerror = function() {
      img.onerror = null;
      setTimeout(() => { img.src = img.src; }, 250);
    };
    img.src = name.startsWith("data:") ? name : "images/holidays/gingerbread/" + name + ".webp";
    return img;
  }

  function button(label, click, className, parent = actions) {
    const node = add(parent, "button", className);
    node.textContent = label;
    node.onclick = click;
    return node;
  }

  function stage(number, title, hint) {
    $("step").textContent = number + " из 5  ✦  " + title;
    $("hint").textContent = hint;
    scene.replaceChildren();
    actions.replaceChildren();
  }

  function collect(index = 0) {
    const [target, count, unit, step = 1] = recipe[index];
    const label = ingredients[target] + " — " + count + " " + unit;
    stage(1, "Бабушкин рецепт", "Найди продукт на столе");
    const pantry = add(scene, "div", "pantry");
    add(actions, "strong").textContent = label;
    for (const [id, name] of Object.entries(ingredients)) {
      const used = recipe.slice(0, index).some(row => row[0] === id);
      const item = button("", function() {
        if (id !== target) {
          $("hint").textContent = "Это " + name.toLowerCase() + ". Посмотри на рецепт ещё раз";
          return;
        }
        stage(1, label, "Сколько добавим в миску?");
        const board = add(scene, "div", "board");
        image(board, "bowl");
        image(board, id, "portion");
        for (let amount = step; amount <= 3 * step; amount += step) {
          button(amount, function() {
            if (amount !== count) {
              $("hint").textContent = amount > count ? "Нужно поменьше" : "Нужно побольше";
            } else if (index + 1 < recipe.length) {
              collect(index + 1);
            } else {
              prepare(false);
            }
          });
        }
      }, "item", pantry);
      item.disabled = used;
      image(item, id);
      add(item, "span").textContent = used ? "✓ " + name : name;
    }
  }

  function prepare(rolling) {
    stage(2, rolling ? "Раскатка" : "Замес",
      rolling ? "Води скалкой вверх и вниз" : "Помешай ложкой по кругу");
    const board = add(scene, "div", "board");
    const base = image(board, rolling ? "rolled-dough" : "bowl-batter");
    const tool = image(board, rolling ? "rolling-pin" : "spoon", rolling ? "pin" : "tool");
    const progress = add(actions, "progress");
    progress.max = rolling ? 4 : Math.PI * 6;
    progress.value = 0;
    let previous;
    let pointer;

    function update(distance, position) {
      progress.value += distance;
      if (rolling) {
        base.style.scale = .52 + .48 * progress.position;
        tool.style.top = (37 + 72 * position) + "%";
      } else {
        tool.style.rotate = position + "rad";
      }
      if (progress.position >= .99999) {
        if (rolling) cut();
        else prepare(true);
      }
    }

    function move(event) {
      if (pointer !== event.pointerId) return;
      const rect = board.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      if (!rolling && Math.hypot(x, y) < rect.width * .09) {
        previous = undefined;
        return;
      }
      const position = rolling ? Math.max(-.5, Math.min(.5, y / rect.height)) : Math.atan2(y, x);
      const delta = position - (previous ?? position);
      previous = position;
      update(Math.abs(rolling ? delta : Math.atan2(Math.sin(delta), Math.cos(delta))), position);
    }

    board.onpointerdown = function(event) {
      pointer = event.pointerId;
      board.setPointerCapture(pointer);
      previous = undefined;
      move(event);
    };
    board.onpointermove = move;
    board.onlostpointercapture = () => { pointer = null; };
    update(0, 0);
    button(rolling ? "Прокатить" : "Помешать", function() {
      update(progress.max / 8, rolling ? (progress.position * 8 % 2 ? .35 : -.35) : progress.value);
    }, "primary");
  }

  function batch(base, prefix) {
    const board = add(scene, "div", "board");
    image(board, base);
    const group = add(board, "div", "batch");
    cookies.forEach(cookie => image(group, prefix ? prefix + cookie.shape : cookie.image));
    return board;
  }

  function cut() {
    stage(3, "Формочки", "Вырежи три пряника");
    const board = batch("rolled-dough", "raw-");
    for (const [shape, name] of Object.entries(shapes)) {
      const item = button("", function() {
        cookies.push({ shape });
        image(board.lastChild, "raw-" + shape, "imprint");
        item.disabled = true;
        if (cookies.length === 3) {
          actions.replaceChildren();
          button("На противень", bake, "primary");
        }
      }, "item shape");
      image(item, "cutter-" + shape);
      add(item, "span").textContent = name;
    }
  }

  function bake() {
    stage(4, "Выпечка", "Пора отправить пряники в печь");
    const tray = batch("tray", "raw-");
    button("В печь", function() {
      actions.replaceChildren();
      $("hint").textContent = "Пряники подрумяниваются…";
      tray.classList.add("hot");
      add(tray, "div", "oven");
      const heat = add(actions, "progress");
      heat.max = 3000;
      const start = performance.now();
      function tick(now) {
        if (!heat.isConnected) return;
        heat.value = now - start;
        if (heat.position < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      timer = setTimeout(function() {
        scene.replaceChildren();
        actions.replaceChildren();
        batch("tray", "baked-");
        $("hint").textContent = "Вот и готовы! Дадим им остыть";
        button("Украсить", () => decorate(0), "primary");
      }, 3000);
    }, "primary");
  }

  function decorate(index) {
    const cookie = cookies[index];
    stage(5, "Роспись · " + (index + 1) + " из 3", "Рисуй глазурью и добавляй посыпку");
    const canvas = add(scene, "canvas", "board");
    canvas.width = canvas.height = 512;
    canvas.setAttribute("aria-label", shapes[cookie.shape]);
    const ctx = canvas.getContext("2d");
    const base = new Image();
    const history = [];
    const colors = ["#fffaf0", "#ef3450", "#24ae65", "#39aaff", "#ffcb28"];
    const labels = ["Белая", "Красная", "Зелёная", "Голубая", "Жёлтая", "Посыпка"];
    let color = colors[0];
    let pointer = null;
    let previous;
    const palette = labels.map(function(label, i) {
      const choice = button("", function() {
        color = colors[i];
        palette.forEach(node => node.setAttribute("aria-pressed", node === choice));
      }, "color");
      choice.style.setProperty("--color", colors[i] || "conic-gradient(#ef3450, gold, #24ae65, #39aaff, #ef3450)");
      choice.title = label;
      choice.setAttribute("aria-label", label);
      choice.setAttribute("aria-pressed", i === 0);
      if (!colors[i]) choice.textContent = "✦";
      return choice;
    });

    const undo = button("Отменить", function() {
      ctx.putImageData(history.pop(), 0, 0);
      undo.disabled = !history.length;
      next.disabled = !history.length;
    });
    const next = button(index === 2 ? "Готово" : "Дальше", function() {
      cookie.image = canvas.toDataURL("image/webp", .9);
      if (index < 2) decorate(index + 1);
      else finish();
    }, "primary");
    undo.disabled = next.disabled = true;

    function point(event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) * 512 / rect.width,
        y: (event.clientY - rect.top) * 512 / rect.height
      };
    }

    function draw(event) {
      if (event.pointerId !== pointer) return;
      const p = point(event);
      if (!color && previous && Math.hypot(previous.x - p.x, previous.y - p.y) < 14) return;
      const start = previous || p;
      ctx.strokeStyle = color || colors[Math.floor(Math.random() * colors.length)];
      ctx.lineWidth = color ? 12 : 9;
      ctx.beginPath();
      ctx.moveTo(color ? start.x : p.x, color ? start.y : p.y);
      ctx.lineTo(p.x + (color ? .01 : Math.random() * 14 - 7), p.y + (color ? 0 : 7));
      ctx.stroke();
      previous = p;
    }

    base.onload = function() {
      const scale = 370 / Math.max(base.width, base.height);
      const w = base.width * scale;
      const h = base.height * scale;
      ctx.drawImage(base, (512 - w) / 2, (512 - h) / 2, w, h);
      ctx.globalCompositeOperation = "source-atop";
      ctx.lineCap = "round";
      canvas.onpointerdown = function(event) {
        const p = point(event);
        if (pointer !== null || !ctx.getImageData(p.x, p.y, 1, 1).data[3]) return;
        pointer = event.pointerId;
        canvas.setPointerCapture(pointer);
        history.push(ctx.getImageData(0, 0, 512, 512));
        if (history.length > 15) history.shift();
        previous = null;
        draw(event);
        undo.disabled = next.disabled = false;
      };
      canvas.onpointermove = draw;
      canvas.onlostpointercapture = () => { pointer = null; };
    };
    base.onerror = function() {
      base.onerror = null;
      base.src = base.src;
      base.onerror = () => { $("hint").textContent = "Не удалось загрузить пряник. Обнови страницу"; };
    };
    base.src = "images/holidays/gingerbread/baked-" + cookie.shape + ".webp";
  }

  function finish() {
    try {
      localStorage.setItem(key, JSON.stringify(cookies));
      localStorage.setItem("holidays-2027:day-5", "done");
    } catch {
      result("Не удалось сохранить пряники в этом браузере");
      return;
    }
    result();
  }

  function result(message) {
    const praise = "Ай да Добрыня! Какие узоры! Давай перевяжем коробку лентой.";
    stage(5, "Пряники готовы!", praise);
    $("step").textContent = "✦ Бабушка ✦";
    const board = add(scene, "div", "board gift");
    const group = add(board, "div", "batch gallery");

    function toggleGift(closed) {
      board.classList.toggle("wrapped", closed);
      group.hidden = closed;
      group.classList.remove("zoom");
      for (const item of group.children) item.setAttribute("aria-expanded", "false");
      $("step").textContent = closed ? "★  5 января · Задание выполнено  ★" : "✦ Бабушка ✦";
      $("hint").textContent = closed
        ? "Спасибо, Добрыня! Теперь угощения к Рождеству готовы!"
        : praise;
      wrap.textContent = closed ? "Открыть коробку" : "Завязать бант";
      if (closed && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        for (let i = 0; i < 24; i++) {
          const star = add(board, "span", "spark");
          star.setAttribute("aria-hidden", "true");
          star.textContent = i % 2 ? "✦" : "❄";
          const angle = i * Math.PI / 12;
          const radius = 52 + (i % 3) * 8;
          star.style.left = 50 + radius * Math.cos(angle) + "%";
          star.style.top = 50 + radius * Math.sin(angle) + "%";
          star.style.animationDelay = (i % 4) * .08 + "s";
          star.onanimationend = () => star.remove();
        }
      }
    }

    cookies.forEach(function(cookie) {
      const item = button("", function() {
        const zoom = item.getAttribute("aria-expanded") !== "true";
        item.setAttribute("aria-expanded", zoom);
        group.classList.toggle("zoom", zoom);
        $("hint").textContent = zoom ? "Нажми ещё раз, чтобы увидеть все пряники" :
          praise;
      }, "cookie", group);
      item.setAttribute("aria-label", shapes[cookie.shape]);
      item.setAttribute("aria-expanded", "false");
      image(item, cookie.image);
    });
    const lid = add(board, "div", "lid");
    add(lid, "span", "bow");
    add(lid, "strong").textContent = "Мастер пряников";
    if (message) add(actions, "strong").textContent = message;
    const wrap = button("Завязать бант", () => toggleGift(!group.hidden), "primary");
    const link = add(actions, "a");
    link.href = "holidays.html";
    link.textContent = "В деревню";
  }

  const dialog = document.querySelector("dialog");
  $("restart").onclick = () => dialog.showModal();
  dialog.onclose = function() {
    if (dialog.returnValue !== "restart") return;
    dialog.returnValue = "";
    clearTimeout(timer);
    cookies = [];
    collect();
  };
  $("full").hidden = !document.fullscreenEnabled;
  $("full").onclick = function() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  };

  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved) && saved.length === 3 &&
        saved.every(item => item.shape in shapes && item.image.startsWith("data:image/"))) {
      cookies = saved;
    }
  } catch {
    // Без доступа к хранилищу можно играть до закрытия страницы.
  }
  if (cookies.length) result();
  else collect();
})();
