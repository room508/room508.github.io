import { escapeHtml as e } from "./ui.js";
import {
  levels,
  questionPool,
  createTimelineGame,
  changeTimeline,
  timelineStandings,
} from "./timeline.js";

const title = "Marvel Timeline";
const button = (label, action, attrs = "") =>
  `<button type="button" data-timeline-action="${action}" ${attrs}>${label}</button>`;

export function createTimelineUI(app, page) {
  let bank;
  let game;
  let settings = {
    level: "mixed",
    count: 5,
    playerCount: 1,
    names: ["", "", "", ""],
  };

  function setup(questions) {
    bank = questions;
    game = undefined;
    page("timeline-setup", title);
    app.innerHTML = `
      <div class="tag">EP02</div><h1>${title}</h1>
      <p>เรียง 5 เหตุการณ์จากก่อนถึงหลังตามเนื้อเรื่อง MCU · ตรงตำแหน่งละ 1 คะแนน</p>
      <form id="timeline-form" class="rule">
        <div class="timeline-fields">
          <label>ระดับ <select name="level">${Object.entries(levels)
            .map(
              ([value, label]) =>
                `<option value="${value}" ${settings.level === value ? "selected" : ""}>${label}</option>`,
            )
            .join("")}</select></label>
          <label>จำนวนข้อ <select name="count"></select></label>
          <label>ผู้เล่น <select name="players">${settings.names
            .map(
              (_, i) =>
                `<option ${settings.playerCount === i + 1 ? "selected" : ""}>${i + 1}</option>`,
            )
            .join("")}</select></label>
        </div>
        <div class="players">${settings.names
          .map(
            (name, i) =>
              `<label>ผู้เล่น ${i + 1}<input name="name${i}" maxlength="40" value="${e(name)}"></label>`,
          )
          .join("")}</div>
        <button type="submit" class="primary">เริ่มเกม</button>
      </form>`;
    const form = app.querySelector("form");
    const { level, count, players } = form.elements;
    function updateCounts(preferred) {
      const available = questionPool(bank, level.value).length;
      count.innerHTML = [5, 10, 20]
        .filter((n) => n <= available)
        .map(
          (n) =>
            `<option ${Number(preferred) === n ? "selected" : ""}>${n}</option>`,
        )
        .join("");
    }
    function updatePlayers() {
      form.querySelectorAll(".players label").forEach((label, i) => {
        label.hidden = i >= Number(players.value);
      });
    }
    updateCounts(settings.count);
    updatePlayers();
    level.onchange = () => updateCounts(count.value);
    players.onchange = updatePlayers;
    form.onsubmit = (event) => {
      event.preventDefault();
      settings = {
        level: level.value,
        count: Number(count.value),
        playerCount: Number(players.value),
        names: settings.names.map((_, i) => form.elements[`name${i}`].value),
      };
      game = createTimelineGame(
        bank,
        settings.level,
        settings.count,
        settings.names.slice(0, settings.playerCount),
      );
      draw();
      app.focus();
    };
  }

  function draw() {
    if (game.phase === "finished") {
      page("timeline-results", title + " / ผลคะแนน");
      const standings = timelineStandings(game);
      app.innerHTML = `<div class="tag">EP02 · ${title}</div><h1>ผลการแข่งขัน</h1>
        <ol class="timeline-results">${standings
          .map(
            ({ name, place, score }) =>
              `<li class="rule row"><span>อันดับ ${place}</span><b>${e(name)}</b><em>${score} / ${game.questions.length * 5} คะแนน</em></li>`,
          )
          .join("")}</ol>
        <div class="actions">${button("เล่นอีกครั้ง", "replay", 'class="primary"')}<button data-action="home">กลับหน้าหลัก</button></div>`;
      return;
    }
    page("timeline-game", title);
    const item = game.questions[game.index];
    const round = `<div class="row"><span class="tag">EP02 · ${title}</span>
      <span>ข้อ ${game.index + 1} / ${game.questions.length} · ${levels[item.level]}</span></div>`;
    if (game.phase === "handoff") {
      const name = game.names[game.player];
      const heading = /^ผู้เล่น(?:\s|$)/u.test(name) ? name : `ผู้เล่น ${name}`;
      app.innerHTML =
        round +
        `<section class="hero timeline-handoff"><h1>${e(heading)}</h1>
        ${button("พร้อมแล้ว", "ready", 'class="primary"')}</section>`;
      return;
    }
    if (game.phase === "reveal") {
      app.innerHTML =
        round +
        `<h1>เฉลย · ${e(item.title)}</h1>
        <ol class="timeline-answer">${item.events.map(({ text, film }) => `<li class="rule"><b>${e(text)}</b><small>${e(film)}</small></li>`).join("")}</ol>
        <p>${e(item.explanation)}</p>
        <details class="rule"><summary>แหล่งอ้างอิง</summary><ul>${item.sources
          .map(
            ({ label, url }) =>
              `<li><a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(label)}</a></li>`,
          )
          .join("")}</ul></details>
        <div class="scores">${game.names
          .map(
            (name, i) =>
              `<div class="score"><b>${e(name)}</b><strong>+${game.roundScores[i]}</strong>
            <small>รวม ${game.scores[i]} คะแนน</small>
            <div aria-label="ผลตามตำแหน่ง">${item.events
              .map(
                (event, position) =>
                  `<span class="${game.submissions[i][position] === event.id ? "timeline-correct" : "timeline-incorrect"}">${position + 1}${game.submissions[i][position] === event.id ? "✓" : "✕"}</span>`,
              )
              .join(" ")}</div></div>`,
          )
          .join("")}</div>
        <div class="actions">${button(game.index + 1 === game.questions.length ? "ดูผลคะแนน" : "ข้อถัดไป", "next", 'class="primary"')}</div>`;
      return;
    }
    const choices = game.choices
      .map((id, i) => {
        const event = item.events.find((entry) => entry.id === id);
        const rank = game.selection.indexOf(id) + 1;
        return button(
          `<span class="n">${String.fromCharCode(65 + i)}</span><span>${e(event.text)}</span>
         ${rank ? `<strong class="timeline-rank" aria-label="ลำดับ ${rank}">${rank}</strong>` : ""}`,
          "pick",
          `class="clue ${rank ? "open" : ""}" data-event-id="${e(id)}" ${rank ? "disabled" : ""}`,
        );
      })
      .join("");
    app.innerHTML =
      round +
      `<h1>${e(item.title)}</h1>
      <p>${e(game.names[game.player])} · แตะเหตุการณ์ตามลำดับจากก่อนถึงหลัง</p>
      <ol class="timeline-slots" aria-label="ลำดับที่เลือก" aria-live="polite">
        ${Array.from({ length: 5 }, (_, i) => {
          const index = game.choices.indexOf(game.selection[i]);
          return `<li><small>${i + 1}</small><b>${index < 0 ? "–" : String.fromCharCode(65 + index)}</b></li>`;
        }).join("")}
      </ol>
      <section class="timeline-choices">${choices}</section>
      <div class="actions">
        ${button("ย้อนหนึ่งตัวเลือก", "undo", game.selection.length ? "" : "disabled")}
        ${button("เริ่มเรียงใหม่", "reset", game.selection.length ? "" : "disabled")}
        ${button("ยืนยันลำดับ", "confirm", `class="primary" ${game.selection.length === 5 ? "" : "disabled"}`)}
      </div>`;
  }

  app.addEventListener("click", (event) => {
    const control = event.target.closest("[data-timeline-action]");
    if (!control || !game) return;
    const action = control.dataset.timelineAction;
    if (action === "replay") {
      setup(bank);
      app.focus();
      return;
    }
    const undoneId = action === "undo" ? game.selection.at(-1) : undefined;
    changeTimeline(game, action, control.dataset.eventId);
    draw();
    if (["pick", "undo", "reset"].includes(action)) {
      const sameAction = app.querySelector(
        `[data-timeline-action="${action}"]:not(:disabled)`,
      );
      if (sameAction) {
        sameAction.focus({ preventScroll: true });
      } else if (action === "pick") {
        app
          .querySelector('[data-timeline-action="confirm"]')
          .focus({ preventScroll: true });
      } else {
        const choices = [
          ...app.querySelectorAll(
            '[data-timeline-action="pick"]:not(:disabled)',
          ),
        ];
        (
          choices.find((choice) => choice.dataset.eventId === undoneId) ??
          choices[0]
        ).focus();
      }
    } else {
      window.scrollTo(0, 0);
      app.focus();
    }
  });
  return { setup };
}
