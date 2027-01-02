(function() {
  "use strict";

  const $ = id => document.getElementById(id);
  const canvas = $("figure");
  const ctx = canvas.getContext("2d");
  const images = {};
  const history = [];
  const prefix = "holidays-2027:";
  const categories = [
    ["Снежные шары", ["Три шара", "Два шара"]],
    ["Головной убор", ["Шапка", "Ведро", "Ушанка", "Цилиндр", "Колпак", "Корона"], "Без шапки"],
    ["Глаза", ["Блестящие", "Угольки", "Прищуренные", "Голубые", "Карие", "Зелёные"]],
    ["Нос", ["Морковка", "Шишка", "Красный нос", "Картошка", "Уголёк"], "Без носа"],
    ["Рот", ["Улыбка", "Угольки", "Удивление", "Смех", "Ухмылка"], "Без улыбки"],
    ["Шарф", ["Красный", "Синий", "Зелёный", "Сиреневый", "Золотой", "Розовый"], "Без шарфа"],
    ["Руки", ["Красные варежки", "Ветки", "Синие варежки", "Зелёные варежки", "Снежные руки"], "Без рук"],
    ["Пуговицы", ["Угольки", "Льдинки", "Золотые", "Ягоды", "Разноцветные"], "Без пуговиц"],
    ["Предмет", ["Метла", "Лопата", "Фонарик", "Подарок"], "Убрать"],
    ["Украшения", ["Очки", "Усы", "Очки и усы", "Гирлянда"], "Снять"]
  ];
  const initial = [0, 0, 0, 0, 0, 0, 0, 0, -1, -1];
  let outfit = initial.slice();
  let category = 1;
  let mode = "intro";
  let name = "";
  let rolling = 0;
  let distance = 0;
  let pointer;
  let snowX = 430;

  function read(key) {
    try {
      return localStorage.getItem(prefix + key);
    } catch {
      return null;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(prefix + key, value);
      return true;
    } catch {
      return false;
    }
  }

  function load(key) {
    const image = new Image();
    images[key] = image;
    image.src = "images/holidays/snowman/" + key + ".webp";
    return image.decode();
  }

  // Координаты отдельных деталей в общих файлах WebP.
  const pieces = {
    parts: [
      [47, 54, 334, 328], [462, 54, 335, 328], [932, 110, 218, 222],
      [12, 453, 383, 371], [465, 450, 340, 359], [881, 461, 312, 348],
      [50, 975, 335, 151], [540, 948, 172, 179], [840, 946, 398, 174]
    ],
    hats: [
      [28, 29, 451, 456], [528, 77, 452, 399], [1026, 54, 484, 447],
      [28, 578, 454, 375], [516, 580, 504, 368], [1038, 585, 468, 355]
    ],
    extras: [
      [154, 14, 204, 488], [644, 12, 246, 488], [1140, 14, 280, 483],
      [60, 553, 389, 435], [533, 616, 455, 289], [1036, 686, 487, 161]
    ]
  };

  function sprite(c, sheet, index, x, y, w, h, angle = 0, hue = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    if (hue) {
      c.filter = "hue-rotate(" + hue + "deg)";
    }
    c.drawImage(images[sheet], ...pieces[sheet][index], -w / 2, -h / 2, w, h);
    c.restore();
  }

  // Передние кромки в координатах атласа. Задняя часть уходит за голову.
  const brims = [
    "M0 0H500V471L460 446Q421 389 232 409Q93 418 51 461L0 480Z",
    "M500 0H1000V470L966 413Q959 358 770 368Q602 374 573 427L578 450L605 466L500 490Z",
    "M1024 0H1536V512H1330V427Q1424 395 1403 364Q1382 323 1361 271Q1274 218 1173 275Q1146 337 1125 367Q1106 395 1200 428V512H1024Z",
    "M0 512H512V967L448 903Q270 951 47 904L0 970Z",
    "M512 512H1024V1024H910L875 917Q717 888 548 926L512 970Z",
    "M1024 512H1536V940L1448 886Q1423 842 1267 855Q1120 862 1096 908L1024 960Z"
  ];
  const collar = "M0 450L117 475Q220 570 353 495Q379 490 380 518L414 575V840H0Z";
  const scarfHues = [0, 218, 126, 283, 48, 331];
  const fitted = new Map();

  function garment(sheet, index) {
    const key = sheet + index;
    if (!fitted.has(key)) {
      const [x, y, w, h] = pieces[sheet][index];
      const layer = document.createElement("canvas");
      layer.width = w;
      layer.height = h;
      const c = layer.getContext("2d");
      c.translate(-x, -y);
      c.clip(new Path2D(sheet === "hats" ? brims[index] : collar));
      c.drawImage(images[sheet], 0, 0);
      fitted.set(key, layer);
    }
    return fitted.get(key);
  }

  function wear(c, hat, scarf, head) {
    c.save();
    c.shadowColor = "rgba(36, 21, 59, .42)";
    c.shadowOffsetY = 6;
    c.shadowBlur = 9;
    if (scarf >= 0) {
      c.save();
      c.translate(430, head + 101);
      c.transform(1, 0, -.47, 1, 0, 0);
      const hue = scarfHues[scarf];
      c.filter = "hue-rotate(" + hue + "deg)";
      c.drawImage(garment("parts", 3), -249, -59, 410, 288);
      c.restore();
    }
    if (hat >= 0) {
      c.translate(430, head);
      const [x, y, w, h, tilt] = [
        [-151, -262, 302, 245, -.093],
        [-151, -261, 282, 250, -.1],
        [-184, -229, 368, 274, -.018],
        [-162, -259, 324, 224, -.09],
        [-142, -250, 350, 212, -.12],
        [-157, -243, 322, 209, -.04]
      ][hat];
      c.rotate(tilt);
      c.drawImage(garment("hats", hat), x, y, w, h);
    }
    c.restore();
  }

  function dot(c, x, y, radius, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, radius, 0, 2 * Math.PI);
    c.fill();
  }

  function bead(c, x, y, radius, color) {
    const paint = c.createRadialGradient(x - radius / 3, y - radius / 3, 1, x, y, radius);
    paint.addColorStop(0, "#fff");
    paint.addColorStop(.35, color);
    paint.addColorStop(1, "#462146");
    dot(c, x, y, radius, paint);
  }

  const colors = ["#17152a", "#51b8ff", "#ffbb16", "#ff2424", "#34bc72"];
  // Все координаты относительно центра соответствующей детали.
  function item(c, group, value, x, y) {
    if (value < 0) {
      return;
    }
    c.save();
    c.translate(x, y);
    c.lineWidth = 7;
    c.lineCap = "round";
    c.strokeStyle = "#211723";
    switch (group) {
      case 0:
        sprite(c, "parts", 0, 0, 52, 130, 100);
        if (!value) {
          sprite(c, "parts", 0, 0, -6, 100, 83);
        }
        sprite(c, "parts", 0, 0, value ? -24 : -61, 82, 78);
        break;
      case 1: {
        const sizes = [[296, 235], [258, 212], [337, 266], [318, 218], [330, 220], [236, 167]];
        const [w, h] = sizes[value];
        sprite(c, "hats", value, value === 4 ? 32 : 0, (value === 2 ? 44 : 0) - h / 2, w, h, -.085);
        break;
      }
      case 2:
        for (const side of [-1, 1]) {
          const dx = side * 49;
          if (value === 2) {
            c.beginPath();
            c.arc(dx, 6, 16, 3.5, 5.9);
            c.stroke();
          } else if (value > 2) {
            bead(c, dx, 0, 21, ["#1985ee", "#904220", "#29985d"][value - 3]);
            sprite(c, "parts", 7, dx, 0, 26, 29);
          } else {
            sprite(c, "parts", value ? 2 : 7, dx, 0, 35, 37);
          }
        }
        break;
      case 3:
        if (value === 0) {
          sprite(c, "parts", 6, 50, 1, 120, 46);
        } else if (value === 1) {
          sprite(c, "extras", 4, 25, 0, 81, 46, -.18);
        } else if (value === 4) {
          sprite(c, "parts", 2, 0, 0, 44, 44);
        } else {
          bead(c, 0, 0, 23, value === 2 ? "#f32425" : "#da9851");
        }
        break;
      case 4:
        if (value === 1) {
          for (let i = -3; i <= 3; i++) {
            sprite(c, "parts", 2, i * 17, 12 - i * i * 3, 14, 14);
          }
        } else if (value === 2) {
          dot(c, 0, 0, 17, "#351f28");
        } else {
          c.beginPath();
          c.moveTo(-52, -16);
          c.quadraticCurveTo(0, 43, 52, value === 4 ? 0 : -16);
          c.stroke();
          if (value === 3) {
            c.fillStyle = "#62122a";
            c.fill();
          }
        }
        break;
      case 5:
        c.rotate(.33);
        sprite(c, "parts", 3, -59, 74, 370, 282, 0, scarfHues[value]);
        break;
      case 6:
        if (value === 4) {
          sprite(c, "parts", 0, 0, 0, 126, 120);
        } else {
          sprite(c, "parts", value === 1 ? 5 : 4, 0, 0, 219, 216, 0, [0, 0, 216, 123][value]);
        }
        break;
      case 7:
        for (let i = 0; i < 3; i++) {
          if (!value) {
            sprite(c, "parts", 2, 0, i * 72, 41, 42);
          } else {
            bead(c, 0, i * 72, 20, colors[value === 4 ? i + 1 : value]);
          }
        }
        break;
      case 8:
        sprite(c, "extras", value, 0, 0, [144, 148, 107, 142][value], [422, 355, 167, 145][value], .12);
        break;
      case 9:
        if (value === 0 || value === 2) {
          sprite(c, "parts", 8, 0, 0, 208, 89);
        }
        if (value === 1 || value === 2) {
          sprite(c, "extras", 5, 0, 50, 116, 33);
        }
        if (value === 3) {
          for (let i = -5; i <= 5; i++) {
            bead(c, i * 34, -i * i * 2, 15, colors[1 + (i + 5) % 4]);
          }
        }
        break;
    }
    c.restore();
  }

  const previews = [
    [176, 228, 0, 0], [360, 300, 0, 102], [156, 100, 0, 0],
    [154, 94, -45, 0], [143, 86, 0, 0], [420, 366, 74, -65],
    [244, 244, 0, 0], [200, 208, 0, -72], [248, 460, 0, 0], [238, 178, 0, 0]
  ];

  function thumbnail(group, value) {
    const icon = document.createElement("canvas");
    icon.width = icon.height = 240;
    const c = icon.getContext("2d");
    let [w, h, x, y] = previews[group];
    if (group === 3 && value > 0) {
      [w, x] = [100, value === 1 ? -25 : 0];
    }
    if (group === 8 && value > 1) {
      w = h = 192;
    }
    if (group === 9 && value === 3) {
      w = 390;
    }
    if (group === 1) {
      y = [118, 106, 90, 109, 110, 84][value];
      w = 335;
    }
    c.translate(120, 120);
    c.scale(240 / Math.max(w, h), 240 / Math.max(w, h));
    item(c, group, value, x, y);
    return icon;
  }

  function drawArms(armY) {
    const bare = outfit[6] < 0;
    const prop = outfit[8];
    if (!bare && prop >= 0) {
      const snowHands = outfit[6] === 4;
      const gripY = armY + (snowHands ? 114 : 0);
      const twigLantern = outfit[6] === 1 && prop === 2;
      const gripX = snowHands ? 678 : 697;
      const propY = gripY + [47, -20, 24, -117][prop];
      item(ctx, 8, prop, twigLantern ? gripX - 7 : gripX, twigLantern ? propY - 6 : propY);
    }
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(430, armY);
      ctx.scale(side, 1);
      item(ctx, 6, outfit[6], outfit[6] === 4 ? 218 : 198, outfit[6] === 4 ? 79 : 0);
      ctx.restore();
    }
    if (bare) {
      item(ctx, 8, prop, 725, [632, 656, 766, 780][prop]);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, 860, 900);
    const two = outfit[0] === 1;
    const offset = two ? 110 : 0;
    const head = 305 + offset;
    ctx.save();
    ctx.translate(457, 845);
    ctx.scale(1, .17);
    const shadow = ctx.createRadialGradient(0, 0, 1, 0, 0, 324);
    shadow.addColorStop(0, "#172a5ddb");
    shadow.addColorStop(1, "#4568a500");
    dot(ctx, 0, 0, 324, shadow);
    ctx.restore();

    const building = mode === "rolling";
    if (!building) {
      drawArms(head + 122);
    }
    if (!building || rolling > 0) {
      sprite(ctx, "parts", 0, 430, two ? 674 : 704, 462, two ? 406 : 346);
    }
    if (!two && (!building || rolling > 1)) {
      sprite(ctx, "parts", 0, 430, 507, 350, 312);
    }
    if (building) {
      const size = 92 + distance * 172;
      sprite(ctx, "parts", 0, snowX, 857 - size / 2, size, size, distance * 12);
      $("ball").textContent = "Шар " + (rolling + 1) + " из " + (two ? 2 : 3);
      document.querySelector("progress").value = distance;
      return;
    }

    // Задний виток проходит за головой и соединяет края воротника.
    if (outfit[5] >= 0) {
      ctx.save();
      ctx.filter = "hue-rotate(" + scarfHues[outfit[5]] + "deg)";
      ctx.beginPath();
      ctx.ellipse(430, head + 105, 146, 46, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(images.parts, 110, 457, 286, 125, 273, head + 55, 316, 112);
      ctx.restore();
    }
    sprite(ctx, "parts", 1, 430, head, 280, 268);
    item(ctx, 7, outfit[7], 460, head + 238);
    wear(ctx, outfit[1], outfit[5], head);
    item(ctx, 2, outfit[2], 438, head - 21);
    item(ctx, 4, outfit[4], 438, head + 63);
    item(ctx, 9, outfit[9], 438, outfit[9] === 3 ? 790 : head - 21);
    item(ctx, 3, outfit[3], 440, head + 13);
  }

  function panel(next) {
    mode = next;
    for (const id of ["intro", "rolling", "editor", "result"]) {
      $(id).hidden = id !== mode;
    }
    $("tools").hidden = mode !== "editor";
    draw();
  }

  function tile(text, group, value, action) {
    const button = document.createElement("button");
    button.className = "tile";
    button.title = text;
    button.setAttribute("aria-label", text);
    button.append(thumbnail(group, value));
    button.addEventListener("click", action);
    return button;
  }

  function highlight() {
    Array.from($("choices").children).forEach(function(button, i) {
      button.setAttribute("aria-pressed", String(i === outfit[category]));
    });
    $("clear").disabled = outfit[category] < 0;
    $("undo").disabled = !history.length;
  }

  function select(group) {
    category = group;
    const [label, values, clear] = categories[group];
    $("category").textContent = label;
    $("clear").hidden = !clear;
    $("clear").textContent = clear || "";
    const tabs = $("categories").children;
    Array.from(tabs).forEach(function(button, i) {
      button.setAttribute("aria-pressed", String(i === group));
    });
    tabs[group].scrollIntoView({ block: "nearest", inline: "nearest" });
    $("choices").replaceChildren();
    values.forEach(function(text, i) {
      $("choices").append(tile(text, group, i, () => choose(i)));
    });
    $("choices").scrollLeft = 0;
    highlight();
    const current = $("choices").children[outfit[group]];
    if (current) {
      current.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  function storeOutfit() {
    save("outfit", JSON.stringify(outfit));
    draw();
    highlight();
  }

  function change(next) {
    history.push(outfit);
    if (history.length > 50) {
      history.shift();
    }
    outfit = next;
    storeOutfit();
  }

  function choose(value) {
    if (outfit[category] !== value) {
      const next = outfit.slice();
      next[category] = value;
      change(next);
    }
  }

  function decorate() {
    panel("editor");
    select(category);
    storeOutfit();
  }

  function roll(amount) {
    if (mode !== "rolling") {
      return;
    }
    distance += amount;
    if (distance >= 1) {
      rolling++;
      distance = 0;
      if (rolling === 3 - outfit[0]) {
        decorate();
        return;
      }
    }
    draw();
  }

  const yard = document.querySelector(".yard");
  yard.addEventListener("pointerdown", function(event) {
    if (mode !== "rolling" || !event.isPrimary) {
      return;
    }
    yard.setPointerCapture(event.pointerId);
    pointer = event;
    roll(.13);
  });
  yard.addEventListener("pointermove", function(event) {
    if (!pointer || event.pointerId !== pointer.pointerId || mode !== "rolling") {
      return;
    }
    const step = Math.hypot(event.clientX - pointer.clientX, event.clientY - pointer.clientY);
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(box.width / 860, box.height / 900);
    snowX = Math.max(135, Math.min(725, 430 + (event.clientX - box.left - box.width / 2) / scale));
    pointer = event;
    roll(step / yard.clientWidth);
  });
  yard.addEventListener("lostpointercapture", function() {
    pointer = null;
  });

  canvas.addEventListener("click", function(event) {
    if (mode !== "editor") {
      return;
    }
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(box.width / 860, box.height / 900);
    const x = (event.clientX - box.left - box.width / 2) / scale;
    const y = (event.clientY - box.top - box.height / 2) / scale + 450 - (outfit[0] ? 110 : 0);
    if (x > 235 && outfit[8] >= 0) {
      select(8);
    } else if (Math.abs(x) > 159 && y < 570) {
      select(6);
    } else if (y < 257) {
      select(1);
    } else if (y < 304) {
      select(2);
    } else if (y < 346) {
      select(3);
    } else if (y < 397) {
      select(4);
    } else if (y < 502 || (x < -65 && y < 651)) {
      select(5);
    } else {
      select(Math.abs(x) < 62 ? 7 : 0);
    }
  });

  function showResult() {
    panel("result");
    $("greeting").textContent = "Привет, " + name + "!";
    const small = document.createElement("canvas");
    small.width = 215;
    small.height = 225;
    small.getContext("2d").drawImage(canvas, 0, 0, 215, 225);
    const previewSaved = save("snowman", small.toDataURL());
    const saved = save("day-3", "done") && previewSaved;
    $("message").textContent = saved
      ? "Первая звезда твоя! Снеговик будет ждать тебя во дворе."
      : "Браузер не сохранил прогресс. Скачай открытку на память!";
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      canvas.animate([
        { transform: "translateY(0)" },
        { transform: "translateY(-8%) rotate(5deg)", filter: "drop-shadow(0 0 20px gold)" },
        { transform: "translateY(0) rotate(-3deg)" },
        { transform: "translateY(-3%)" },
        { transform: "translateY(0)" }
      ], { duration: 1100, easing: "ease-in-out" });
    }
  }

  function download() {
    const card = document.createElement("canvas");
    card.width = card.height = 1254;
    const c = card.getContext("2d");
    c.drawImage(images.yard, 0, 0, 1254, 1254);
    c.drawImage(canvas, 226, 140, 962, 1007);
    c.textAlign = "center";
    c.fillStyle = "white";
    c.shadowColor = "#10285e";
    c.shadowBlur = 12;
    c.font = "800 84px Shantell, sans-serif";
    c.fillText(name, 645, 121, 1120);
    c.font = "900 43px Nunito, sans-serif";
    c.fillText("Новогодние каникулы с Добрыней", 627, 1200);
    const link = document.createElement("a");
    link.download = "Мой снеговик.png";
    link.href = card.toDataURL();
    link.click();
  }

  $("roll").onclick = () => panel("rolling");
  $("skip").onclick = $("finishRoll").onclick = $("edit").onclick = decorate;
  $("clear").onclick = () => choose(-1);
  $("undo").onclick = function() {
    if (history.length) {
      outfit = history.pop();
      storeOutfit();
      select(category);
    }
  };
  $("shuffle").onclick = function() {
    change(categories.map(function([label, options]) {
      return Math.floor(Math.random() * options.length);
    }));
    select(category);
  };
  $("bring").onclick = function() {
    document.querySelector("dialog").showModal();
  };
  $("cancel").onclick = () => document.querySelector("dialog").close();
  document.querySelector("form").onsubmit = function(event) {
    event.preventDefault();
    name = $("nickname").value.trim() || "Снежик";
    save("snowman-name", name);
    document.querySelector("dialog").close();
    showResult();
  };
  $("download").onclick = download;

  $("restart").onclick = function() {
    if (!window.confirm("Слепить снеговика заново? Нынешний снеговик и его имя удалятся. Полученная звезда останется.")) {
      return;
    }
    try {
      for (const key of ["outfit", "snowman-name", "snowman"]) {
        localStorage.removeItem(prefix + key);
      }
    } catch {
      // Если хранилище недоступно, достаточно перезапустить игру.
    }
    location.reload();
  };

  $("full").hidden = !document.fullscreenEnabled;
  $("full").onclick = async function() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      $("full").hidden = true;
    }
  };

  function init() {
    categories.forEach(function([label], i) {
      $("categories").append(tile(label, i, 0, () => select(i)));
    });
    let draft;
    try {
      draft = JSON.parse(read("outfit"));
    } catch {
      draft = null;
    }
    if (Array.isArray(draft) && draft.length === categories.length && draft.every(function(value, i) {
      return Number.isInteger(value) && (categories[i][1][value] || (value === -1 && categories[i][2]));
    })) {
      outfit = draft;
      $("nickname").value = read("snowman-name") || "";
      decorate();
      return;
    }

    categories[0][1].forEach(function(label, i) {
      const button = tile(label, 0, i, function() {
        outfit[0] = i;
        Array.from($("sizes").children).forEach(function(size, index) {
          size.setAttribute("aria-pressed", String(i === index));
        });
        draw();
      });
      button.append(label);
      button.setAttribute("aria-pressed", String(i === 0));
      $("sizes").append(button);
    });
    $("welcome").textContent = "Я приехал к бабушке, а тут столько снега! Сколько шаров скатаем?";
    $("start").hidden = false;
    draw();
  }

  Promise.all(["parts", "hats", "extras", "yard"].map(load)).then(init).catch(function(error) {
    $("welcome").textContent = "Не удалось открыть мастерскую. Обнови страницу.";
    console.error(error);
  });
})();
