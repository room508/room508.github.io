import test from "node:test";
import assert from "node:assert/strict";
import { startGame, gameAction } from "../js/engine.js";
import questions from "../data/questions.json" with { type: "json" };
import modes from "../data/modes.json" with { type: "json" };
import demo from "../data/demo.json" with { type: "json" };
const players = ["A", "B", "C", "D"];
function quick(q) {
  return startGame({ questions: [q], modes }, players, "THE_MIX", "", 1);
}
function act(s, action, value) {
  return gameAction(s.id, s.revision, action, value);
}
test("all catalog answers accepted verbatim", () => {
  for (const q of questions)
    assert.ok(act(quick(q), "guess", q.answer).correct, q.id);
});
test("Thai, English, aliases, numeric titles and incorrect guesses", () => {
  for (const [answer, guess, expected] of [
    ["ก้านกล้วย", "ก้าน กล้วย!", true],
    ["The Batman", "THE-batman", true],
    ["The Batman", "แบทแมน", true],
    ["The Batman (2022)", "2022", false],
    ["The Batman", "Batman", false],
    ["The Batman", "!!!", false],
    ...["1917", "2012", "1899"].map((n) => [n, n, true]),
  ]) {
    const q = { ...questions[0], answer, aliases: "Bruce Wayne|แบทแมน" };
    const result = act(quick(q), "guess", guess);
    assert.equal(result.correct, expected, guess);
    assert.equal(result.scores[0], expected ? 5 : 0);
  }
});
test("clue deductions, hidden answers, duplicate clicks and stale actions", () => {
  for (const [count, points] of [5, 5, 4, 3, 2, 1].entries()) {
    const q = questions[0];
    let s = quick(q);
    for (let i = 0; i < count; i++) {
      const before = s;
      s = act(s, "clue", i);
      assert.deepEqual(act(s, "clue", i), s);
      assert.deepEqual(act(before, "reveal"), s);
    }
    assert.equal(s.points, points);
    assert.equal(s.clues.filter(Boolean).length, count);
    assert.equal(s.answer, undefined);
    s = act(s, "guess", q.answer);
    assert.equal(s.scores[0], points);
    assert.deepEqual(act(s, "guess", q.answer), s);
  }
});
test("every mode draws each eligible answer group once", () => {
  const rows = new Map(questions.map((q) => [JSON.stringify(q.clues), q]));
  for (const mode of modes) {
    let s = startGame({ questions, modes }, players, mode.code, "", mode.count);
    assert.equal(s.total, mode.groups);
    const seen = new Set();
    for (let i = 0; i < s.total; i++) {
      s = act(s, "reveal");
      const q = rows.get(JSON.stringify(s.clues));
      assert.ok(mode.code === "THE_MIX" || q.tags.includes(mode.code));
      assert.ok(!seen.has(q.group), q.id);
      seen.add(q.group);
      s = act(s, "next");
    }
    assert.ok(s.finished);
    assert.equal(s.scores[0], 0);
  }
});
test("Demo puts chosen category first and supports reversing a judgement", () => {
  for (const q of demo) {
    let s = startGame({ demo }, players, "DEMO", q.category);
    assert.equal(s.category, q.category);
    s = act(s, "reveal");
    s = act(s, "judge", 2);
    assert.deepEqual(s.scores, [0, 0, 5, 0]);
    assert.deepEqual(act(s, "judge", 2).scores, [0, 0, 0, 0]);
  }
});
