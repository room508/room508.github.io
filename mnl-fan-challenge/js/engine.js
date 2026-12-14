import { historySave } from "./storage.js";
let gameState;
function normalize(v) {
  return String(v)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, "");
}
function matches(q, guess) {
  const a = q.answer,
    aliases = q.aliases || "";
  const exact = normalize(guess);
  if (exact && exact === normalize(a)) return true;
  const variants = [
    a,
    ...a.split("/"),
    a.replace(/\s*\(.*\)\s*$/, "").trim(),
    ...a.matchAll(/\(([^()]*)\)/g),
  ]
    .map((x) => (typeof x === "string" ? x : x[1]))
    .filter((x) => !/^\d{4}$/.test(x.trim()));
  for (const x of aliases.split(/[|;·\n]/)) variants.push(x, ...x.split("/"));
  const n = normalize(guess);
  return !!n && variants.some((v) => normalize(v) === n);
}
export function randomize(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function cluePoints(openedCount) {
  return Math.max(1, 6 - Math.max(1, openedCount));
}
function publicState(s) {
  let result = {
    id: s.id,
    revision: s.revision,
    mode: s.mode,
    index: s.index,
    total: s.deck.length,
    scores: [...s.scores],
    finished: s.finished,
    players: s.players,
  };
  if (s.finished) return result;
  const q = s.deck[s.index];
  Object.assign(result, {
    category: q.category,
    question: q.question,
    opened: [...s.opened],
    clues: q.clues.map((v, i) =>
      s.revealed || s.opened.includes(i) ? v : null,
    ),
    revealed: s.revealed,
    points: s.revealed ? s.earned : cluePoints(s.opened.length),
    judged: [...s.judged],
  });
  if (s.revealed)
    Object.assign(result, {
      answer: q.answer,
      explanation: q.explanation,
      image: q.image,
      reference: q.reference,
      correct: s.correct,
    });
  return result;
}
export function startGame(db, players, mode, category, roundCount) {
  let deck;
  if (mode === "DEMO") {
    deck = [...db.demo].sort(
      (a, b) =>
        Number(b.category === category) - Number(a.category === category),
    );
  } else {
    if (!db.modes.some((m) => m.code === mode)) throw Error("Unknown mode");
    const seen = new Set();
    deck = randomize(
      db.questions.filter((q) => mode === "THE_MIX" || q.tags.includes(mode)),
    )
      .filter((q) => {
        if (seen.has(q.group)) return false;
        seen.add(q.group);
        return true;
      })
      .slice(0, roundCount);
  }
  if (!deck.length) throw Error("No questions");
  gameState = {
    id: String(Date.now()),
    revision: 0,
    mode,
    deck,
    index: 0,
    opened: [],
    revealed: false,
    earned: 0,
    correct: false,
    judged: [],
    scores: mode === "DEMO" ? [0, 0, 0, 0] : [0],
    players: [...players],
    finished: false,
  };
  return publicState(gameState);
}
export function gameAction(id, revision, action, value) {
  const s = gameState;
  if (!s || s.id !== id || s.revision !== revision || s.finished)
    return publicState(s);
  const q = s.deck[s.index];
  if (
    action === "clue" &&
    !s.revealed &&
    Number.isInteger(value) &&
    value >= 0 &&
    value < 5 &&
    !s.opened.includes(value)
  )
    s.opened.push(value);
  else if (
    action === "guess" &&
    !s.revealed &&
    s.mode !== "DEMO" &&
    typeof value === "string" &&
    value.trim()
  ) {
    s.earned = cluePoints(s.opened.length);
    s.correct = matches(q, value);
    s.revealed = true;
    if (s.correct) s.scores[0] += s.earned;
  } else if (action === "reveal" && !s.revealed) {
    s.earned = cluePoints(s.opened.length);
    s.revealed = true;
  } else if (
    action === "judge" &&
    s.revealed &&
    s.mode === "DEMO" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value < 4
  ) {
    if (s.judged.includes(value)) {
      s.judged = s.judged.filter((i) => i !== value);
      s.scores[value] -= s.earned;
    } else {
      s.judged.push(value);
      s.scores[value] += s.earned;
    }
  } else if (action === "next" && s.revealed) {
    s.index++;
    if (s.index === s.deck.length) {
      s.finished = true;
      if (s.mode !== "DEMO") historySave(s);
    } else
      Object.assign(s, {
        opened: [],
        revealed: false,
        earned: 0,
        correct: false,
        judged: [],
      });
  } else return publicState(s);
  s.revision++;
  return publicState(s);
}
