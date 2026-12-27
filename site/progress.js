export const fresh = () => ({
  version: 1,
  items: {},
  history: [],
  tickets: [],
});
export function record(db, id, errors, date = Date.now()) {
  const streak = errors.length
    ? 0
    : Math.min(3, (db.items[id]?.streak || 0) + 1);
  db.items[id] = {
    streak,
    date,
    mastered: streak === 3,
    wrong: !!errors.length,
  };
  db.history.push({ id, date, count: errors.length, errors });
}
export function restore(s, ids) {
  const raw = JSON.parse(s),
    db = fresh();
  if (
    raw.version !== 1 ||
    !Array.isArray(raw.history) ||
    !Array.isArray(raw.tickets)
  )
    throw Error();
  for (const { id, date, errors } of raw.history) {
    if (
      !ids.has(id) ||
      !Number.isFinite(date) ||
      !Array.isArray(errors) ||
      errors.some(
        (e) => !["key", "got", "answer"].every((k) => typeof e[k] === "string"),
      )
    )
      throw Error();
    record(db, id, errors, date);
  }
  db.tickets = raw.tickets.filter(
    (t) => typeof t === "string" && t.split("|").every((id) => ids.has(id)),
  );
  return db;
}
export function pick(pool, db, avoid = [], rng = Math.random) {
  const open = pool.filter((x) => !db.items[x.id]?.mastered);
  const recent = db.history.slice(-8).map((x) => x.id);
  for (const skip of [[...recent, ...avoid], avoid, []]) {
    const available = open.filter((x) => !skip.includes(x.id));
    if (!available.length) continue;
    const group = available.filter((x) => db.items[x.id]);
    const list = group.length && rng() < 0.55 ? group : available;
    let score = -1,
      best;
    for (const x of list) {
      const state = db.items[x.id];
      const weight = state
        ? (state.wrong ? 6 : 1) *
          (1 + Math.min(4, (Date.now() - state.date) / 86400000))
        : 1;
      const value = rng() ** (1 / weight);
      if (value > score) {
        best = x;
        score = value;
      }
    }
    return best;
  }
}
