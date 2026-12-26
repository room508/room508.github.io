import test from "node:test";
import assert from "node:assert/strict";
import bank from "../data/hp01.json" with { type: "json" };
import episodes from "../data/episodes.json" with { type: "json" };
import { startHP01 } from "../js/hp01.js";
import { choiceBoard } from "../js/hp01-ui.js";
import {
  advanceDunedays as next, currentItem, itemPoints, openClue,
  standings, toggleAward,
} from "../js/dunedays.js";

test("EP03 has an unlocked, complete Thai question bank", () => {
  const ep = episodes.find((e) => e.id === "EP03");
  assert.equal(ep.deck, "hp01");
  assert.equal(ep.locked, false);
  const questions = bank.Questions;
  assert.equal(questions.length, 142);
  for (const key of ["Question_ID", "Answer_Group_ID"]) {
    assert.equal(new Set(questions.map((q) => q[key])).size, 142);
  }
  assert.equal(questions.filter((q) => q.Mode === "MCQ").length, 100);
  for (const q of questions) {
    assert.equal(q.Status, "ACTIVE");
    for (const key of ["Question_ID", "Answer_Group_ID", "Question_Text", "Answer", "Answer_Explanation"]) {
      assert.ok(q[key]?.trim(), q.Question_ID + " " + key);
    }
    if (q.Mode === "MCQ") {
      assert.equal(q.Choices.length, 4);
      assert.ok(q.Choices.every((choice) => choice.trim()));
      assert.ok(Number.isInteger(q.Answer_Index));
      assert.equal(q.Choices[q.Answer_Index], q.Answer);
    } else {
      assert.equal(q.Mode, "HINT");
      for (let i = 1; i <= 5; i++) assert.ok(q["Hint_" + i].trim());
    }
  }
});

test("each start samples fresh rounds without changing the original bank", (t) => {
  const original = structuredClone(bank);
  const rng = t.mock.method(Math, "random", () => 0);
  const first = startHP01(bank, ["A"]);
  rng.mock.mockImplementation(() => 0.99);
  const second = startHP01(bank, ["A"]);
  assert.deepEqual(bank, original);
  for (const game of [first, second]) {
    const [mcq, hints] = game.rounds;
    assert.equal(mcq.length, 20);
    assert.equal(hints.length, 4);
    assert.equal(new Set(game.rounds.flat().map((q) => q.id)).size, 24);
    assert.ok(hints.every((q) => q.clues.length === 5));
    for (const item of mcq) {
      assert.doesNotMatch(choiceBoard(item, false), /correct/);
      assert.match(choiceBoard(item, true), /class="rule correct"/);
      assert.equal(item.choices[item.correct], item.answer);
    }
  }
  assert.notDeepEqual(first.rounds[0], second.rounds[0]);
  assert.notDeepEqual(first.rounds[1], second.rounds[1]);
});

test("two winners can tie at 40 and advancing twice never doubles awards", () => {
  const game = startHP01(bank, ["A", "B", "C"]);
  for (let i = 0; i < 24; i++) {
    assert.equal(game.round, i < 20 ? 0 : 1);
    if (i >= 20) openClue(game, 4);
    game.revealed = true;
    toggleAward(game, 0);
    toggleAward(game, 2);
    next(game);
    next(game);
  }
  assert.equal(game.finished, true);
  assert.deepEqual(game.scores, [40, 0, 40]);
  assert.deepEqual(standings(game).map((p) => p.place), [1, 1, 3]);
});

test("unawarded MCQs, free clue order and frozen reveal score", () => {
  const game = startHP01(bank, ["A"]);
  for (let i = 0; i < 20; i++) {
    game.revealed = true;
    next(game);
  }
  assert.equal(game.index, 0);
  assert.ok(currentItem(game).clues);
  for (const [i, card] of [4, 1, 0, 3, 2].entries()) {
    openClue(game, card);
    openClue(game, card);
    assert.equal(itemPoints(game), 5 - i);
  }
  game.revealed = true;
  next(game);
  openClue(game, 3);
  game.revealed = true;
  openClue(game, 2);
  toggleAward(game, 0);
  next(game);
  assert.deepEqual(game.scores, [5]);
});
