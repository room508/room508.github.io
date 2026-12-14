import test from "node:test";
import assert from "node:assert/strict";
import bank from "../data/marvel-timeline.json" with { type: "json" };
import episodes from "../data/episodes.json" with { type: "json" };
import {
  createTimelineGame,
  changeTimeline,
  scoreOrder,
  timelineStandings,
} from "../js/timeline.js";

test("EP02 bank has 50 distinct sourced questions with five chronologically ordered events", () => {
  const ep = episodes.find((ep) => ep.id === "EP02");
  assert.equal(ep.deck, "marvel-timeline");
  assert.equal(ep.locked, false);
  assert.equal(bank.length, 50);
  assert.deepEqual(
    ["easy", "medium", "hard"].map(
      (level) => bank.filter((q) => q.level === level).length,
    ),
    [15, 20, 15],
  );
  assert.equal(new Set(bank.map((q) => q.id)).size, 50);
  assert.equal(
    new Set(
      bank.map((q) =>
        q.events
          .map((event) => event.id)
          .sort()
          .join("|"),
      ),
    ).size,
    50,
  );
  for (const question of bank) {
    assert.equal(question.events.length, 5, question.id);
    const ids = question.events.map((event) => event.id);
    assert.equal(new Set(ids).size, 5, question.id);
    assert.deepEqual(ids, [...ids].sort(), question.id);
    assert.ok(question.title.trim() && question.explanation.trim());
    assert.ok(
      question.events.every((event) => event.film.trim() && event.text.trim()),
    );
    const hosts = new Set(
      question.sources.map(({ url }) => new URL(url).hostname),
    );
    assert.deepEqual(
      hosts,
      new Set(["www.springfieldspringfield.co.uk", "en.wikipedia.org"]),
    );
  }
});

function permutations(items) {
  if (items.length === 0) return [[]];
  return items.flatMap((item, i) =>
    permutations(items.filter((_, j) => i !== j)).map((rest) => [
      item,
      ...rest,
    ]),
  );
}

test("all 120 orders award one point per correct position", () => {
  const answer = ["a", "b", "c", "d", "e"];
  const histogram = Array(6).fill(0);
  for (const order of permutations(answer))
    histogram[scoreOrder(answer, order)]++;
  assert.deepEqual(histogram, [44, 45, 20, 10, 0, 1]);
});

test("turns lock once, hide the draft at handoff, and score ties after everyone submits", () => {
  const game = createTimelineGame(bank, "mixed", 5, ["A", "B"]);
  assert.equal(new Set(game.questions.map((q) => q.filmId)).size, 5);
  assert.equal(game.phase, "handoff");
  for (let round = 0; round < 5; round++) {
    const answer = game.questions[round].events.map((event) => event.id);
    assert.notDeepEqual(game.choices, answer);
    for (let player = 0; player < 2; player++) {
      changeTimeline(game, "ready");
      changeTimeline(game, "confirm");
      assert.equal(game.phase, "answering");
      changeTimeline(game, "pick", answer[0]);
      changeTimeline(game, "pick", answer[0]);
      assert.equal(game.selection.length, 1);
      changeTimeline(game, "undo");
      assert.equal(game.selection.length, 0);
      changeTimeline(game, "pick", answer[0]);
      changeTimeline(game, "reset");
      assert.equal(game.selection.length, 0);
      for (const id of answer) changeTimeline(game, "pick", id);
      changeTimeline(game, "confirm");
      assert.deepEqual(game.selection, []);
      changeTimeline(game, "confirm");
      if (player === 0) assert.equal(game.phase, "handoff");
    }
    assert.equal(game.phase, "reveal");
    assert.deepEqual(game.roundScores, [5, 5]);
    changeTimeline(game, "next");
  }
  assert.equal(game.phase, "finished");
  assert.deepEqual(timelineStandings(game), [
    { name: "A", score: 25, place: 1 },
    { name: "B", score: 25, place: 1 },
  ]);
  assert.throws(() => createTimelineGame(bank, "easy", 20, ["A"]));
  assert.equal(
    createTimelineGame(bank, "medium", 20, ["A"]).phase,
    "answering",
  );
});
