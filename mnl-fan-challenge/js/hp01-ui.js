import { startHP01 } from "./hp01.js";
import { escapeHtml as e } from "./ui.js";

export const hp01 = {
  id: "EP03",
  screen: "hp01",
  title: "Harry Potter Vol. 1",
  description: "ศิลาอาถรรพ์ · เลือกตอบ 20 ข้อ · ทายจากคำใบ้ 4 ข้อ",
  titles: ["Multiple Choice", "Guess from Clues"],
  start: startHP01,
};

export function choiceBoard(item, revealed) {
  return `<h1 class="question">${e(item.question)}</h1>
    <ol class="hp-choices">${item.choices.map((choice, i) =>
      `<li class="rule ${revealed && i === item.correct ? "correct" : ""}">
        <b>${"ABCD"[i]}</b><span>${e(choice)}</span>
      </li>`).join("")}</ol>`;
}
