import test from "node:test";
import assert from "node:assert/strict";
import deck from "../data/dunedays.json" with { type: "json" };
import episodes from "../data/episodes.json" with { type: "json" };
import {
  startDunedays,
  currentItem,
  itemPoints,
  advanceDunedays,
  moveEvent,
  openClue,
  standings,
  toggleAward,
} from "../js/dunedays.js";

test("EP01 has two franchises in each imported round", () => {
  assert.deepEqual(
    episodes.find((ep) => ep.id === "EP01"),
    {
      id: "EP01",
      title: "Dunedays",
      deck: "dunedays",
      locked: false,
      demo: false,
    },
  );
  for (const franchise of ["Dune", "Doomsday"]) {
    const trivia = deck.trivia.filter((row) => row.franchise === franchise);
    const characters = deck.characters.filter(
      (row) => row.franchise === franchise,
    );
    const timelines = deck.timelines.filter(
      (row) => row.franchise === franchise,
    );
    assert.equal(trivia.length, 10);
    for (const row of trivia)
      assert.ok(row.question.trim() && row.answer.trim());
    assert.equal(characters.length, 2);
    for (const row of characters) {
      assert.ok(row.answer.trim());
      assert.equal(row.clues.length, 5);
      assert.ok(row.clues.every((clue) => clue.trim()));
    }
    assert.equal(timelines.length, 1);
    assert.equal(timelines[0].events.length, 10);
    assert.equal(new Set(timelines[0].events).size, 10);
    assert.ok(timelines[0].events.every((event) => event.trim()));
  }
  assert.deepEqual(
    [deck.trivia.length, deck.characters.length, deck.timelines.length],
    [20, 4, 2],
  );
});

test("Dunedays settles manual awards once and ranks ties across all rounds", () => {
  const game = startDunedays(deck, ["A", "B", ""]);
  assert.deepEqual(game.players, ["A", "B", "ผู้เล่น 3"]);
  assert.throws(() => startDunedays(deck, []));
  advanceDunedays(game);
  toggleAward(game, 1);
  assert.equal(game.index, 0);
  assert.equal(game.awards.size, 0);

  for (const round of [0, 1, 2]) {
    assert.equal(game.round, round);
    for (let i = 0; i < game.rounds[round].length; i++) {
      assert.equal(game.index, i);
      if (round === 1) {
        openClue(game, 0);
        openClue(game, 0);
        openClue(game, 1);
        assert.equal(itemPoints(game), 4);
      } else {
        assert.equal(itemPoints(game), round === 0 ? 1 : 5);
      }
      if (round === 2) {
        const events = [...currentItem(game).events];
        const before = [...game.order];
        assert.notDeepEqual(before, events);
        assert.deepEqual([...before].sort(), [...events].sort());
        assert.equal(moveEvent(game, 0, -1), 0);
        assert.equal(moveEvent(game, 0, 1), 1);
        assert.deepEqual(game.order.slice(0, 2), [before[1], before[0]]);
        assert.deepEqual(currentItem(game).events, events);
      }
      game.revealed = true;
      toggleAward(game, 0);
      toggleAward(game, 1);
      toggleAward(game, 2);
      toggleAward(game, 2);
      assert.equal(game.scores[2], 0);
      advanceDunedays(game);
    }
  }
  assert.ok(game.finished);
  assert.deepEqual(game.scores, [46, 46, 0]);
  advanceDunedays(game);
  assert.deepEqual(
    standings(game).map((row) => row.place),
    [1, 1, 3],
  );
  assert.deepEqual(game.scores, [46, 46, 0]);
});
