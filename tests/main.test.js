import test from "node:test";
import assert from "node:assert/strict";
import { bank, make } from "../site/morph.js";
import sentences from "../site/sentences.js";
import { decline, valid, tokens, vowel, stress } from "../site/check.js";
import { fresh, record, pick, restore } from "../site/progress.js";
for (const [n, name, line] of [
  [
    5756,
    "рубль",
    "пять тысяч семьсот пятьдесят шесть рублей|пяти тысяч семисот пятидесяти шести рублей|пяти тысячам семистам пятидесяти шести рублям|пять тысяч семьсот пятьдесят шесть рублей|пятью тысячами семьюстами пятьюдесятью шестью рублями|пяти тысячах семистах пятидесяти шести рублях",
  ],
  [
    "полтораста",
    "килограмм",
    "полтораста килограммов|полутораста килограммов|полутораста килограммам|полтораста килограммов|полутораста килограммами|полутораста килограммах",
  ],
  [
    "5/8",
    "метр",
    "пять восьмых метра|пяти восьмых метра|пяти восьмым метра|пять восьмых метра|пятью восьмыми метра|пяти восьмых метра",
  ],
  [
    200,
    "метр",
    "двести метров|двухсот метров|двумстам метрам|двести метров|двумястами метрами|двухстах метрах",
  ],
  [
    "1/3",
    "тонна",
    "одна третья тонны|одной третьей тонны|одной третьей тонны|одну третью тонны|одной третьей тонны|одной третьей тонны",
  ],
  [
    "оба",
    "ученица",
    "обе ученицы|обеих учениц|обеим ученицам|обеих учениц|обеими ученицами|обеих ученицах",
  ],
])
  test(n + " " + name, () =>
    assert.deepEqual(make(n, name).forms, line.split("|")),
  );
test("Банк и согласование", () => {
  assert.equal(new Set(bank.map((t) => t.id)).size, bank.length);
  for (const x of bank) {
    assert.equal(x.forms.length, 6);
    assert.equal(decline(x, x.forms).length, 0, x.label);
    assert.ok(x.forms.every((f) => /^[а-яё ]+$/.test(f)));
  }
  for (const [n, w, i, v] of [
    [2, "студент", 3, "двух студентов"],
    [21, "студент", 3, "двадцать одного студента"],
    [22, "студент", 3, "двадцать два студента"],
    [1, "окно", 0, "одно окно"],
    [1005, "книга", 3, "одну тысячу пять книг"],
    [9040, "рубль", 2, "девяти тысячам сорока рублям"],
    [2050, "метр", 4, "двумя тысячами пятьюдесятью метрами"],
    [800, "письмо", 4, "восемьюстами письмами"],
    ["полтора", "тонна", 0, "полторы тонны"],
    ["2/3", "литр", 2, "двум третьим литра"],
  ])
    assert.equal(make(n, w).forms[i], v);
});
test("Нормализация", () => {
  assert.ok(valid("  О ТРЕХ-  метрах ", "трёх метрах", 5));
  assert.ok(!valid("пять метр", "пять метров", 0));
  assert.ok(!valid("тысяч рублей", "пять тысяч рублей", 1));
  assert.ok(!valid("три мётра", "три метра", 0));
});
test("Полнота и варианты", () => {
  assert.equal(new Set(sentences.map((x) => x.raw)).size, 191);
  assert.equal(sentences.filter((x) => x.options).length, 24);
  assert.ok(sentences.some((x) => x.raw.includes("Эти события")));
  for (const row of sentences) {
    const ts = tokens(row),
      picks = {};
    if (row.options)
      assert.ok(
        ts.some(
          (t) =>
            t.w ===
            row.options[row.correct].replace("ó", "о").replace("á", "а"),
        ),
      );
    for (const t of ts) {
      if ([...t.w].filter(vowel).length < 2) {
        assert.ok(!t.entry);
        continue;
      }
      assert.ok(t.entry?.checked && t.entry.refs.length, t.w);
      for (const j of t.positions) assert.ok(vowel(t.w[j]), t.w);
      picks[t.i] = t.positions[0];
    }
    assert.deepEqual(stress(row, picks, row.correct), []);
    assert.equal(
      stress(row, {}, null).length,
      Object.keys(picks).length + Number(!!row.options),
    );
  }
  for (const [context, answer] of [
    ["танцовщица", "се́ла"],
    ["До села", "села́"],
    ["колбасой", "языко́вой"],
    ["барьер", "языково́й"],
    ["С горя", "за́пил"],
  ])
    assert.ok(
      tokens(sentences.find((s) => s.raw.includes(context))).some((t) =>
        t.entry?.forms.includes(answer),
      ),
    );
});
test("Серия и перенос", () => {
  const db = fresh(),
    pool = bank.slice(0, 20),
    id = pool[0].id;
  record(db, id, []);
  assert.equal(db.items[id].streak, 1);
  record(db, id, [{ key: "Р", got: "а", answer: "б" }]);
  assert.equal(db.items[id].streak, 0);
  assert.ok(db.items[id].wrong);
  for (let i = 1; i <= 3; i++) {
    const other = pick(pool, db, [id]);
    assert.notEqual(other.id, id);
    record(db, other.id, []);
    record(db, id, []);
    assert.equal(db.items[id].streak, i);
  }
  assert.equal(pick([pool[0]], db), undefined);
  assert.deepEqual(
    restore(JSON.stringify(db), new Set(pool.map((t) => t.id))),
    db,
  );
  assert.throws(() => restore("{}", new Set()));
  assert.ok(
    new Set(Array.from({ length: 30 }, () => pick(pool, fresh()).id)).size > 1,
  );
});
