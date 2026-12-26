import { randomize } from "./engine.js";
import { startHostedGame } from "./dunedays.js?v=ep03";

export function startHP01(bank, names) {
  const active = bank.Questions.filter((q) => q.Status === "ACTIVE");
  function draw(mode, count) {
    const pool = active.filter((q) => q.Mode === mode);
    if (pool.length < count) throw new Error("จำนวนคำถามไม่เพียงพอ");
    return randomize(pool).slice(0, count).map((q) => ({
      id: q.Question_ID,
      question: q.Question_Text,
      franchise: "บทที่ " + q.Chapter,
      answer: q.Answer,
      explanation: q.Answer_Explanation,
      ...(mode === "MCQ"
        ? { choices: q.Choices, correct: q.Answer_Index }
        : { clues: [q.Hint_1, q.Hint_2, q.Hint_3, q.Hint_4, q.Hint_5] }),
    }));
  }
  return startHostedGame([draw("MCQ", 20), draw("HINT", 4)], names);
}
