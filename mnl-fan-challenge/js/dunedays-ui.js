import { escapeHtml as e } from "./ui.js";
import { icon } from "./icons.js";
import {
  startDunedays,
  currentItem,
  roundTitles,
  itemPoints,
  openClue,
  moveEvent,
  toggleAward,
  advanceDunedays,
  standings,
} from "./dunedays.js?v=ep03";
import { choiceBoard } from "./hp01-ui.js";

const dunedays = {
  id: "EP01",
  screen: "dunedays",
  title: "Dunedays",
  description: "3 รอบ · Dune และ Doomsday",
  titles: roundTitles,
  start: startDunedays,
};

export function createHostedUI(app, page) {
  let game, episode;
  let deck;
  let names = ["", "", "", ""];
  let playerCount = 4;

  function setup(episodeDeck, config = dunedays) {
    if (episode !== config) {
      episode = config;
      names = ["", "", "", ""];
      playerCount = 4;
    }
    deck = episodeDeck;
    game = undefined;
    page(episode.screen + "-setup", episode.title);
    app.innerHTML = `
      <div class="tag">${episode.id}</div>
      <h1>${episode.title}</h1>
      <p>${episode.description} · ผู้ดำเนินรายการเป็นผู้ให้คะแนน</p>
      <form class="rule" id="dunedays-setup">
        <label for="dunedays-count">จำนวนผู้เล่น</label>
        <select id="dunedays-count" name="count">
          ${names.map((_, i) => `<option ${playerCount === i + 1 ? "selected" : ""}>${i + 1}</option>`).join("")}
        </select>
        <div class="players">
          ${names
            .map(
              (
                name,
                i,
              ) => `<label ${i >= playerCount ? "hidden" : ""}>ผู้เล่น ${i + 1}
            <input name="player${i}" maxlength="40" value="${e(name)}">
          </label>`,
            )
            .join("")}
        </div>
        <button class="primary" type="submit">เริ่มเกม</button>
      </form>`;
    const form = app.querySelector("form");
    form.elements.count.addEventListener("change", () => {
      const count = Number(form.elements.count.value);
      form.querySelectorAll(".players label").forEach((label, i) => {
        label.hidden = i >= count;
      });
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      playerCount = Number(form.elements.count.value);
      names = names.map((_, i) => form.elements[`player${i}`].value);
      game = episode.start(deck, names.slice(0, playerCount));
      drawRound();
      app.focus();
    });
  }

  function scoreboard() {
    return `<div class="scores" aria-label="คะแนนสะสม">
      ${game.players
        .map(
          (name, i) => `<div class="score">
        <small>${e(name)}</small><strong>${game.scores[i]}</strong>PTS
      </div>`,
        )
        .join("")}
    </div>`;
  }

  function timeline() {
    return `<h1 class="question">เรียงเหตุการณ์ตามลำดับ</h1>
      <p class="muted">ใช้ปุ่มขึ้นและลงเพื่อย้ายเหตุการณ์</p>
      <ol class="dunedays-timeline">
        ${game.order
          .map(
            (event, index) => `<li class="rule">
          <span>${index + 1}. ${e(event)}</span>
          <span class="dunedays-moves">
            ${[-1, 1]
              .map(
                (direction) => `<button type="button" data-ep-action="move"
              data-index="${index}" data-direction="${direction}"
              aria-label="${direction === -1 ? "เลื่อนขึ้น" : "เลื่อนลง"}: ${e(event)}"
              ${game.revealed || index + direction < 0 || index + direction >= game.order.length ? "disabled" : ""}>
              ${direction === -1 ? "↑" : "↓"}
            </button>`,
              )
              .join("")}
          </span>
        </li>`,
          )
          .join("")}
      </ol>`;
  }

  function clueBoard(item) {
    return `<h1 class="question">${e(item.question ?? "ตัวละครนี้คือใคร?")}</h1>
      ${item.clues
        .map((clue, i) => {
          const open = game.opened.has(i);
          return `<button class="clue ${open ? "open" : ""}" data-ep-action="clue"
          data-index="${i}" ${open || game.revealed ? "disabled" : ""}>
          <span class="n">${i + 1}</span>${open ? e(clue) : "เปิดคำใบ้ " + icon("plus")}
        </button>`;
        })
        .join("")}
      <small>${game.opened.size}/5 คำใบ้ที่เปิดก่อนเฉลย</small>`;
  }

  function answerDialog(item) {
    const answer =
      game.round === 2
        ? `<p>ลำดับอ้างอิงจากชีต</p><ol>${item.events.map((event) => `<li>${e(event)}</li>`).join("")}</ol>`
        : `<strong>${item.choices ? "ABCD"[item.correct] + ". " : ""}${e(item.answer)}</strong>
          ${item.explanation ? `<p>${e(item.explanation)}</p>` : ""}`;
    const lastItem = game.index + 1 === game.rounds[game.round].length;
    const nextLabel = !lastItem
      ? "ข้อถัดไป"
      : game.round + 1 === game.rounds.length
        ? "ดูผลคะแนน"
        : "รอบถัดไป";
    return `<dialog aria-labelledby="dunedays-answer">
      <button class="dismiss" aria-label="ปิด" data-ep-action="dismiss">${icon("close")}</button>
      <div class="answer">
        <h2 id="dunedays-answer">${game.round === 2 ? "เฉลยลำดับเหตุการณ์" : "เฉลยคำตอบ"}</h2>
        ${answer}
      </div>
      <h2>ผู้ที่ตอบถูก (+${itemPoints(game)} คะแนน)</h2>
      <div class="actions">
        ${game.players
          .map(
            (name, i) => `<button data-ep-action="award" data-index="${i}"
          aria-pressed="${game.awards.has(i)}" class="${game.awards.has(i) ? "judged" : ""}">${e(name)}</button>`,
          )
          .join("")}
      </div>
      <div class="actions"><button class="primary" data-ep-action="next">${nextLabel} →</button></div>
    </dialog>`;
  }

  function drawRound() {
    const item = currentItem(game);
    const total = game.rounds[game.round].length;
    page(episode.screen + "-game", `${episode.title} / ${episode.titles[game.round]}`);
    app.innerHTML = `
      <div class="row">
        <div>
          <div class="tag">${episode.id} · ${episode.title}</div>
          <b>ROUND ${game.round + 1} / ${game.rounds.length} · ${episode.titles[game.round]}</b>
        </div>
        <em>${itemPoints(game)} PTS</em>
      </div>
      <div class="progress"><i style="width:${((game.index + 1) / total) * 100}%"></i></div>
      <div class="board">
        <aside>${scoreboard()}</aside>
        <section>
          <div class="tag">${e(item.franchise)} · ${game.index + 1} / ${total}</div>
          ${item.choices ? choiceBoard(item, game.revealed) : game.round === 1 ? clueBoard(item) : game.round === 2 ? timeline() : `<h1 class="question">${e(item.question)}</h1>`}
          <div class="actions">
            <button class="primary" data-ep-action="reveal">${game.round === 2 ? "เฉลยลำดับ" : "เฉลยคำตอบ"}</button>
          </div>
          ${game.revealed ? answerDialog(item) : ""}
        </section>
      </div>`;
  }

  function results() {
    page(episode.screen + "-results", episode.title + " / Results");
    const ranking = standings(game);
    const winners = ranking.filter(({ place }) => place === 1);
    app.innerHTML = `
      <div class="tag">${episode.id} · ${episode.title}</div>
      <h1>ผลการแข่งขัน</h1>
      <div class="hero podium">
        ${icon("trophy")}
        <div>${winners.length > 1 ? "อันดับ 1 ร่วม" : "ผู้ชนะ"}</div>
        <div class="big">${winners[0].score}</div>
        <b>${e(winners.map(({ name }) => name).join(" / "))}</b>
      </div>
      ${ranking
        .map(
          ({ name, score, place }) => `<div class="episode row">
        <span class="tag">#${place}</span><b>${e(name)}</b><em>${score} PTS</em>
      </div>`,
        )
        .join("")}
      <div class="actions">
        <button class="primary" data-ep-action="replay">เล่นอีกครั้ง</button>
        <button data-action="home">กลับหน้าหลัก</button>
      </div>`;
  }

  app.addEventListener("click", (event) => {
    const button = event.target.closest("[data-ep-action]");
    if (!button || !game) return;
    const index = Number(button.dataset.index);
    switch (button.dataset.epAction) {
      case "clue":
        openClue(game, index);
        drawRound();
        if (event.detail > 0) break;
        (
          app.querySelector('[data-ep-action="clue"]:not(:disabled)') ??
          app.querySelector('[data-ep-action="reveal"]')
        ).focus();
        break;
      case "move": {
        const direction = Number(button.dataset.direction);
        const destination = moveEvent(game, index, direction);
        drawRound();
        const controls = [
          ...app.querySelectorAll(
            `[data-ep-action="move"][data-index="${destination}"]:not(:disabled)`,
          ),
        ];
        (
          controls.find(
            (control) => Number(control.dataset.direction) === direction,
          ) ?? controls[0]
        )?.focus();
        break;
      }
      case "reveal": {
        if (!game.revealed) {
          game.revealed = true;
          drawRound();
          app.querySelector("dialog").addEventListener("close", () => {
            app.querySelector('[data-ep-action="reveal"]')?.focus();
          });
        }
        app.querySelector("dialog").showModal();
        break;
      }
      case "dismiss":
        app.querySelector("dialog").close();
        break;
      case "award":
        toggleAward(game, index);
        button.classList.toggle("judged", game.awards.has(index));
        button.setAttribute("aria-pressed", game.awards.has(index));
        break;
      case "next":
        advanceDunedays(game);
        if (game.finished) results();
        else drawRound();
        app.focus();
        window.scrollTo(0, 0);
        break;
      case "replay":
        setup(deck, episode);
        app.focus();
        break;
    }
  });

  return { setup };
}
