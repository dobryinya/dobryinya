(function() {
  "use strict";

  const stories = {
    3: "Во дворе у бабушки выпал свежий снег! Слепим снеговика, выберем ему нос, шапку и шарф.",
    4: "Дедушка одолжил нам фотоаппарат. Пойдём в лес искать зверей и собирать зимний фотоальбом.",
    5: "Бабушка достала формочки для пряников. Замесим тесто и украсим выпечку разноцветной глазурью.",
    6: "Дедушка уже собрал удочки. Отправимся на озеро и попробуем поймать пять рыб!",
    7: "Сегодня Рождество! Пойдём колядовать! Пожелаем хозяевам добра и соберём угощения в мешочек."
  };
  const games = {
    3: ["holiday-snowman.html", "Слепить снеговика"],
    4: ["holiday-forest.html", "Взять фотоаппарат"],
    5: ["holiday-gingerbread.html", "Испечь пряники"],
    6: ["holiday-fishing.html", "На рыбалку"],
    7: ["holiday-carols.html", "Пойти колядовать"]
  };
  const houses = document.querySelectorAll(".house");
  const dialog = document.querySelector("#calendar-dialog");
  const prefix = "holidays-2027:";

  function read(key) {
    try {
      return localStorage.getItem(prefix + key);
    } catch {
      return null;
    }
  }

  function show(title, story) {
    document.querySelector("#name").textContent = title;
    document.querySelector("#story").textContent = story;
    dialog.showModal();
  }

  let midnightTimer;
  let openHouse;

  function updateDateLabel() {
    const day = openHouse.dataset.day;
    const play = document.querySelector("#play");
    play.hidden = !games[day] || openHouse.classList.contains("locked");
    if (!play.hidden) {
      [play.href, play.textContent] = games[day];
      document.querySelector("#when").textContent = day + " января";
      return;
    }
    document.querySelector("#when").textContent = openHouse.classList.contains("locked")
      ? "Откроется " + day + " января в 00:00"
      : day + " января · Игра готовится";
  }

  function refresh() {
    const now = new Date();
    // Следующая местная полночь, включая дни со сменой часового пояса.
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    window.clearTimeout(midnightTimer);
    midnightTimer = window.setTimeout(refresh, midnight - now);

    let count = 0;
    let selected;
    houses.forEach(function(house) {
      const day = Number(house.dataset.day);
      const locked = now < new Date(2027, 0, day);
      const done = !locked && read("day-" + day) === "done";
      if (!locked && !done) {
        selected = house;
      }
      const status = locked ? "Закрыто" : done ? "Пройдено" : "Доступно";
      house.classList.toggle("locked", locked);
      house.classList.toggle("done", done);
      house.classList.remove("active");
      house.setAttribute("aria-label", day + " января, " + house.querySelector(".sign span").textContent + ". " + status);
      if (done) {
        count++;
      }
    });
    const first = houses[0];
    first.style.backgroundImage = "";
    if (first.classList.contains("done")) {
      const preview = read("snowman");
      if (preview && preview.startsWith("data:image/png;base64,")) {
        first.style.backgroundImage = "url(" + preview + ")";
      }
    }
    if (selected) {
      selected.classList.add("active");
    }
    if (openHouse) {
      updateDateLabel();
    }
    document.querySelector("#score").textContent = count + " из " + houses.length;
    document.querySelector(".stars").textContent = "★".repeat(count) + "☆".repeat(houses.length - count);
  }

  houses.forEach(function(house) {
    house.addEventListener("click", function() {
      openHouse = house;
      refresh();
      show(house.querySelector(".sign span").textContent, stories[house.dataset.day]);
    });
  });

  const certificate = document.querySelector("#certificate");
  const recipient = document.querySelector("#recipient");
  const download = document.querySelector("#download");
  const canvas = certificate.querySelector("canvas");
  const frame = new Image();

  function paintDiploma() {
    const ctx = canvas.getContext("2d");
    ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
    ctx.textAlign = "center";

    function line(text, y, size, color, family = "Nunito") {
      ctx.fillStyle = color;
      ctx.font = (family === "Shantell" ? "800 " : "900 ") + size + "px " + family;
      ctx.fillText(text, 768, y, 1130);
    }

    line("Диплом", 229, 146, "#133b81", "Shantell");
    line("Новогодние каникулы с Добрыней", 317, 54, "#a63821");
    const name = recipient.value.trim();
    if (name) {
      line("Награждается", 428, 40, "#344c70");
      line(name, 539, 84, "#133b81", "Shantell");
    } else {
      line("Знаток зимних приключений", 498, 64, "#133b81", "Shantell");
    }
    line("За прохождение всех пяти испытаний,", 638, 40, "#203659");
    line("смекалку, творчество и доброту", 697, 40, "#203659");
    line("3–7 января 2027", 824, 46, "#a63821", "Shantell");
  }

  async function prepareDiploma() {
    certificate.hidden = false;
    dialog.classList.add("complete");
    download.disabled = true;
    if (!frame.src) frame.src = "images/holidays/diploma.webp";
    try {
      await Promise.all([frame.decode(), document.fonts.ready]);
      paintDiploma();
      download.disabled = false;
    } catch {
      certificate.hidden = true;
      document.querySelector("#story").textContent = "Не удалось загрузить диплом. Обнови страницу и попробуй ещё раз.";
    }
  }

  recipient.addEventListener("input", () => {
    if (!download.disabled) paintDiploma();
  });
  download.addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = "Каникулы с Добрыней.png";
    link.href = canvas.toDataURL();
    link.click();
  });

  dialog.addEventListener("close", () => {
    certificate.hidden = true;
    dialog.classList.remove("complete");
    recipient.value = "";
    if (location.hash === "#diploma") history.replaceState(null, "", location.pathname + location.search);
  });

  function showProgress() {
    openHouse = null;
    document.querySelector("#play").hidden = true;
    document.querySelector("#when").textContent = "3–7 января";
    refresh();
    const count = document.querySelectorAll(".house.done").length;
    if (count === houses.length) {
      show("Все пять приключений пройдены!", "");
      prepareDiploma();
    } else {
      show("Мой диплом", "Пройдено " + count + " из " + houses.length +
        " приключений. Собери пять звёзд, чтобы получить диплом. Пропущенные дни можно пройти позже.");
    }
  }

  const pages = [
    {
      image: "arrival",
      alt: "Бабушка встречает Добрыню у крыльца.",
      title: "Вот и приехали!",
      text: [
        "На новогодние каникулы Добрыня приехал к бабушке в деревню.",
        "— Ба, какой сугроб! А можно я заберу его домой?",
        "— В этом чемоданчике? Да он же растает по дороге!"
      ]
    },
    {
      image: "album",
      alt: "За чаем бабушка показывает Добрыне пустой альбом.",
      title: "Бабушкин секрет",
      text: [
        "За чаем бабушка раскрыла синий альбом.",
        "— Давай каждый день вклеивать сюда по снимку. Глядишь, и сугроб поместится!",
        "— Пять дней, пять снимков! Поможешь мне их собрать?"
      ]
    },
    {
      title: "Перед отъездом",
      text: [
        "Добрыня укладывал вещи и вдруг рассмеялся.",
        "— Ба, а сугроб я всё-таки забираю!",
        "— И где же он?",
        "— На первом снимке! Мы же из него снеговика слепили!"
      ]
    },
    {
      image: "train",
      alt: "В поезде Добрыня обнимает альбом и смотрит на огоньки деревни.",
      title: "Дорога домой",
      text: [
        "За окном поезда мелькали огоньки деревни. Добрыня обнял альбом.",
        "— Хотел забрать один сугроб, а увёз целые каникулы!",
        "На лето он решил взять альбом потолще."
      ]
    }
  ];
  const book = document.querySelector("#book");
  const scene = document.querySelector("#scene");
  const memories = document.querySelector("#memories");
  const previous = document.querySelector("#previous-page");
  const next = document.querySelector("#next-page");
  const ending = 2;
  let firstPage, lastPage, page;

  function readResult(key) {
    try {
      return JSON.parse(read(key));
    } catch {
      return null;
    }
  }

  function fillAlbum() {
    const photos = memories.querySelectorAll("img");
    function photo(index, data, fallback) {
      const img = photos[index];
      img.onerror = () => {
        img.onerror = null;
        img.src = fallback;
      };
      img.src = /^data:image\/(png|jpeg|webp);base64,/.test(data) ? data : fallback;
    }

    photo(0, read("snowman"), "images/erudit/wintergame/snowman/happy.webp");
    photo(1, read("forest-0"), "images/holidays/forest/clearing.webp");
    photo(2, readResult("gingerbread")?.[0]?.image, "images/holidays/carols/cookies.webp");

    // Порядок соответствует массиву best в «Зимней рыбалке».
    const fish = ["roach", "perch", "ruffe", "bream", "pike", "zander"];
    const best = readResult("fishing")?.best;
    const weights = fish.map((_, i) => Number.isInteger(best?.[i]) ? best[i] : 0);
    const record = Math.max(0, ...weights);
    const catchName = record ? fish[weights.indexOf(record)] : "pike";
    photos[3].src = "images/holidays/fishing/" + catchName + ".webp";
    document.querySelector("#catch-weight").textContent = record ? record + " г" : "";
    photos[4].src = "images/holidays/carols/bag.webp";
  }

  function turnPage(index) {
    page = index;
    const entry = pages[page];
    scene.hidden = !entry.image;
    memories.hidden = !!entry.image;
    if (entry.image) {
      scene.alt = entry.alt;
      scene.src = "images/holidays/story/" + entry.image + ".webp";
    } else {
      fillAlbum();
    }
    document.querySelector("#page-title").textContent = entry.title;
    document.querySelector("#page-text").replaceChildren(...entry.text.map(line => {
      const p = document.createElement("p");
      p.textContent = line;
      return p;
    }));
    if (page === firstPage && document.activeElement === previous) next.focus();
    previous.disabled = page === firstPage;
    document.querySelector("#page-number").textContent = (page - firstPage + 1) + " из " + (lastPage - firstPage + 1);
    next.textContent = page < lastPage ? "Дальше"
      : page < ending ? "В деревню" : "Мой диплом";
    book.scrollTop = 0;
  }

  function openBook(start, end) {
    firstPage = start;
    lastPage = end - 1;
    turnPage(start);
    book.returnValue = "";
    book.showModal();
  }

  function finished() {
    return document.querySelectorAll(".house.done").length === houses.length;
  }

  previous.addEventListener("click", () => turnPage(page - 1));
  next.addEventListener("click", () => {
    if (page < lastPage) turnPage(page + 1);
    else book.close(page < ending ? "" : "diploma");
  });
  book.querySelector(".close").addEventListener("click", () => book.close());
  book.addEventListener("close", () => {
    try {
      localStorage.setItem(prefix + "intro-seen", "1");
      if (page >= ending) localStorage.setItem(prefix + "ending-seen", "1");
    } catch {
      // Историю можно прочитать и без сохранения.
    }
    if (book.returnValue === "diploma" || location.hash === "#diploma") showProgress();
  });
  document.querySelector("#read-story").addEventListener("click", () => {
    refresh();
    openBook(0, finished() ? pages.length : ending);
  });

  function enterVillage() {
    refresh();
    if (book.open) return;
    if (finished() && !read("ending-seen")) {
      if (dialog.open) dialog.close();
      openBook(ending, pages.length);
    } else if (location.hash === "#diploma" && !dialog.open) {
      showProgress();
    } else if (!dialog.open && !read("intro-seen")) {
      openBook(0, ending);
    }
  }

  document.querySelector("#diploma").addEventListener("click", showProgress);
  document.querySelector("#progress").addEventListener("click", showProgress);
  dialog.addEventListener("click", function(event) {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", event => {
    if (event.persisted) enterVillage();
  });
  window.addEventListener("focus", refresh);
  enterVillage();
})();
