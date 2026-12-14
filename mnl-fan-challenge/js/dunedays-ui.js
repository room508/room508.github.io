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
} from "./dunedays.js";

export function createDunedaysUI(app, page) {
  let game;
  let deck;
  let names = ["", "", "", ""];
  let playerCount = 4;

  function setup(episodeDeck) {
    deck = episodeDeck;
    game = undefined;
    page("dunedays-setup", "Dunedays");
    app.innerHTML = `
      <div class="tag">EP01</div>
      <h1>Dunedays</h1>
      <p>3 รอบ · Dune และ Doomsday · ผู้ดำเนินรายการเป็นผู้ให้คะแนน</p>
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
      game = startDunedays(deck, names.slice(0, playerCount));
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
    return `<h1 class="question">ตัวละครนี้คือใคร?</h1>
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
        : `<strong>${e(item.answer)}</strong>`;
    const lastItem = game.index + 1 === game.rounds[game.round].length;
    const nextLabel = !lastItem
      ? "ข้อถัดไป"
      : game.round === 2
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
    page("dunedays-game", `Dunedays / ${roundTitles[game.round]}`);
    app.innerHTML = `
      <div class="row">
        <div>
          <div class="tag">EP01 · Dunedays</div>
          <b>ROUND ${game.round + 1} / 3 · ${roundTitles[game.round]}</b>
        </div>
        <em>${itemPoints(game)} PTS</em>
      </div>
      <div class="progress"><i style="width:${((game.index + 1) / total) * 100}%"></i></div>
      <div class="board">
        <aside>${scoreboard()}</aside>
        <section>
          <div class="tag">${e(item.franchise)} · ${game.index + 1} / ${total}</div>
          ${game.round === 1 ? clueBoard(item) : game.round === 2 ? timeline() : `<h1 class="question">${e(item.question)}</h1>`}
          <div class="actions">
            <button class="primary" data-ep-action="reveal">${game.round === 2 ? "เฉลยลำดับ" : "เฉลยคำตอบ"}</button>
          </div>
          ${game.revealed ? answerDialog(item) : ""}
        </section>
      </div>`;
  }

  function results() {
    page("dunedays-results", "Dunedays / Results");
    const ranking = standings(game);
    const winners = ranking.filter(({ place }) => place === 1);
    app.innerHTML = `
      <div class="tag">EP01 · Dunedays</div>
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
        (
          app.querySelector('[data-ep-action="clue"]:not(:disabled)') ??
          app.querySelector('[data-ep-action="reveal"]')
        ).focus({ preventScroll: true });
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
        setup(deck);
        app.focus();
        break;
    }
  });

  return { setup };
}
