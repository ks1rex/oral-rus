import { nouns } from "./lexicon.js";
import { bank, make } from "./morph.js";
import sentences from "./sentences.js";
import { decline, names, stress, tokens, vowel } from "./check.js";
import { fresh, record, restore, pick } from "./progress.js";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  all = [...bank, ...sentences],
  ids = new Set(all.map((x) => x.id));
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const key = "oral.v1",
  labels = [
    "Билеты",
    "Склонение",
    "Ударения",
    "Работа над ошибками",
    "Статистика",
  ];
const paths = [
  "M3 5H21V10Q17 12 21 14V19H3V14Q7 12 3 10ZM15 6V18",
  "M4 19L10 4H12L18 19M7 13H15M18 5H22M20 3V7",
  "M4 19L10 7H12L18 19M7 14H15M13 4L17 1",
  "M4 10A8 8 0 1 1 5 17M4 4V10H10M12 8V13L15 15",
  "M5 20V12M12 20V4M19 20V9",
];
const base = bank.length;
function clearExtra() {
  for (const x of bank.splice(base)) ids.delete(x.id);
  all.length = base + sentences.length;
}
function hydrate(text) {
  const raw = JSON.parse(text);
  const extra = raw.extra ?? [];
  if (!Array.isArray(extra)) throw Error();
  const custom = extra.map(([num, name]) => {
    if (
      !Number.isInteger(num) ||
      num < 1 ||
      num > 999999 ||
      !Object.hasOwn(nouns, name)
    )
      throw Error();
    return make(num, name);
  });
  const allowed = new Set([
    ...all.slice(0, base + sentences.length).map((x) => x.id),
    ...custom.map((x) => x.id),
  ]);
  const state = restore(text, allowed);
  clearExtra();
  for (const x of custom)
    if (!ids.has(x.id)) {
      bank.push(x);
      all.push(x);
      ids.add(x.id);
    }
  state.extra = extra;
  return state;
}
let db = fresh(),
  mode = 0,
  filter = 0,
  n,
  s,
  picks,
  choice,
  done,
  values,
  ne,
  se,
  prev = [],
  warning = "";
try {
  if (localStorage[key]) db = hydrate(localStorage[key]);
  document.body.classList.toggle("dark", localStorage.theme === "dark");
} catch {
  warning = "Не удалось загрузить сохранение.";
}
function save() {
  try {
    localStorage[key] = JSON.stringify(db);
  } catch {
    warning = "Память браузера недоступна. Экспортируйте прогресс.";
  }
}
$("#theme").onclick = () => {
  document.body.classList.toggle("dark");
  try {
    localStorage.theme = document.body.className;
  } catch {}
};
const wrong = (x) => db.items[x.id]?.wrong;
function next() {
  prev = [n?.id, s?.id].filter(Boolean);
  n = s = null;
  values = Array(6).fill("");
  picks = {};
  choice = null;
  done = false;
  ne = se = [];
  if (mode === 3) {
    const task = pick([all, bank, sentences][filter].filter(wrong), db, prev);
    if (task?.forms) n = task;
    else s = task;
  } else if (mode !== 4) {
    if (mode !== 2) n = pick(bank, db, prev);
    if (mode !== 1) s = pick(sentences, db, prev);
    if (!mode) {
      const seen = new Set(db.tickets);
      const available = sentences.filter((x) => !db.items[x.id]?.mastered);
      if (!n || !s) n = s = null;
      else if (seen.has(n.id + "|" + s.id)) {
        let other = pick(
          available.filter((x) => !seen.has(n.id + "|" + x.id)),
          db,
          prev,
        );
        if (!other) {
          const left = bank.filter(
            (x) =>
              !db.items[x.id]?.mastered &&
              available.some((y) => !seen.has(x.id + "|" + y.id)),
          );
          if (left.length) {
            n = pick(left, db, prev);
            other = pick(
              available.filter((x) => !seen.has(n.id + "|" + x.id)),
              db,
              prev,
            );
          } else db.tickets = [];
        }
        if (other) s = other;
      }
      if (n) {
        db.tickets.push(n.id + "|" + s.id);
        save();
      }
    }
  }
  render();
  window.scrollTo(0, 0);
}
function heading(t, idx, title) {
  return (
    '<div class="row"><div class="row">' +
    (mode
      ? ""
      : '<span class="num ' +
        (idx === 2 ? "warm" : "") +
        '">0' +
        idx +
        "</span>") +
    "<h2>" +
    title +
    '</h2></div><span class="badge">Серия ' +
    (db.items[t.id]?.streak || 0) +
    "/3</span></div>"
  );
}
function mistakes(errors) {
  return errors
    .map(
      (e) =>
        "<div><b>" +
        esc(e.key) +
        "</b> · " +
        (esc(e.got) || "пропуск") +
        " → <b>" +
        esc(e.answer) +
        "</b></div>",
    )
    .join("");
}
function result(errors, isNum) {
  if (!done) return "";
  const count = errors.length;
  const reason = isNum
    ? String(n.key).includes("/")
      ? "Числитель и знаменатель склоняются, существительное остаётся в родительном единственного числа."
      : String(n.key).startsWith("полтор")
        ? "В косвенных падежах, кроме винительного, нужны «полутора» или «полутораста» и множественное число."
        : n.key === "оба"
          ? "Для женского рода используйте основу обе-, для мужского и среднего — обо-."
          : "Измените каждую часть числа. У сотен склоняются обе части. Проверьте согласование с существительным и одушевлённость."
    : "Отметьте одну ударную гласную в каждом многосложном слове. Пропуски тоже считаются.";
  return (
    '<div class="result ' +
    (count ? "bad" : "ok") +
    '"><b>' +
    (isNum
      ? "Верно " +
        (6 - count) +
        " из 6" +
        (count ? " · не зачтено" : " · зачтено")
      : "Ошибок — " +
        count +
        " · " +
        (count <= 4 ? "порог пройден" : "порог превышен")) +
    "</b>" +
    mistakes(errors) +
    (count ? "<div>" + reason + "</div>" : "") +
    "</div>"
  );
}
function numCard() {
  return (
    "<section>" +
    heading(n, 1, "Склонение") +
    '<p>Запишите сочетание словами во всех падежах.</p><div class="phrase">' +
    n.label +
    "</div>" +
    result(ne, true) +
    names
      .map(
        (name, i) =>
          "<label>" +
          name +
          '<textarea rows="1" autocomplete="off" spellcheck="false" lang="ru" enterkeyhint="next" placeholder="' +
          [
            "Кто? Что?",
            "Кого? Чего?",
            "Кому? Чему?",
            "Кого? Что?",
            "Кем? Чем?",
            "О ком? О чём?",
          ][i] +
          '" class="' +
          (done ? (ne.some((e) => e.key === name) ? "bad" : "ok") : "") +
          '" ' +
          (done ? "readonly" : "") +
          ">" +
          esc(values[i]) +
          "</textarea></label>",
      )
      .join("") +
    "</section>"
  );
}
const notes = {
  запил: "За́пил означает «начал пить спиртное».",
  истекший: "Исте́кший год уже прошёл. Истёкший говорят о жидкости.",
  языковой: "Языково́й относится к речи, языко́вый — к органу.",
  села: "До села́ — родительный падеж. Се́ла — глагол.",
  стоит: "Сто́ит — имеет цену. Стои́т — находится в вертикальном положении.",
};
function sentence() {
  const parts = tokens(s),
    count = parts.filter((t) => t.entry).length;
  const target = s.options?.[s.correct]
    .replaceAll("ó", "о")
    .replaceAll("á", "а");
  const opts = s.options
    ? '<div class="tags choice">' +
      s.options
        .map(
          (o, i) =>
            '<button data-c="' +
            i +
            '" aria-pressed="' +
            (choice === i) +
            '" class="' +
            (choice === i ? "active" : "") +
            '" ' +
            (done ? "disabled" : "") +
            ">" +
            o +
            "</button>",
        )
        .join("") +
      "</div>"
    : "";
  const words = parts
    .map(({ w, i, entry, positions }) => {
      if (!entry) return w;
      if (w === target && !done && choice == null) return "<b> […] </b>";
      const display =
        w === target && !done
          ? s.options[choice].replaceAll("ó", "о").replaceAll("á", "а")
          : w;
      return (
        '<span class="word ' +
        (done ? (positions.includes(picks[i]) ? "ok" : "bad") : "") +
        '">' +
        [...display]
          .map((c, j) =>
            vowel(c)
              ? '<button class="v ' +
                (picks[i] === j ? "on" : "") +
                '" aria-label="' +
                display +
                ", " +
                c +
                ", буква " +
                (j + 1) +
                '" aria-pressed="' +
                (picks[i] === j) +
                '" data-v="' +
                i +
                "," +
                j +
                '" ' +
                (done ? "disabled" : "") +
                ">" +
                c +
                "</button>"
              : c,
          )
          .join("") +
        "</span>"
      );
    })
    .join("");
  const info = done
    ? "<details><summary>Ударения и словари</summary>" +
      parts
        .filter((t) => t.entry)
        .map(
          ({ entry, w }) =>
            "<div>" +
            entry.forms.join(" / ") +
            " " +
            entry.refs
              .map(([d, l, p]) =>
                d === "W"
                  ? "словарь словоформ"
                  : '<a target="_blank" rel="noopener noreferrer" href="https://gramota.ru/storage/public/normdicts/' +
                    (d === "ОЭ" ? "orfoepicheskij" : "orfograficheskij") +
                    "_slovar.pdf#page=" +
                    p +
                    '">' +
                    d +
                    " · " +
                    p +
                    "</a>",
              )
              .join(" · ") +
            "</div>" +
            (notes[w.toLowerCase()] || ""),
        )
        .join("") +
      "</details>"
    : "";
  return (
    heading(s, 2, "Ударения") +
    "<p>" +
    (opts ? "Сначала выберите форму. " : "") +
    "Нажмите на ударную гласную в каждом многосложном слове.</p>" +
    opts +
    result(se, false) +
    '<div class="words">' +
    words +
    '</div><div class="hint">Отмечено <b id="marked">' +
    Object.keys(picks).length +
    "</b> из " +
    count +
    '<div class="progress"><div style="width:' +
    (100 * Object.keys(picks).length) / count +
    '%"></div></div>На зачёте допустимо до 4 ошибок. Для серии нужна безошибочная попытка.</div>' +
    info
  );
}
function stats() {
  const h = db.history,
    m = Object.values(db.items).filter((x) => x.mastered).length;
  function top(num) {
    const counts = new Map();
    for (const a of h)
      if (a.id.startsWith("n") === num)
        for (const e of a.errors)
          counts.set(e.key, (counts.get(e.key) || 0) + 1);
    return (
      [...counts]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([k, v]) => "<p>" + esc(k) + " · " + v + "</p>")
        .join("") || "<p>Ошибок пока нет</p>"
    );
  }
  return (
    '<div class="meters">' +
    Object.entries({
      Попытки: h.length,
      "Без ошибок": h.length
        ? Math.round((100 * h.filter((x) => !x.count).length) / h.length) + "%"
        : "—",
      Освоено: m,
      Осталось: all.length - m,
      "С ошибками": all.filter(wrong).length,
    })
      .map(([k, v]) => "<div>" + k + '<b class="big">' + v + "</b></div>")
      .join("") +
    '</div><div class="grid"><section><h2>Падежи</h2>' +
    top(true) +
    "</section><section><h2>Слова и формы</h2>" +
    top(false) +
    '</section></div><div class="tags"><button id="export">Экспорт JSON</button><button id="import">Импорт JSON</button><input hidden type="file" accept=".json" id="file"><button id="reset">Сбросить</button></div><details><summary>Последние 50 попыток</summary>' +
    h
      .slice(-50)
      .reverse()
      .map(
        (a) =>
          '<div class="result ' +
          (a.count ? "bad" : "ok") +
          '">' +
          new Date(a.date).toLocaleString("ru") +
          " · " +
          esc(
            all.find((x) => x.id === a.id).label ||
              sentences.find((x) => x.id === a.id).raw,
          ) +
          mistakes(a.errors) +
          "</div>",
      )
      .join("") +
    "</details>"
  );
}
function render() {
  $("nav").innerHTML = labels
    .map(
      (l, i) =>
        '<button data-m="' +
        i +
        '" class="' +
        (mode === i ? "active" : "") +
        '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
        paths[i] +
        '"/></svg>' +
        l +
        "</button>",
    )
    .join("");
  const title = mode ? labels[mode] : "Билет № " + db.tickets.length;
  const desc = [
    "Два задания устного зачёта по русскому языку",
    "Решите сочетание без ошибок три раза подряд.",
    "Три безошибочные попытки подряд закрепят предложение.",
    "Здесь остаются задания с ошибкой в последней попытке.",
    "Каждая часть билета считается отдельной попыткой.",
  ][mode];
  main.innerHTML =
    '<div class="top"><div><h1>' +
    title +
    "</h1><p>" +
    desc +
    '</p></div><span class="badge">Освоено ' +
    Object.values(db.items).filter((x) => x.mastered).length +
    " из " +
    all.length +
    "</span></div>" +
    (warning ? '<p role="alert">' + warning + "</p>" : "") +
    (mode === 1
      ? '<div class="tags"><button id="generate">＋ Создать новое сочетание</button></div>'
      : "") +
    (mode === 3
      ? '<div class="tags">' +
        ["Все", "Склонение", "Ударения"]
          .map(
            (l, i) =>
              '<button class="' +
              (filter === i ? "active" : "") +
              '" data-f="' +
              i +
              '">' +
              l +
              "</button>",
          )
          .join("") +
        "</div>"
      : "") +
    (mode === 4
      ? stats()
      : !n && !s
        ? "<section>" +
          (mode === 3
            ? "Нет ошибок для повтора в этой категории."
            : "Все доступные задания режима освоены. Попробуйте другой раздел.") +
          "</section>"
        : '<div class="grid">' +
          (n ? numCard() : "") +
          (s ? '<section id="sentence">' + sentence() + "</section>" : "") +
          '</div><div class="foot"><small>' +
          (done
            ? "Ответ сохранён · серия растёт только без ошибок"
            : "Пропущенные ответы считаются ошибками") +
          '</small><button class="primary" id="action">' +
          (done
            ? mode
              ? "Дальше →"
              : "Следующий билет →"
            : mode
              ? "Проверить"
              : "Проверить билет") +
          "</button></div>");
  document.querySelectorAll("textarea").forEach((el, i) => {
    const resize = () => {
      el.style.height = "auto";
      el.style.height = el.scrollHeight + 2 + "px";
    };
    resize();
    el.oninput = () => {
      values[i] = el.value;
      resize();
    };
    el.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        (document.querySelectorAll("textarea")[i + 1] || $("#action")).focus();
      }
    };
  });
  if (mode === 4) {
    $("#export").onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(db)], { type: "application/json" }),
      );
      a.download = "progress.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    $("#import").onclick = () => $("#file").click();
    $("#file").onchange = async (e) => {
      try {
        const text = await e.target.files[0].text();
        if (confirm("Заменить текущий прогресс данными из файла?")) {
          db = hydrate(text);
          save();
          render();
        }
      } catch {
        alert("Файл не подходит. Прогресс сохранён без изменений.");
      }
    };
    $("#reset").onclick = () => {
      if (confirm("Удалить все результаты на этом устройстве?")) {
        db = fresh();
        clearExtra();
        save();
        render();
      }
    };
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { m, f, c, v } = b.dataset;
  if (m != null) {
    if (mode === +m) return;
    mode = +m;
    filter = 0;
    next();
  }
  if (f != null) {
    filter = +f;
    next();
  }
  if (c != null && !done) {
    if (choice !== +c) {
      const target = s.options[s.correct]
        .replaceAll("ó", "о")
        .replaceAll("á", "а");
      delete picks[tokens(s).find((t) => t.w === target).i];
    }
    choice = +c;
    $("#sentence").innerHTML = sentence();
  }
  if (v && !done) {
    const [i, j] = v.split(",").map(Number);
    picks[i] = j;
    b.parentElement.querySelectorAll("button").forEach((x) => {
      x.classList.toggle("on", x === b);
      x.setAttribute("aria-pressed", x === b);
    });
    $("#marked").textContent = Object.keys(picks).length;
    $(".progress div").style.width =
      (100 * Object.keys(picks).length) /
        tokens(s).filter((t) => t.entry).length +
      "%";
  }
  if (b.id === "generate") {
    const list = Object.keys(nouns);
    let number, name, task;
    do {
      number = 101 + Math.floor(Math.random() * 999899);
      name = list[Math.floor(Math.random() * list.length)];
      task = make(number, name);
    } while (ids.has(task.id));
    (db.extra ??= []).push([number, name]);
    bank.push(task);
    all.push(task);
    ids.add(task.id);
    n = task;
    done = false;
    values = Array(6).fill("");
    ne = [];
    save();
    render();
  }
  if (b.id === "action") {
    if (done) return next();
    if (n) {
      ne = decline(n, values);
      record(db, n.id, ne);
    }
    if (s) {
      se = stress(s, picks, choice);
      record(db, s.id, se);
    }
    done = true;
    save();
    render();
    $(".grid").scrollIntoView();
  }
});
next();
