import { nouns, units, simple, ord, thousand } from "./lexicon.js";
const cases = [0, 1, 2, 3, 4, 5];
function part(n, c, g) {
  if (n === 1) n = g;
  if (n === 2 && g === "ж" && (!c || c === 3)) return "две";
  if (simple[n]) {
    const a = simple[n].split(" ");
    return a.length === 2 ? a[+(c !== 0 && c !== 3)] : a[c];
  }
  const h = n >= 200,
    k = n / (h ? 100 : 10);
  if (!c || c === 3)
    return h
      ? k === 2
        ? "двести"
        : part(k, 0) + (k < 5 ? "ста" : "сот")
      : part(k, 0) + "десят";
  return (
    part(k, c) +
    (h
      ? ["", "сот", "стам", "", "стами", "стах"][c]
      : c === 4
        ? "десятью"
        : "десяти")
  );
}
function group(n, c, a) {
  const g = a[0],
    anim = ["студент", "ученица"].includes(a[1]);
  const original = c;
  const last = n % 100 >= 11 && n % 100 <= 19 ? 0 : n % 10;
  const one = last === 1,
    few = last >= 2 && last <= 4;
  if (anim && c === 3 && ((one && g === "м") || (few && n < 5))) c = 1;
  const r = n % 100;
  const chunks = [n - r, ...(r < 20 ? [r] : [r - (r % 10), r % 10])].filter(
    Boolean,
  );
  const noun = one ? a[c + 1] : !c || c === 3 ? a[few ? 2 : 8] : a[c + 7];
  return [
    chunks.map((x) => part(x, x !== 1 && one ? original : c, g)).join(" "),
    noun,
  ];
}
function fraction(n, d, c) {
  const suff =
    d === 3
      ? n === 1
        ? "я ей ей ю ей ей"
        : "их их им их ими их"
      : n === 1
        ? "ая ой ой ую ой ой"
        : "ых ых ым ых ыми ых";
  return part(n, c, "ж") + " " + ord[d] + suff.split(" ")[c];
}
export function make(key, name) {
  const a = nouns[name].split(" "),
    g = a[0],
    id = "n" + key + "-" + name;
  const forms = cases.map((c) => {
    if (typeof key === "number") {
      const t = Math.floor(key / 1000),
        r = key % 1000;
      const prefix = t ? group(t, c, thousand).join(" ") : "";
      return [prefix, ...(r ? group(r, c, a) : ["", a[8]])]
        .filter(Boolean)
        .join(" ");
    }
    if (key.includes("/"))
      return fraction(...key.split("/").map(Number), c) + " " + a[2];
    const both = key === "оба",
      k =
        g === "ж" ? (both ? "обе" : key === "полтора" ? "полторы" : key) : key;
    if (c === 3 && both && a[10] === a[8]) c = 1;
    return (
      part(k, c) + " " + a[!c || c === 3 ? (k === "полтораста" ? 8 : 2) : 7 + c]
    );
  });
  const label =
    typeof key === "number"
      ? key + " " + forms[0].split(" ").at(-1)
      : key.includes("/")
        ? key + " " + a[2]
        : forms[0];
  return { id, label, forms, key };
}
export const numbers = [
  ...new Set([
    ...Array.from({ length: 100 }, (_, i) => i + 1),
    ...Array.from({ length: 9 }, (_, i) => (i + 1) * 100),
    101,
    112,
    225,
    314,
    437,
    581,
    689,
    756,
    834,
    999,
    1000,
    1001,
    1005,
    1012,
    1021,
    1100,
    1254,
    2000,
    2050,
    2304,
    3000,
    4001,
    5000,
    5756,
    6789,
    7040,
    8008,
    9040,
    9999,
    10000,
    11023,
    21001,
    23456,
    100005,
    234567,
    999999,
  ]),
];
export function* generate() {
  for (const name in nouns) {
    for (const n of [...numbers, "оба"]) yield make(n, name);
    if (units.includes(name)) {
      yield make("полтора", name);
      yield make("полтораста", name);
      for (let d = 2; d <= 10; d++)
        for (let n = 1; n < d; n++) yield make(n + "/" + d, name);
    }
  }
}
export const bank = [...generate()];
