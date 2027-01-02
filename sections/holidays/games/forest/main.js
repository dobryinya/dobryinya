(function() {
  "use strict";

  const $ = id => document.getElementById(id);
  const canvas = $("forest");
  const ctx = canvas.getContext("2d");
  const dialog = document.querySelector("dialog");
  const background = new Image();
  const atlas = new Image();
  const walk = new Image();
  const fly = new Image();
  const run = new Image();
  const key = "holidays-2027:forest-";
  const levels = [1, 1.25, 1.5, 2];
  // Положение в панораме — середина у основания лап. Координаты не зависят от экрана.
  const animals = [
    {
      title: "Лисица", sprite: [27, 53, 511, 419], x: 1260, y: 543, w: 253,
      fact: "Лиса слышит шорох мыши даже под снегом. Чтобы поймать добычу, она высоко подпрыгивает и ныряет в сугроб.",
      hint: "Ищи рыжий хвост возле поваленного дерева."
    },
    {
      title: "Снегирь", sprite: [60, 612, 389, 342], x: 412, y: 296, w: 146,
      fact: "Красная грудка бывает у самцов снегиря. В ягодах рябины снегири особенно любят семена.",
      hint: "Посмотри на ветку рябины слева."
    },
    {
      title: "Заяц-беляк", sprite: [603, 19, 363, 445], x: 625, y: 605, w: 135,
      fact: "Зимой беляк меняет бурую шубку на белую. А вот кончики ушей у него остаются чёрными.",
      hint: "Присмотрись к снегу под рябиной."
    },
    {
      title: "Белка", sprite: [1065, 39, 417, 412], x: 1712, y: 403, w: 159,
      fact: "Белка не спит всю зиму. Она отыскивает запасы, которые спрятала осенью, а в сильные морозы греется в гнезде.",
      hint: "Кто грызёт орех на бревне справа?"
    },
    {
      title: "Лось", sprite: [502, 505, 501, 488], x: 925, y: 487, w: 185,
      fact: "Длинные ноги помогают лосю шагать по глубокому снегу. Зимой он ест молодые веточки и кору деревьев.",
      hint: "Поищи рога на дальней опушке в центре."
    },
    {
      title: "Белая сова", sprite: [1101, 531, 352, 449], x: 1555, y: 675, w: 120,
      fact: "Белая сова живёт в тундре. Зимой она может отправиться на юг в поисках пищи. Вот как повезло нам её встретить!",
      hint: "На правой стороне поляны появился редкий гость."
    }
  ];
  const required = 5;
  let level = 0;
  let focusX = 1010;
  let focusY = 405;
  let scale, left, top, frameWidth;
  let pointer;
  let ready = false;
  let timer;
  let saved = true;
  const clamp = (x, min, max) => Math.max(min, Math.min(x, max));

  for (const [index, animal] of animals.entries()) {
    animal.h = animal.w * animal.sprite[3] / animal.sprite[2];
    animal.id = index;
    try {
      const data = localStorage.getItem(key + index);
      if (data && data.startsWith("data:image/jpeg;base64,")) {
        animal.photo = data;
      }
    } catch {
      saved = false;
    }
  }

  function count() {
    return animals.slice(0, required).filter(animal => animal.photo).length;
  }

  // Одна встреча за раз. Пропущенные виды снова участвуют в выборе.
  let guest = null;
  let previousGuest = null;
  let pause = 2.8;
  const random = (min, max) => min + Math.random() * (max - min);

  function invite() {
    const pool = animals.filter(a => a.id < required || count() === required);
    const missing = pool.filter(a => !a.photo);
    const choices = (missing.length ? missing : pool).filter(a => a !== previousGuest);
    const candidates = choices.length ? choices : missing;
    guest = candidates[Math.floor(Math.random() * candidates.length)];
    previousGuest = guest;
    guest.elapsed = 0;
    guest.wait = random(3, 5) + (canvas.clientWidth < canvas.clientHeight ? 2 : 0);
    guest.caught = false;
    guest.destination = guest.x + random(-1, 1) * [105, 25, 150, 48, 82, 130][guest.id];
    if (canvas.clientWidth < canvas.clientHeight) {
      tip(guest.destination < focusX ? "Слева зашуршал снег…" : "Справа послышался шорох…");
    }
  }

  function tip(message) {
    clearTimeout(timer);
    $("tip").hidden = false;
    $("tip").textContent = message;
    timer = setTimeout(() => $("tip").hidden = true, 4300);
  }

  // Продолжительность выхода каждого животного в секундах.
  const durations = [4.6, 2.4, 3.2, 2.6, 5.2, 3];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const steps = [
    [walk, 38, 133, 813, 630],
    [run, 28, 818, 592, 395],
    [walk, 927, 132, 832, 590],
    [run, 28, 818, 592, 395]
  ];
  const mooseSteps = [[run, 98, 12, 529, 439], [run, 722, 10, 435, 446]];
  const wings = [
    [[fly, 90, 15, 461, 472], [fly, 670, 201, 485, 371]],
    [[fly, 8, 593, 610, 608], [fly, 620, 801, 627, 400]]
  ];
  const foxPath = new Path2D("M0 0 H1690 L1730 375 Q1555 395 1430 571 L1430 778 H0 Z");
  let poses = [];
  let previous = 0;

  function pose(animal) {
    const {id, elapsed} = animal;
    const duration = durations[id];
    const leaving = elapsed > duration;
    const t = reduced.matches ? 1 : clamp(leaving ? 2 - elapsed / duration : elapsed / duration, 0, 1);
    const still = t === 1;
    const back = 1 - t;
    let {y, w, h} = animal;
    let x = animal.destination;
    let frame = [atlas, ...animal.sprite];
    let altitude = 0;
    let ground = y;
    let flip = leaving && !reduced.matches;
    let face = [-.29, .22, .28, .3, -.29, .1][id];
    let eye = [.7, .63, .64, .78, .72, .79][id];
    if (id === 0) {
      x += (1775 - x) * back;
      ground -= 136 * back;
      w *= 1 - .58 * back;
      const stride = t * 20;
      frame = still ? [run, 652, 800, 583, 414] : steps[Math.floor(stride) % 4];
      h = w * (still ? .76 : .75);
      altitude = 3 * Math.abs(Math.sin(stride * Math.PI));
    } else if (id === 4) {
      // Дальний край тропы. Размер растёт вместе с пройденным расстоянием.
      x += (1160 - x) * back;
      ground -= 108 * back;
      const stride = t * 16;
      const leg = Math.floor(stride) % 2;
      if (!still) {
        frame = mooseSteps[leg];
        face = leg ? -.32 : -.28;
        x -= leg * 10;
      }
      h *= 1 - .73 * back;
      w = h * frame[3] / frame[4];
      altitude = 2 * Math.abs(Math.sin(stride * Math.PI));
    } else if (id === 1 || id === 5) {
      if (!still) {
        const owl = id === 5;
        const down = Math.floor(t * (owl ? 14 : 22)) % 2;
        frame = wings[Number(owl)][down];
        x += (owl ? 370 : -535) * back;
        w = (owl ? 317 : 155) * (1 - .45 * back);
        h = w * frame[4] / frame[3];
        eye = owl ? (down ? .82 : .54) : (down ? .81 : .46);
        face = owl ? 0 : .29;
        const landing = animal.y - animal.h * (owl ? .79 : .78);
        y = landing - (owl ? 765 : 260) * back + h * eye + Math.sin(t * 19) * 5;
        flip = !owl && flip;
      }
    } else if (!still) {
      const hare = id === 2;
      const jump = t * (hare ? 4 : 3) % 1;
      x += ((hare ? -155 : 2180) - x) * back;
      ground += (hare ? -48 : -54) * back;
      if (jump > .08 && jump < .92) {
        altitude = (hare ? 90 : 68) * 4 * jump * (1 - jump);
        frame = hare ? [run, 36, 466, 570, 318] : [run, 633, 480, 600, 270];
        w *= hare ? 1.65 : 1.44;
        h = w * frame[4] / frame[3];
        face = .32;
        eye = .58;
      }
      if (!hare) {
        flip = !flip;
      }
    }
    const bird = id === 1 || id === 5;
    if (!bird) {
      y = ground - altitude;
    }
    return {
      animal, frame, x, y, w, h, flip, ground, still,
      faceX: x + w * face * (flip ? -1 : 1), faceY: y - h * eye,
      hidden: animal.caught || t === 0 || (id === 0 && x > 1600)
    };
  }

  function shade(c, x, y, radius, depth, opacity) {
    c.save();
    c.translate(x, y);
    c.scale(radius, depth);
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, "#1c315d");
    gradient.addColorStop(1, "#213f7200");
    c.globalAlpha = opacity;
    c.fillStyle = gradient;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  function paint(c) {
    c.drawImage(background, 0, 0);
    for (const p of poses) {
      const {animal, frame, x, y, w, h, flip, ground, still} = p;
      const id = animal.id;
      c.save();
      if (id === 0) {
        c.clip(foxPath);
      }
      if (id === 4) {
        for (let i = 1; i <= 5 && x + 23 * i < 1145; i++) {
          shade(c, x + 23 * i, ground - 11 * i + (i % 2) * 4, 7, 3, .32);
        }
      }
      if (id !== 1 && (id !== 5 || still)) {
        shade(c, x, ground - 5, w * .6, w * .09, .45);
      }
      if (id === 4 && still) {
        for (const [dx, dy] of [[-.31, -.016], [-.21, 0], [.24, -.038], [.43, -.029]]) {
          shade(c, x + w * dx, ground + h * dy, w * .12, 6, .72);
        }
      }
      c.translate(x, y);
      if (flip) {
        c.scale(-1, 1);
      }
      c.drawImage(...frame, -w / 2, -h, w, h);
      c.restore();
    }
  }

  function animate(now) {
    requestAnimationFrame(animate);
    if (now - previous < 32) {
      return;
    }
    const delta = Math.min(.08, (now - previous) / 1000);
    previous = now;
    if (dialog.open || document.hidden) {
      return;
    }
    if (!guest) {
      pause -= delta;
      if (pause <= 0) {
        invite();
        render();
      }
      return;
    }
    const duration = durations[guest.id];
    if (guest.caught && guest.elapsed < duration) {
      guest.elapsed = 2 * duration - guest.elapsed;
    }
    if (guest.elapsed < duration) {
      guest.elapsed = reduced.matches ? duration : Math.min(duration, guest.elapsed + delta);
    } else if (guest.wait > 0) {
      guest.wait -= delta;
      return;
    } else {
      guest.elapsed += delta * 1.65;
      if (reduced.matches || guest.elapsed >= duration * 2) {
        guest = null;
        pause = random(2, 4.5);
      }
    }
    render();
  }

  function render() {
    if (!ready) {
      return;
    }
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    const base = Math.max(width / background.width, height / background.height);
    scale = base * levels[level];
    frameWidth = Math.min(width * .94, height * .57, base * 465);
    const half = frameWidth / (2 * scale);
    focusX = clamp(focusX, half, background.width - half);
    focusY = clamp(focusY, half * .7, background.height - half * .7);
    // На краях лес останавливается, а рамка продолжает двигаться.
    const travel = Math.max(0, background.width * scale - width);
    // На широком экране оставляем место и для рябины слева, и для поляны.
    const anchor = width / height > 1.45 && !level ? .56 : .5;
    left = clamp(focusX * scale - width * anchor, 0, travel);
    top = clamp(focusY * scale - height / 2, 0, Math.max(0, background.height * scale - height));
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, -left * ratio, -top * ratio);
    poses = guest ? [pose(guest)] : [];
    paint(ctx);
    Object.assign($("frame").style, {
      width: frameWidth + "px",
      height: frameWidth * .7 + "px",
      left: focusX * scale - left + "px",
      top: focusY * scale - top + "px"
    });
    $("minus").disabled = level === 0;
    $("plus").disabled = level === levels.length - 1;
    $("level").textContent = levels[level].toLocaleString("ru") + "×";
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    render();
  }

  function zoom(step) {
    level = clamp(level + step, 0, levels.length - 1);
    render();
  }

  function controls() {
    $("count").textContent = count() + " из 5";
    $("prints").replaceChildren();
    for (const animal of animals.filter(a => a.photo).slice(-2)) {
      const image = new Image();
      image.alt = "";
      image.src = animal.photo;
      $("prints").append(image);
    }
  }

  function open(title, text) {
    $("title").textContent = title;
    $("text").textContent = text;
    $("photos").replaceChildren();
    $("actions").replaceChildren();
    if (!dialog.open) {
      dialog.showModal();
    }
    dialog.scrollTop = 0;
  }

  function button(text, fn, parent = $("actions")) {
    const node = document.createElement("button");
    node.textContent = text;
    node.onclick = fn;
    parent.append(node);
    return node;
  }

  function picture(src, title, parent = $("photos")) {
    const img = new Image();
    img.src = src;
    img.alt = title;
    parent.prepend(img);
  }

  function savePhoto(animal, photo) {
    const first = !animal.photo;
    animal.caught = true;
    animal.wait = 0;
    animal.photo = photo;
    try {
      localStorage.setItem(key + animal.id, photo);
      if (count() === required) {
        localStorage.setItem("holidays-2027:day-4", "done");
      }
    } catch {
      saved = false;
    }
    render();
    controls();
    details(animal, first);
  }

  function details(animal, first = false) {
    const finished = first && count() === required && animal.id !== required;
    open(finished ? "★ Альбом собран!" : animal.title,
      (finished ? "Пять снимков готовы! " + animal.title + ". " : "") + animal.fact +
      (saved ? "" : " Скачай снимки, браузер не сохранил альбом."));
    picture(animal.photo, animal.title);
    button(finished ? "Открыть альбом" : "В лес", finished ? album : () => dialog.close());
    button("Скачать снимок", () => download(animal.photo, animal.title));
    if (!finished) {
      button("Альбом", album);
    }
  }

  function shoot() {
    if (!ready || dialog.open) {
      return;
    }
    const w = frameWidth / scale;
    const h = w * .7;
    const targets = poses.filter(p => !p.hidden).map(p => ({
      pose: p,
      distance: Math.hypot((p.x - focusX) / w, (p.y - p.h / 2 - focusY) / h)
    })).sort((a, b) => a.distance - b.distance);
    if (!targets.length || targets[0].distance > .4) {
      tip("Подожди, пока зверь или птица окажется в рамке.");
      return;
    }
    const {animal, faceX, faceY} = targets[0].pose;
    if (Math.abs(faceX - focusX) > w * .48 || Math.abs(faceY - focusY) > h * .48) {
      tip("Голова не попала в кадр. Чуть отдали камеру или сдвинь рамку.");
      return;
    }
    const shot = document.createElement("canvas");
    shot.width = 800;
    shot.height = 560;
    const c = shot.getContext("2d");
    c.scale(800 / w, 560 / h);
    c.translate(w / 2 - focusX, h / 2 - focusY);
    paint(c);
    const photo = shot.toDataURL("image/jpeg", .9);
    if (!animal.photo) {
      savePhoto(animal, photo);
      return;
    }
    open(animal.title, "Какой снимок оставить в альбоме?");
    picture(animal.photo, "Прежний", button("Прежний", () => details(animal), $("photos")));
    picture(photo, "Новый", button("Новый", () => savePhoto(animal, photo), $("photos")));
  }

  function download(src, name) {
    const link = document.createElement("a");
    link.href = src;
    link.download = name + ".jpg";
    link.click();
  }

  async function poster() {
    const sheet = document.createElement("canvas");
    sheet.width = 1700;
    sheet.height = 2110;
    const c = sheet.getContext("2d");
    c.fillStyle = "#fff8ea";
    c.fillRect(0, 0, sheet.width, sheet.height);
    c.fillStyle = "#092650";
    c.textAlign = "center";
    c.font = "800 74px Shantell, sans-serif";
    c.fillText("Лесной фотограф", 850, 102);
    c.font = "900 42px Nunito, sans-serif";
    for (const animal of animals) {
      if (!animal.photo) {
        continue;
      }
      const img = new Image();
      img.src = animal.photo;
      await img.decode();
      const x = 35 + animal.id % 2 * 830;
      const y = 148 + Math.floor(animal.id / 2) * 650;
      c.drawImage(img, x, y, 800, 560);
      c.fillText(animal.title, x + 400, y + 614);
    }
    if (!animals[required].photo) {
      c.drawImage(background, 590, 0, 800, 560, 865, 1448, 800, 560);
      c.fillText("Каникулы с Добрыней", 1265, 2062);
    }
    download(sheet.toDataURL("image/jpeg", .94), "Лесной фотограф");
  }

  function album() {
    const done = count() === required;
    open("Альбом · " + count() + " из 5", done
      ? "День пройден! " + (animals[required].photo ? "Ты нашёл и белую сову!" : animals[required].hint)
      : "Выбери пустое место, чтобы получить подсказку дедушки.");
    for (const animal of animals.slice(0, done ? 6 : 5)) {
      const tile = button(animal.title, function() {
        if (animal.photo) {
          details(animal);
        } else {
          $("text").textContent = guest === animal
            ? animal.hint : "Сейчас его не видно. Подожди немного и следи за поляной.";
        }
      }, $("photos"));
      if (animal.photo) {
        picture(animal.photo, "", tile);
      } else {
        tile.prepend("＋ ");
      }
    }
    button("В лес", () => dialog.close());
    if (done) {
      button("Скачать альбом", poster);
    }
  }

  canvas.onpointerdown = function(event) {
    if (!ready || !event.isPrimary) {
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    $("tip").hidden = true;
    pointer = { x: event.clientX, y: event.clientY, focusX, focusY };
  };
  canvas.onpointermove = function(event) {
    if (!pointer || !event.isPrimary) {
      return;
    }
    focusX = pointer.focusX + (pointer.x - event.clientX) / scale;
    focusY = pointer.focusY + (pointer.y - event.clientY) / scale;
    render();
  };
  canvas.onpointerup = function(event) {
    if (pointer && event.isPrimary && Math.hypot(pointer.x - event.clientX, pointer.y - event.clientY) < 6) {
      focusX = (left + event.clientX) / scale;
      focusY = (top + event.clientY) / scale;
      render();
    }
  };
  canvas.onlostpointercapture = () => pointer = null;
  document.addEventListener("keydown", function(event) {
    if (dialog.open || !ready || (event.key === " " && event.target.closest("button,a"))) {
      return;
    }
    const step = 40 / scale;
    switch (event.key) {
      case "ArrowLeft": focusX -= step; break;
      case "ArrowRight": focusX += step; break;
      case "ArrowUp": focusY -= step; break;
      case "ArrowDown": focusY += step; break;
      case " ": shoot(); break;
      case "+": zoom(1); break;
      case "-": zoom(-1); break;
      default: return;
    }
    event.preventDefault();
    render();
  });
  $("plus").onclick = () => zoom(1);
  $("minus").onclick = () => zoom(-1);
  $("shoot").onclick = shoot;
  $("album").onclick = album;
  $("close").onclick = () => dialog.close();
  $("restart").onclick = function() {
    if (!window.confirm("Начать фотоохоту заново? Снимки в альбоме удалятся. Полученная звезда останется.")) {
      return;
    }
    try {
      for (const animal of animals) {
        localStorage.removeItem(key + animal.id);
      }
    } catch {
      // Если хранилище недоступно, игра хранит снимки только в памяти.
    }
    location.reload();
  };

  $("full").hidden = !document.fullscreenEnabled;
  $("full").onclick = function() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen();
    }
  };
  window.addEventListener("resize", resize);
  background.src = "images/holidays/forest/clearing.webp";
  atlas.src = "images/holidays/forest/animals.webp";
  controls();
  walk.src = "images/holidays/forest/walk.webp";
  fly.src = "images/holidays/forest/fly.webp";
  run.src = "images/holidays/forest/run.webp";
  reduced.addEventListener("change", render);
  Promise.all([background, atlas, walk, fly, run].map(image => image.decode())).then(function() {
    ready = true;
    $("shoot").disabled = false;
    resize();
    requestAnimationFrame(animate);
    tip("Высматривай зверей по одному. Веди камеру и успей снять!");
  }).catch(function() {
    $("tip").textContent = "Не удалось загрузить лес. Обнови страницу.";
  });
})();
