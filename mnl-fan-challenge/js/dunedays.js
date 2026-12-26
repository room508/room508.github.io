import { cluePoints, randomize } from "./engine.js";

export const roundTitles = ["Trivia", "Guess the Character", "Timeline"];

export function startDunedays(deck, names) {
  return startHostedGame([deck.trivia, deck.characters, deck.timelines], names);
}

export function startHostedGame(rounds, names) {
  if (names.length < 1 || names.length > 4) {
    throw new Error("เลือกผู้เล่น 1–4 คน");
  }
  const game = {
    rounds,
    round: 0,
    index: 0,
    players: names.map((name, i) => name.trim() || `ผู้เล่น ${i + 1}`),
    scores: names.map(() => 0),
    finished: false,
  };
  resetItem(game);
  return game;
}

export function currentItem(game) {
  return game.rounds[game.round][game.index];
}

function resetItem(game) {
  game.revealed = false;
  game.awards = new Set();
  game.opened = new Set();
  game.order = [];
  if (game.round !== 2) return;
  const events = currentItem(game).events;
  game.order = randomize(events);
  if (game.order.every((event, i) => event === events[i])) {
    game.order.push(game.order.shift());
  }
}

export function itemPoints(game) {
  if (game.round === 1) return cluePoints(game.opened.size);
  return game.round === 2 ? 5 : 1;
}

export function openClue(game, index) {
  if (game.finished || game.revealed || game.round !== 1) return;
  if (
    Number.isInteger(index) &&
    index >= 0 &&
    index < currentItem(game).clues.length
  ) {
    game.opened.add(index);
  }
}

export function moveEvent(game, index, direction) {
  if (game.finished || game.revealed || game.round !== 2) return index;
  if (direction !== -1 && direction !== 1) return index;
  const destination = index + direction;
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= game.order.length ||
    destination < 0 ||
    destination >= game.order.length
  )
    return index;
  [game.order[index], game.order[destination]] = [
    game.order[destination],
    game.order[index],
  ];
  return destination;
}

export function toggleAward(game, index) {
  if (
    !game.revealed ||
    game.finished ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= game.players.length
  )
    return;
  if (!game.awards.delete(index)) game.awards.add(index);
}

export function advanceDunedays(game) {
  if (!game.revealed || game.finished) return;
  for (const index of game.awards) game.scores[index] += itemPoints(game);
  if (game.index + 1 < game.rounds[game.round].length) {
    game.index++;
  } else if (game.round + 1 < game.rounds.length) {
    game.round++;
    game.index = 0;
  } else {
    game.finished = true;
    return;
  }
  resetItem(game);
}

export function standings(game) {
  return game.players
    .map((name, index) => ({ name, score: game.scores[index] }))
    .sort((a, b) => b.score - a.score)
    .map((player, _, sorted) => ({
      ...player,
      place: sorted.findIndex((entry) => entry.score === player.score) + 1,
    }));
}
