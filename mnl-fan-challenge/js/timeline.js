import { randomize } from "./engine.js";

export const levels = {
  mixed: "ทุกระดับ",
  easy: "ง่าย",
  medium: "ปานกลาง",
  hard: "ยาก",
};

export function questionPool(bank, level) {
  return level === "mixed"
    ? bank
    : bank.filter((question) => question.level === level);
}

export function scoreOrder(answer, submission) {
  return answer.reduce(
    (total, event, i) => total + Number(submission[i] === event),
    0,
  );
}

function beginQuestion(game) {
  const ordered = game.questions[game.index].events.map((event) => event.id);
  game.choices = randomize(ordered);
  if (game.choices.every((id, i) => id === ordered[i])) {
    game.choices.push(game.choices.shift());
  }
  game.player = 0;
  game.selection = [];
  game.submissions = [];
  game.phase = game.names.length === 1 ? "answering" : "handoff";
}

export function createTimelineGame(bank, level, count, names) {
  const pool = questionPool(bank, level);
  if (
    !Object.hasOwn(levels, level) ||
    ![5, 10, 20].includes(count) ||
    count > pool.length ||
    names.length < 1 ||
    names.length > 4
  ) {
    throw new Error("การตั้งค่าเกมไม่ถูกต้อง");
  }
  // Cycle through the films so shorter games cover a wider part of the bank.
  const byFilm = new Map();
  for (const question of randomize(pool)) {
    if (!byFilm.has(question.filmId)) byFilm.set(question.filmId, []);
    byFilm.get(question.filmId).push(question);
  }
  const questions = [];
  while (questions.length < count) {
    for (const filmQuestions of byFilm.values()) {
      if (filmQuestions.length) questions.push(filmQuestions.shift());
      if (questions.length === count) break;
    }
  }
  const game = {
    questions,
    names: names.map((name, i) => name.trim() || `ผู้เล่น ${i + 1}`),
    scores: names.map(() => 0),
    index: 0,
  };
  beginQuestion(game);
  return game;
}

export function changeTimeline(game, action, id) {
  if (game.phase === "handoff" && action === "ready") {
    game.phase = "answering";
  } else if (game.phase === "answering") {
    if (
      action === "pick" &&
      game.choices.includes(id) &&
      !game.selection.includes(id)
    ) {
      game.selection.push(id);
    }
    if (action === "undo") game.selection.pop();
    if (action === "reset") game.selection = [];
    if (action !== "confirm" || game.selection.length !== 5) return;
    game.submissions.push(game.selection);
    game.selection = [];
    if (game.submissions.length < game.names.length) {
      game.player++;
      game.phase = "handoff";
      return;
    }
    const answer = game.questions[game.index].events.map((event) => event.id);
    game.roundScores = game.submissions.map((submission) =>
      scoreOrder(answer, submission),
    );
    game.scores = game.scores.map((score, i) => score + game.roundScores[i]);
    game.phase = "reveal";
  } else if (game.phase === "reveal" && action === "next") {
    if (game.index + 1 === game.questions.length) game.phase = "finished";
    else {
      game.index++;
      beginQuestion(game);
    }
  }
}

export function timelineStandings(game) {
  const sorted = game.names
    .map((name, i) => ({ name, score: game.scores[i] }))
    .sort((a, b) => b.score - a.score);
  return sorted.map((row) => ({
    ...row,
    place: sorted.findIndex((other) => other.score === row.score) + 1,
  }));
}
