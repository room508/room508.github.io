import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
function load(name) {
  const rows = JSON.parse(
    readFileSync(new URL("../data/" + name + ".json", import.meta.url), "utf8"),
  );
  assert.ok(Array.isArray(rows) && rows.length, name);
  return rows;
}
const questions = load("questions"),
  demo = load("demo"),
  modes = load("modes"),
  episodes = load("episodes");
function required(value, label) {
  assert.ok(typeof value === "string" && value.trim(), label);
}
function unique(values) {
  const seen = new Set();
  for (const value of values) {
    required(value, "missing identifier");
    assert.ok(!seen.has(value.trim()), "Duplicate: " + value);
    seen.add(value.trim());
  }
}
test("question IDs, answers and five clues", () => {
  const rows = [...questions, ...demo];
  unique(rows.map((q) => q.id));
  for (const q of rows) {
    for (const key of ["question", "answer", "category"])
      required(q[key], q.id + " " + key);
    assert.ok(Array.isArray(q.clues) && q.clues.length === 5, q.id);
    for (const clue of q.clues) required(clue, q.id + " blank clue");
  }
});
test("categories and mode membership match catalog totals", () => {
  unique(modes.map((m) => m.code));
  assert.ok(modes.some((m) => m.code === "THE_MIX"));
  for (const q of questions) {
    required(q.group, q.id);
    assert.ok(["ภาพยนตร์", "ตัวละคร", "ซีรีส์"].includes(q.category), q.id);
    assert.ok(Array.isArray(q.tags) && q.tags.length, q.id);
    for (const tag of q.tags)
      assert.ok(
        modes.some((m) => m.code === tag),
        q.id + " " + tag,
      );
  }
  for (const m of modes) {
    const rows = questions.filter(
      (q) => m.code === "THE_MIX" || q.tags.includes(m.code),
    );
    assert.equal(rows.length, m.count, m.code);
    assert.equal(new Set(rows.map((q) => q.group)).size, m.groups, m.code);
  }
});
test("episode menu, playable Demo categories and rules", () => {
  unique(episodes.map((e) => e.id));
  for (const e of episodes) {
    required(e.title, e.id);
    assert.equal(typeof e.locked, "boolean");
    assert.equal(e.demo, e.id === "DEMO");
    assert.ok(
      e.locked || e.demo || ["dunedays", "marvel-timeline", "hp01"].includes(e.deck),
      e.id + " has no playable deck",
    );
  }
  assert.ok(episodes.some((e) => e.demo && !e.locked));
  assert.deepEqual(
    new Set(demo.map((q) => q.category)),
    new Set(["CHARACTER", "SPECIAL ITEM", "LOCATION"]),
  );
  for (const rule of load("rules")) required(rule, "blank rule");
});
test("review repeated clue sets and answers across groups", () => {
  const groups = new Map(),
    clues = new Map();
  const key = (s) =>
    s
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\s\p{P}\p{S}]/gu, "");
  for (const q of [...questions, ...demo]) {
    const fingerprint = JSON.stringify(q.clues.map(key).sort());
    if (clues.has(fingerprint))
      console.warn("Repeated clue set", clues.get(fingerprint), q.id);
    clues.set(fingerprint, q.id);
    if (!q.group) continue;
    const answer = key(q.answer);
    if (!groups.has(answer)) groups.set(answer, []);
    groups.get(answer).push(q);
  }
  for (const rows of groups.values())
    if (new Set(rows.map((q) => q.group)).size > 1)
      console.warn(
        "Review shared answer:",
        rows[0].answer,
        rows.map((q) => q.id).join(", "),
      );
});
