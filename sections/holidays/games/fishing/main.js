(function() {
  "use strict";

  const $ = id => document.getElementById(id);
  const canvas = $("lake");
  const ctx = canvas.getContext("2d");
  const hole = new Image();
  hole.src = "images/holidays/fishing/hole.webp";
  const dialog = document.querySelector("dialog");
  const key = "holidays-2027:fishing";
  const species = [
    ["roach", "Плотва", 90, 370, 2.8, .65, "У плотвы серебристые бока и красноватая радужка глаз."],
    ["perch", "Окунь", 130, 760, 2, .65, "Полоски окуня помогают ему прятаться среди водных растений."],
    ["ruffe", "Ёрш", 35, 115, 1.65, .48, "Испуганный ёрш растопыривает колючки спинного плавника."],
    ["bream", "Лещ", 430, 1800, 3.8, 1.55, "Лещ вытягивает рот трубочкой и ищет корм на дне."],
    ["pike", "Щука", 800, 3600, 2.7, 1.18, "Щука подкарауливает добычу в засаде и бросается на неё рывком."],
    ["zander", "Судак", 530, 2450, 2.3, .92, "Глаза судака помогают ему охотиться даже в сумерках."]
  ].map(([file, name, min, max, period, burst, fact]) => {
    const img = new Image();
    img.src = "images/holidays/fishing/" + file + ".webp";
    return { img, name, min, max, period, burst, fact };
  });
  const baits = [
    ["Мотыль", "Ёрш, плотва", [2, 0, 1]],
    ["Тесто", "Лещ, плотва", [3, 0]],
    ["Блесна", "Щука, судак", [4, 5, 1], true]
  ];
  const clamp = n => Math.max(0, Math.min(1, n));
  const weight = g => g >= 1000 ? (g / 1000).toLocaleString("ru") + " кг" : g + " г";
  let book = { count: 0, best: [], total: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Array.isArray(saved.best) && Number.isInteger(saved.count)) book = saved;
  } catch {
    // Можно играть и без хранилища.
  }

  let mode, age, clock = 0, turns = 0, held = false;
  let spoon, lifts;
  let reeling, target, grams, delay, tension, distance, danger, surge, misses = 0;
  let last = -1, bootSeen = false, savedOK = true;
  let x, y, radius, pointer, angle;

  function button(parent, text, action) {
    const node = document.createElement("button");
    node.textContent = text;
    node.onclick = action;
    $(parent).append(node);
    return node;
  }

  function sound(name) {
    if ($("sound").getAttribute("aria-pressed") !== "true") return;
    const effect = new Audio("sounds/farfish-" + name + ".mp3");
    effect.volume = .18;
    effect.play().catch(() => {});
  }

  function hint(text, hot = false) {
    if ($("hint").textContent !== text) $("hint").textContent = text;
    $("hint").classList.toggle("hot", hot);
  }

  function state(next, text) {
    mode = next;
    age = 0;
    held = false;
    pointer = null;
    $("controls").replaceChildren();
    $("meters").hidden = next !== "fight";
    hint(text);
  }

  function panel(label, title, text, choices) {
    held = false;
    pointer = null;
    $("label").textContent = label;
    $("title").textContent = title;
    $("content").textContent = text;
    $("buttons").replaceChildren();
    for (const [name, action] of choices) {
      button("buttons", name, () => {
        dialog.close();
        action?.();
      });
    }
    if (!dialog.open) dialog.showModal();
  }

  function recordWeight() {
    return Math.max(0, ...book.best.filter(Number.isFinite));
  }

  function stats() {
    $("album").textContent = "Альбом · " + book.count + (book.count < 5 ? "/5" : " ✓");
    $("record").textContent = "Рекорд · " + (recordWeight() ? weight(recordWeight()) : "—");
  }

  function album() {
    panel("Личный рекорд каждого вида", "Альбом рыболова",
      book.count ? "" : "Поймай первую рыбу, чтобы открыть её карточку.", [["К лунке"]]);
    species.forEach((fish, i) => {
      const row = button("content", book.best[i] ? fish.name + " · " + weight(book.best[i]) : "Не поймана", () => {
        panel("Рекорд · " + weight(book.best[i]), fish.name, fish.fact, [["К альбому", album], ["К лунке"]]);
        $("content").prepend(fish.img.cloneNode());
      });
      row.className = "entry";
      row.disabled = !book.best[i];
      if (!row.disabled) row.prepend(fish.img.cloneNode());
    });
  }

  function drill(amount) {
    turns += amount;
    if (turns >= 3) choose();
  }

  function start() {
    turns = 0;
    state("drill", "Обведи круг три раза или нажимай на кнопку");
    button("controls", "Крутить бур", () => drill(.5));
  }

  function choose() {
    state("choose", "Выбери приманку");
    baits.forEach(([name, detail, pool, jigging = false]) => {
      const node = button("controls", name, () => cast(pool, jigging));
      node.className = "bait";
      const caption = document.createElement("span");
      caption.textContent = detail;
      node.append(caption);
    });
  }

  function cast(pool, jigging) {
    spoon = jigging;
    const options = pool.filter(i => i !== last);
    const unseen = options.filter(i => !book.best[i]);
    const picks = unseen.length && Math.random() < .75 ? unseen : options;
    target = picks[Math.floor(Math.random() * picks.length)];
    if (!bootSeen && book.count >= 2 && Math.random() < .12) {
      target = -1;
      bootSeen = true;
    }
    if (spoon) {
      lifts = 1 + Math.floor(Math.random() * 3);
      readyToLift("Подбрось блесну и сделай паузу");
      return;
    }
    delay = 2.5 + Math.random() * 3;
    state("wait", "Жди, пока поплавок нырнёт…");
    button("controls", "Подсечь", hook);
  }

  function readyToLift(text) {
    state("ready", text);
    button("controls", "Подбросить", hook);
  }

  function hook() {
    if (mode === "ready") {
      delay = 1.15 + Math.random() * 1.25;
      state("wait", "Пауза… Следи за кончиком удочки");
      button("controls", "Подсечь", hook);
    } else if (mode === "wait" && spoon) {
      readyToLift("Рано! Подбрось ещё раз и дождись удара");
    } else if (mode === "wait") {
      fail("Рановато! Дождись, когда поплавок уйдёт под воду");
    } else if (mode === "bite") {
      if (target < 0) {
        state("boot", "Вот так улов!");
        panel("В зачёт не идёт", "👢 Дедушкин сапог!",
          "А я-то думал, куда он делся прошлой зимой! Попробуем ещё раз?", [["Забросить снова", choose]]);
        return;
      }
      const fish = species[target];
      grams = Math.round(fish.min + Math.random() ** 1.5 * (fish.max - fish.min));
      reeling = false;
      tension = .32;
      distance = 1;
      danger = 0;
      surge = false;
      state("fight", "Удерживай кнопку, чтобы тянуть");
      const reel = button("controls", "Тянуть", null);
      reel.onpointerdown = press;
      reel.onlostpointercapture = release;
      reel.oncontextmenu = event => event.preventDefault();
      reel.focus({ preventScroll: true });
    }
  }

  function press(event) {
    if (pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    event.currentTarget.setPointerCapture(pointer);
    held = true;
  }

  function release(event) {
    if (event.pointerId === pointer) {
      held = false;
      pointer = null;
    }
  }

  function fail(text) {
    misses++;
    state("miss", text);
    button("controls", "Попробовать ещё", choose);
  }

  function land() {
    misses = 0;
    last = target;
    const fish = species[target];
    const record = grams > recordWeight();
    book.best[target] = Math.max(book.best[target] || 0, grams);
    book.count++;
    book.total += grams;
    try {
      localStorage.setItem(key, JSON.stringify(book));
      if (book.count >= 5) localStorage.setItem("holidays-2027:day-6", "done");
      savedOK = true;
    } catch {
      savedOK = false;
    }
    stats();
    sound("catch");
    state("land", "Улов в альбоме!");
    panel((record ? "★ Новый рекорд" : "Улов №" + book.count) + " · " + weight(grams),
      fish.name, fish.fact + (savedOK ? "" : " Не удалось сохранить альбом."),
      [["Отпустить в озеро", () => state("swim", "Плыви, рыбка!")]]);
    $("content").prepend(fish.img.cloneNode());
  }

  function finale() {
    choose();
    sound("win");
    panel("★ 6 января · Задание выполнено", "Пять рыб пойманы!",
      "Вот это рыбалка, Добрыня! Общий вес — " + weight(book.total) +
      ". Все рыбки снова в озере, а в альбоме остались твои рекорды.",
      [["Ловить дальше"], ["В деревню", () => location.href = "holidays.html"]]);
  }

  function fight(dt) {
    const fish = species[target];
    // После подсечки даём освоиться с управлением до первого нажатия.
    if (!reeling) {
      if (held || age > 3) {
        reeling = true;
        age = 0;
      }
    }
    const strength = grams / fish.max;
    const phase = ((reeling ? age : 0) + fish.burst) % fish.period;
    surge = age > 1 && phase < fish.burst;
    const warning = age > .6 && phase > fish.period - .48;
    const help = Math.min(misses, 3) * .06;
    // Рывок натягивает леску даже при отпущенной катушке.
    if (!reeling) dt = 0;
    const fatigue = Math.min(.25, age / 80);
    const pull = surge ? (.5 + .18 * strength) * (1 - fatigue) : 0;
    tension = clamp(tension + dt * ((held ? .32 - help : -.64) + pull));
    const slack = tension < .16;
    const overload = tension > .86;
    const speed = (.37 - .12 * strength + help) * (surge ? .28 : 1);
    distance = clamp(distance + dt * (held && !overload ? -speed : slack ? .075 : surge ? .04 : 0));
    danger = Math.max(0, danger + dt * (tension >= .99 ? 1 : tension <= .01 ? .4 : -1.6));
    $("progress").style.width = (1 - distance) * 100 + "%";
    $("needle").style.left = tension * 98 + "%";
    $("distance").textContent = (distance * 3).toFixed(1).replace(".", ",") + " м";
    $("strain").textContent = Math.round(tension * 100) + "%";
    if (overload || (surge && tension > .48)) hint("Отпусти кнопку!", true);
    else if (slack) hint("Леска провисает! Тяни!", true);
    else if (warning) hint("Сейчас будет рывок!");
    else if (surge) hint("Рывок! Следи за леской");
    else hint(held ? "Держи бегунок в зелёной зоне" : "Удерживай «Тянуть»");
    if (distance <= 0) land();
    else if (danger > .85 + help) fail(overload ? "Леска порвалась. При рывке отпускай кнопку" :
      "Рыба сорвалась. Не давай леске провисать");
  }

  function update(dt) {
    age += dt;
    clock += dt;
    if (mode === "wait" && age >= delay) {
      if (spoon && --lifts > 0) {
        readyToLift("Пока тихо… Подбрось ещё раз");
        return;
      }
      mode = "bite";
      age = 0;
      sound("drop");
      hint(spoon ? "Удар! Подсекай!" : "Клюёт! Подсекай!", true);
    } else if (mode === "bite" && age > 1.45 + Math.min(misses, 4) * .25) {
      fail(spoon ? "Уплыла! Подсекай, когда кончик удочки дёрнется вниз" :
        "Уплыла! Подсекай сразу, как поплавок нырнёт");
    } else if (mode === "fight") fight(dt);
    else if (mode === "swim" && age > 1.35) {
      if (book.count === 5) finale();
      else choose();
    }
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    x = canvas.clientWidth / 2;
    y = canvas.clientHeight * .55;
    radius = Math.min(x * .62, canvas.clientHeight * .255);
    if (canvas.clientHeight < 500) y = canvas.clientHeight * .49;
    draw();
  }

  function oval(cx, cy, w, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function line(color, width, ...points) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function auger() {
    oval(0, 0, 60, 22, "#10458465");
    ctx.save();
    ctx.scale(.65, .24);
    ctx.beginPath();
    ctx.arc(0, 0, 92, -Math.PI / 2, turns * Math.PI * 2 / 3 - Math.PI / 2);
    ctx.strokeStyle = "#ffca37";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
    const spin = turns * Math.PI * 2;
    const dx = 42 * Math.cos(spin);
    line("#13365c", 9, 0, 7, 0, -89, dx, -89, dx, -115);
    line("#a7eaff", 3, -2, 6, -2, -88, dx, -88);
    line("#f45525", 13, dx, -113, dx, -95);
    for (let i = 0; i < 70; i++) {
      const t = i * .24 + spin;
      line(Math.sin(t) > 0 ? "#0e77aa" : "#084072", 7,
        21 * Math.cos(t), -65 + i, 21 * Math.cos(t + .24), -64 + i);
    }
    for (let i = 0; i < turns * 18; i++) {
      oval(Math.cos(i * 5) * (24 + i % 28), Math.sin(i * 5) * 15, 3, 2, "#fff");
    }
  }

  function water() {
    if (hole.naturalWidth) {
      ctx.drawImage(hole, -126, -84, 252, 168);
    } else {
      oval(0, 4, 97, 49, "#d5faff");
      oval(0, 7, 90, 40, "#062747");
    }
    // Ограничиваем рыбу и блики поверхностью воды под ледяной кромкой.
    ctx.beginPath();
    ctx.ellipse(-1, 7, 89, 39, 0, 0, Math.PI * 2);
    ctx.save();
    ctx.clip();
    if (mode === "fight" || mode === "swim") {
      const img = species[target].img;
      const scale = mode === "swim" ? 1 - age * .44 : 1 - distance * .66;
      ctx.save();
      ctx.translate(mode === "swim" ? 65 - age * 160 : 32 * Math.sin(age * 3), 9);
      ctx.scale(scale * .75, scale * 1.25);
      ctx.globalAlpha = scale;
      if (img.naturalWidth) ctx.drawImage(img, -82, -36, 164, 72);
      ctx.restore();
    }
    const active = mode === "bite" || (mode === "fight" && surge);
    const center = mode === "fight" ? 32 * Math.sin(age * 3) : spoon ? 36 : 0;
    for (let i = 0; i < 18; i++) {
      const phase = clock * (active ? 3 : 1.2) + i * 2.4;
      const glint = Math.max(0, Math.sin(phase));
      const px = 73 * Math.sin(i * 5) + 2 * Math.cos(phase);
      const py = 7 + 34 * Math.cos(i * 2) + Math.sin(phase);
      ctx.globalAlpha = glint * .45;
      oval(px, py, 1 + glint * 3, .45, px < -40 ? "#ffe5a1" : "#71e5ff");
    }
    if (["wait", "bite", "fight", "swim"].includes(mode)) {
      for (let i = 0; i < 6; i++) {
        const t = (age * (active ? 1.6 : .55) + Math.floor(i / 2) / 3) % 1;
        const r = 5 + t * (active ? 54 : 31);
        const start = i * 3.48 + t * .6;
        ctx.globalAlpha = (1 - t) * (active ? .85 : .45);
        ctx.beginPath();
        ctx.ellipse(center, 10, r, r * .34, 0, start, start + 1.7);
        ctx.strokeStyle = "#98ebff";
        ctx.lineWidth = .85;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function rod() {
    const fighting = mode === "fight";
    const strike = spoon && mode === "bite";
    const bend = fighting ? tension : strike ? .7 + .25 * Math.sin(age * 21) : 0;
    const lifting = spoon && mode === "wait";
    const lift = lifting ? Math.sin(Math.PI * Math.min(1, age / .48)) : 0;
    const fx = fighting ? 24 * Math.sin(age * 3) : 6 * Math.sin(clock * 2);
    const dip = Math.max(0, Math.sin(age * 5)) ** 8 * 6;
    const fy = 2 + Math.sin(clock * 4) * 2 + dip;
    const tip = -96 + 49 * bend - lift * 29;
    const direct = spoon || fighting || mode === "bite";
    line("#ffffffcc", 1.2, 27, tip, direct && !fighting ? 27 : fx, direct ? 4 : fy - 42);
    ctx.beginPath();
    ctx.moveTo(187, 66);
    ctx.quadraticCurveTo(85, -130 - bend * 12, 27, tip);
    ctx.strokeStyle = "#122e4b";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = "#f5792e";
    ctx.lineWidth = 2;
    ctx.stroke();
    line("#653214", 18, 139, -14, 199, 86);
    line("#dda254", 12, 139, -14, 199, 86);
    oval(139, 12, 19, 19, "#10274b");
    oval(139, 12, 15, 15, "#87d1ee");
    oval(139, 12, 11, 11, "#264964");
    const a = fighting ? 18 * (1 - distance) : 0;
    line("#fff", 3, 139, 12, 139 + 11 * Math.cos(a), 12 + 11 * Math.sin(a));
    if (spoon && !fighting) {
      // После взмаха блесна планирует в сторону и возвращается под удочку.
      const drift = lifting ? Math.sin(Math.PI * Math.min(1, age / 1.1)) : 0;
      const lureX = 27 - 32 * drift;
      const lureY = 10 - 8 * lift;
      line("#ceefffa6", 1, 27, 4, lureX, lureY - 6);
      ctx.save();
      ctx.translate(lureX, lureY);
      ctx.scale(.58, .58);
      ctx.rotate(drift * .85);
      oval(0, 0, 5, 12, "#d58519");
      oval(-1, -1, 3.5, 10, "#ffe791");
      oval(-2, -3, 1.4, 5, "#fff");
      line("#c1d9ee", 1.3, 0, 12, 0, 17, -4, 15);
      ctx.restore();
    }
    if (direct) return;
    line("#1c2234", 5, fx, fy, fx, fy - 43);
    line("#ff451f", 4, fx, fy - 34, fx, fy - 43);
    oval(fx, fy - 10, 9, 16, "#fff9db");
    oval(fx, fy - 16, 9, 11, "#ff3a12");
    oval(fx - 3, fy - 19, 2, 4, "#fff9");
    oval(fx, fy + 5, 14, 2, "#72e2ff99");
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius / 100, radius / 100);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (mode === "drill") auger();
    else {
      // Перспектива льда влияет на воду, но не на стоящую над ней удочку.
      ctx.save();
      ctx.scale(.6, .36);
      water();
      ctx.restore();
      ctx.scale(.75, .75);
      if (["ready", "wait", "bite", "fight"].includes(mode)) rod();
    }
    ctx.restore();
  }

  canvas.onpointerdown = event => {
    if (mode === "ready" || mode === "wait" || mode === "bite") return hook();
    if (mode === "drill" || mode === "fight") {
      angle = null;
      press(event);
    }
  };
  canvas.onpointermove = event => {
    if (mode !== "drill" || pointer !== event.pointerId) return;
    const dx = event.clientX - x;
    const dy = (event.clientY - y) * 1.5;
    if (Math.hypot(dx, dy) < radius * .2) {
      angle = null;
      return;
    }
    const current = Math.atan2(dy, dx);
    if (angle !== null) {
      const delta = current - angle;
      drill(Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) / (Math.PI * 2));
    }
    angle = current;
  };
  canvas.onlostpointercapture = release;
  window.addEventListener("keydown", event => {
    if (dialog.open || event.code !== "Space" || mode === "choose" ||
        event.target.closest?.("header, aside")) return;
    event.preventDefault();
    if (event.repeat) return;
    if (mode === "drill") drill(.5);
    else if (mode === "fight") held = true;
    else if (mode === "miss") choose();
    else hook();
  });
  window.addEventListener("keyup", event => {
    if (event.code === "Space") held = false;
  });
  window.addEventListener("blur", () => { held = false; });
  $("album").onclick = album;
  $("restart").onclick = () => panel("Новая рыбалка", "Начать заново?",
    "Счёт начнётся с нуля. Альбом, рекорды и отметка в календаре останутся.",
    [["Продолжить"], ["Заново", () => {
      book.count = book.total = misses = 0;
      last = -1;
      bootSeen = false;
      try {
        localStorage.setItem(key, JSON.stringify(book));
      } catch {
        savedOK = false;
      }
      stats();
      start();
    }]]);
  $("full").hidden = !document.fullscreenEnabled;
  $("full").onclick = () => document.fullscreenElement ?
    document.exitFullscreen() : document.documentElement.requestFullscreen();

  dialog.oncancel = event => {
    if (mode === "land" || mode === "boot") event.preventDefault();
  };
  window.addEventListener("resize", resize);
  stats();
  start();
  resize();
  panel("6 января · На озере с дедушкой", "Поймаем пять рыб?",
    "На лёд без взрослых не выходи! Сегодня мы с тобой вместе. Пробурим лунку, а после рыбалки отпустим весь улов.",
    [["Бурить лунку"]]);

  let previous = performance.now();
  function frame(now) {
    const dt = Math.max(0, Math.min(.05, (now - previous) / 1000));
    previous = now;
    if (!document.hidden && !dialog.open) {
      update(dt);
      draw();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
