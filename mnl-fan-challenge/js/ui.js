import { icon } from "./icons.js";
import { historyRead } from "./storage.js";
export const escapeHtml = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );

const e = escapeHtml;
export function createUI(app, state, act) {
  function safeUrl(v) {
    try {
      const u = new URL(v);
      return u.protocol === "https:" ? e(u.href) : "";
    } catch {
      return "";
    }
  }
  function btn(label, action, cls = "", attrs = "") {
    return `<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
  }
  function fail(err) {
    const old = app.querySelector(".error");
    if (old) old.remove();
    const node = document.createElement("div");
    node.className = "error";
    node.setAttribute("role", "alert");
    node.textContent = err.message || String(err);
    if (!state.catalog) {
      app.replaceChildren();
      node.textContent = "โหลดข้อมูลเกมไม่สำเร็จ ";
      const retry = document.createElement("button");
      retry.textContent = "ลองอีกครั้ง";
      retry.onclick = () => location.reload();
      node.append(retry);
    }
    app.prepend(node);
  }
  function page(name, label) {
    if (state.screen !== name) window.scrollTo(0, 0);
    state.screen = name;
    app.dataset.screen = name;
    document.querySelector("#crumb").textContent = label;
    document.querySelector("#back").hidden = name === "home";
  }
  function scoring() {
    return `<div class="points" aria-label="คะแนนตามจำนวนคำใบ้">${[5, 4, 3, 2, 1].map((n, i) => `<div><b>${n}</b><small>${i === 0 ? "0–1" : i + 1} ป้าย</small></div>`).join("")}</div>`;
  }
  function episodeButton(ep) {
    if (!ep.locked) {
      if (ep.demo) return btn("PLAY", "rules", "primary");
      if (["dunedays", "marvel-timeline", "hp01"].includes(ep.deck)) {
        return btn(
          "PLAY",
          ep.deck,
          "primary",
          `aria-label="Play ${e(ep.title)}"`,
        );
      }
    }
    return `<small>${icon("lock")} Locked</small>`;
  }
  function drawHome() {
    page("home", "");
    state.game = null;
    app.innerHTML = `<div class="hero"><div class="tag">ROOM 508 · THE QUIZ SHOW</div><h1>HOW WELL DO YOU <em>KNOW?</em></h1><p>5 คำใบ้ · 1 คำตอบ · ท้าทายความเป็นแฟนตัวจริง</p><div class="stats"><div><b>${state.catalog.questionCount}</b><small>QUESTIONS</small></div><div><b>${state.catalog.modes.length}</b><small>MODES</small></div><div><b>5</b><small>CLUES</small></div></div>${btn(icon("play") + " เล่น Demo Round", "rules", "primary")}</div><div class="row"><h2>QUICK PLAY</h2><span class="muted">${state.catalog.modes.length} MODES</span></div><div class="grid">${state.catalog.modes.map((m, i) => `<button class="tile" data-action="setup" data-mode="${e(m.code)}"><img src="./assets/modes/${e(m.code)}.webp" alt=""><div class="tag">${String(i + 1).padStart(2, "0")}</div><b>${e(m.name)}</b><small>${e(m.description)}</small><small>${e(m.count)} QUESTIONS</small>${icon("arrow")}</button>`).join("")}</div><h2>EPISODES</h2>${state.catalog.episodes.map((ep) => `<div class="episode row"><span class="tag">${e(ep.id)}</span><b>${e(ep.title)}</b>${episodeButton(ep)}</div>`).join("")}<p class="muted notice">คำตอบอยู่ในไฟล์สาธารณะของเว็บไซต์ · คะแนนบันทึกในเบราว์เซอร์นี้เท่านั้น</p>`;
  }
  function rules() {
    page("rules", "Demo / Rules");
    app.innerHTML = `<div class="tag">DEMO ROUND</div><h1>GAME RULES</h1><div class="instructions"><section>${state.catalog.rules.map((r, i) => `<div class="rule"><em>${i + 1}.</em> ${e(r)}</div>`).join("")}<h2>SCORING</h2>${scoring()}</section><section><h2>ผู้เล่น</h2><div class="players">${state.catalog.players.map((p, i) => `<label>ผู้เล่น ${i + 1}<input id="player${i}" maxlength="40" value="${e(p)}"></label>`).join("")}</div>${btn("เลือกหมวด →", "categories", "primary")}</section></div>`;
  }
  function categories() {
    state.catalog.players = state.catalog.players.map(
      (p, i) => document.getElementById("player" + i)?.value.trim() || p,
    );
    page("categories", "Demo / Categories");
    app.innerHTML = `<div class="tag">DEMO ROUND</div><h1>CHOOSE A CATEGORY</h1><p>เลือกหมวดที่ต้องการเล่นก่อน · เล่นครบทั้ง 3 หมวด</p><div class="categories">${["CHARACTER", "SPECIAL ITEM", "LOCATION"].map((c, i) => btn(`${icon(["person", "item", "pin"][i])}<b>${e(c)}</b><small>${["ตัวละคร", "สิ่งของ", "สถานที่"][i]}</small>`, "start", "tile", `data-mode="DEMO" data-category="${c}"`)).join("")}</div>`;
  }
  function score() {
    return state.game.mode === "DEMO"
      ? `<div class="scores">${state.game.players.map((p, i) => `<div class="score"><small>${e(p)}</small><strong>${state.game.scores[i]}</strong>PTS</div>`).join("")}</div>`
      : `<div class="row total"><small>TOTAL SCORE</small><em><b>${state.game.scores[0]} PTS</b></em></div>`;
  }
  function drawGame() {
    page("game", "Round");
    let mode =
      state.game.mode === "DEMO"
        ? "DEMO ROUND"
        : state.catalog.modes.find((m) => m.code === state.game.mode)?.name ||
          state.game.mode;
    if (state.game.finished) {
      page("finish", "Results");
      const max = Math.max(...state.game.scores);
      app.innerHTML = `<div class="tag">${e(mode)}</div><h1>GAME COMPLETE</h1><div class="hero podium"><div>${icon("trophy")} ${state.game.mode === "DEMO" ? "TOP SCORE" : "YOUR SCORE"}</div><div class="big">${max}</div><div>${state.game.mode === "DEMO" ? e(state.game.players.filter((p, i) => state.game.scores[i] === max).join(" / ")) : "จาก " + state.game.total * 5 + " คะแนน"}</div></div>${state.game.mode === "DEMO" ? score() : `<progress aria-label="คะแนน" value="${max}" max="${state.game.total * 5}"></progress>`}<div class="actions">${btn("เล่นอีกครั้ง", "replay", "primary")}${btn("กลับหน้าหลัก", "home")}</div>`;
      return;
    }
    const image = safeUrl(state.game.image),
      reference = safeUrl(state.game.reference);
    app.innerHTML = `<div class="row"><div><div class="tag">${e(mode)}</div><b>ROUND ${state.game.index + 1} / ${state.game.total}</b></div><em><b>${state.game.points} PTS</b></em></div><div class="progress"><i style="width:${((state.game.index + 1) / state.game.total) * 100}%"></i></div><div class="board"><aside>${score()}</aside><section><div class="tag">${e(state.game.category)}</div><div class="question">${e(state.game.question)}</div>${state.game.clues.map((c, i) => `<button class="clue ${c !== null ? "open" : ""}" data-action="clue" data-index="${i}" ${c !== null ? "disabled" : ""}><span class="n">${i + 1}</span>${c !== null ? e(c) : "เปิดคำใบ้ " + icon("plus")}</button>`).join("")}<small>${state.game.opened.length}/5 คำใบ้ที่เปิดก่อนเฉลย</small>${state.game.revealed ? `<button data-action="answer">ดูเฉลย</button><dialog aria-label="เฉลย"><button class="dismiss" aria-label="ปิด" data-action="dismiss">${icon("close")}</button><div class="answer"><div class="tag">${state.game.mode === "DEMO" ? "ANSWER" : state.game.correct ? "CORRECT!" : "ANSWER REVEALED"}</div><strong>${e(state.game.answer)}</strong>${image ? `<a href="${image}" target="_blank" rel="noopener noreferrer"><img class="poster" alt="ดูภาพคำตอบ ↗" referrerpolicy="no-referrer" src="${image}"></a>` : ""}<p>${e(state.game.explanation)}</p>${reference ? `<a href="${reference}" target="_blank" rel="noopener noreferrer">Reference</a>` : ""}${state.game.mode !== "DEMO" ? `<p>ได้รับ ${state.game.correct ? state.game.points : 0} คะแนน</p>` : ""}</div>${state.game.mode === "DEMO" ? `<h2>ผู้ที่ตอบถูก (+${state.game.points})</h2><div class="actions">${state.game.players.map((p, i) => btn((state.game.judged.includes(i) ? "✓ " : "") + e(p), "judge", state.game.judged.includes(i) ? "judged" : "", `aria-pressed="${state.game.judged.includes(i)}" data-index="${i}"`)).join("")}</div>` : ""}<div class="actions">${btn(state.game.index === state.game.total - 1 ? "ดูผลคะแนน →" : "ข้อถัดไป →", "next", "primary")}</div></dialog>` : state.game.mode === "DEMO" ? `<div class="actions">${btn("เฉลยคำตอบ", "reveal", "primary")}</div>` : `<form id="guessForm" class="actions"><input id="guess" aria-label="คำตอบ" maxlength="300" placeholder="พิมพ์คำตอบของคุณ" required autocomplete="off"><button class="primary" type="submit">ตอบ</button></form><div class="actions">${btn("ยอมแพ้ / เฉลย", "reveal")}</div>`}</section></div>`;
    const dialog = app.querySelector("dialog");
    if (dialog) {
      dialog.addEventListener("close", () =>
        app.querySelector('[data-action="answer"]')?.focus(),
      );
      const poster = dialog.querySelector(".poster");
      if (poster) poster.onerror = () => poster.replaceWith("ดูภาพคำตอบ ↗");
      dialog.showModal();
    }
    app.querySelector("#guessForm")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      act("guess", app.querySelector("#guess").value);
    });
  }
  function setup(mode) {
    const m = state.catalog.modes.find((x) => x.code === mode);
    page("setup", "Quick Play");
    app.innerHTML = `<div class="banner"><img src="./assets/modes/${e(mode)}.webp" alt=""><div class="tag">QUICK PLAY</div><h1>${e(m.name)}</h1><p>${e(m.description)} · ${m.count} คำถาม</p></div><div class="rule"><label for="roundCount">จำนวนคำถามต่อเกม</label> <select id="roundCount">${[
      5, 10, 20, 50,
    ]
      .filter((n) => n <= m.groups)
      .map(
        (n) =>
          `<option ${n === state.roundCount ? "selected" : ""}>${n}</option>`,
      )
      .join(
        "",
      )}</select><p class="muted">สุ่มโดยไม่ซ้ำกลุ่มคำตอบ · ตอบได้หนึ่งครั้งต่อข้อ</p>${scoring()}</div><div class="actions">${btn("เริ่มเกม →", "startQuick", "primary", `data-mode="${e(mode)}"`)}${btn("กลับหน้าหลัก", "home")}</div>`;
    window.scrollTo(0, 0);
  }
  function drawHistory() {
    page("history", "Scores");
    const h = historyRead();
    app.innerHTML = `<div class="tag">LOCAL SCORE HISTORY</div><h1>YOUR SCORES</h1><p>บันทึกเฉพาะเบราว์เซอร์นี้ · ไม่รวม Demo Round</p>${h.length ? `<div class="row total"><b>${h.length} เกม</b><em>${h.reduce((sum, r) => sum + r.score, 0)} คะแนนรวม</em></div>` + h.map((r) => `<div class="episode row"><div><b>${e(state.catalog.modes.find((m) => m.code === r.mode)?.name || r.mode)}</b><br><small>${e(new Date(r.date).toLocaleString("th-TH"))}</small></div><em><b>${e(r.score)} / ${e(r.max)}</b></em></div>`).join("") : '<div class="rule">ยังไม่มีประวัติคะแนน · เล่น Quick Play จบเกมเพื่อบันทึกคะแนน</div>'}<div class="actions">${btn("กลับหน้าหลัก", "home", "primary")}${h.length ? btn("ล้างประวัติ", "clearHistory") : ""}</div>`;
    window.scrollTo(0, 0);
  }
  return {
    fail,
    page,
    drawHome,
    rules,
    categories,
    drawGame,
    setup,
    drawHistory,
  };
}
