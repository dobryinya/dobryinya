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
  const dialog = document.querySelector("dialog");

  function read(key) {
    try {
      return localStorage.getItem("holidays-2027:" + key);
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

  document.querySelector("#diploma").addEventListener("click", showProgress);
  document.querySelector("#progress").addEventListener("click", showProgress);
  dialog.addEventListener("click", function(event) {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  window.addEventListener("focus", refresh);
  refresh();
  if (location.hash === "#diploma") showProgress();
})();
