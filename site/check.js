import dictionary from "./accents.js";
export const names = [
  "Именительный",
  "Родительный",
  "Дательный",
  "Винительный",
  "Творительный",
  "Предложный",
];
const norm = (s) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[\s‐‑–—-]+/g, " ");
export function valid(input, answer, i) {
  let v = norm(input);
  if (i === 5) v = v.replace(/^(о|об|обо) /, "");
  v = v.replace(/восьмью/g, "восемью").replace(/тысяч(ою|ью)/g, "тысячей");
  if (i === 4)
    v = v
      .replace(/(одн|книг|тонн)ою(?= |$)/g, "$1ой")
      .replace(/(учениц|страниц)ею$/, "$1ей");
  let a = norm(answer);
  if (/^одн(а|у|ой) тысяч/.test(a) && v.startsWith("тысяч"))
    a = a.slice(a.indexOf(" ") + 1);
  if (v.endsWith(" килограмм") && a.endsWith(" килограммов")) v += "ов";
  return (
    a.length === v.length &&
    [...a].every((x, j) => x === v[j] || (x === "ё" && v[j] === "е"))
  );
}
export function decline(task, values) {
  return task.forms.flatMap((f, i) =>
    valid(values[i], f, i)
      ? []
      : [{ key: names[i], got: values[i], answer: f }],
  );
}
export const vowel = (c) => /[аоуыэиеёюя]/i.test(c);
export const plain = (w) => w.toLowerCase().replaceAll("ё", "е");
export function tokens(row) {
  return row.text.split(/([а-яё]+(?:-[а-яё]+)*)/gi).map((w, i) => {
    const key = plain(w),
      entry = row.local?.[key] ?? dictionary[key];
    if (!entry) return { w, i };
    const positions = entry.forms.map((f) =>
      f.includes("ё") ? f.indexOf("ё") : f.indexOf("́") - 1,
    );
    return { w, i, entry, positions };
  });
}
export function stress(row, picks, choice) {
  const errors = [];
  if (row.options && choice !== row.correct)
    errors.push({
      key: "Форма слова",
      got: row.options[choice] || "",
      answer: row.options[row.correct],
    });
  for (const { w, i, positions, entry } of tokens(row)) {
    if (!entry || positions.includes(picks[i])) continue;
    const j = picks[i];
    errors.push({
      key: w.toLowerCase(),
      got: j == null ? "" : w.slice(0, j + 1) + "́" + w.slice(j + 1),
      answer: entry.forms.join(" / "),
    });
  }
  return errors;
}
