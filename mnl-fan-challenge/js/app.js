import { createTimelineUI } from "./timeline-ui.js?v=clue-focus";
import { createHostedUI } from "./dunedays-ui.js?v=clue-focus";
import { hp01 } from "./hp01-ui.js";
import { icon } from "./icons.js";
import { loadData, getCatalog, loadDunedays, loadHP01 } from "./data.js?v=ep03";
import { startGame, gameAction } from "./engine.js";
import { createUI } from "./ui.js?v=categories";
import { clearHistory } from "./storage.js";
const app = document.getElementById("app");
const state = { catalog: null, game: null, screen: "loading", roundCount: 5 };
let busy = false,
  db;
const {
  fail,
  page,
  drawHome,
  rules,
  categories,
  drawGame,
  setup,
  drawHistory,
} = createUI(app, state, act);
const episode = createHostedUI(app, page);
let episodeDeck, hpDeck;
const timeline = createTimelineUI(app, page);
let timelineDeck;
function canLeaveGame() {
  return (
    !["game", "dunedays-game", "hp01-game", "timeline-game"].includes(state.screen) ||
    confirm("ออกจากเกมนี้หรือไม่?")
  );
}
async function run(fn) {
  if (busy) return;
  busy = true;
  app.setAttribute("aria-busy", "true");
  const controls = [...app.querySelectorAll("button:not(:disabled)")];
  controls.forEach((x) => (x.disabled = true));
  try {
    await fn();
  } catch (err) {
    fail(err);
  } finally {
    busy = false;
    app.removeAttribute("aria-busy");
    controls.forEach((x) => {
      if (x.isConnected) x.disabled = false;
    });
  }
}
function start(mode, category) {
  run(async () => {
    state.game = startGame(
      db,
      state.catalog.players,
      mode,
      category || "",
      state.roundCount,
    );
    drawGame();
    window.scrollTo(0, 0);
  });
}
function act(action, value, pointer = false) {
  if (!state.game) return;
  const draft =
    action === "clue" ? app.querySelector("#guess")?.value : undefined;
  return run(async () => {
    state.game = gameAction(
      state.game.id,
      state.game.revision,
      action,
      value ?? null,
    );
    drawGame();
    if (action === "clue") {
      const guess = app.querySelector("#guess");
      if (guess && draft !== undefined) guess.value = draft;
      const nextClue = app.querySelector('[data-action="clue"]:not(:disabled)');
      // Keep a tapped clue in view and avoid opening the mobile keyboard.
      if (!pointer) (nextClue ?? guess ?? app.querySelector('[data-action="reveal"]')).focus();
    }
    if (action === "judge")
      app
        .querySelector(`[data-action="judge"][data-index="${value}"]`)
        ?.focus();
    if (action === "next") {
      app.focus();
      window.scrollTo(0, 0);
    }
  });
}
app.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-action]");
  if (!b || busy) return;
  switch (b.dataset.action) {
    case "marvel-timeline":
      run(async () => {
        if (!timelineDeck) {
          const response = await fetch(
            new URL("../data/marvel-timeline.json", import.meta.url),
          );
          if (!response.ok)
            throw new Error("โหลดคำถาม Marvel Timeline ไม่สำเร็จ กรุณาลองอีกครั้ง");
          timelineDeck = await response.json();
        }
        timeline.setup(timelineDeck);
        app.focus();
      });
      break;
    case "hp01":
      run(async () => {
        hpDeck ??= await loadHP01();
        episode.setup(hpDeck, hp01);
        app.focus();
      });
      break;
    case "dunedays":
      run(async () => {
        episodeDeck ??= await loadDunedays();
        episode.setup(episodeDeck);
        app.focus();
      });
      break;
    case "answer":
      app.querySelector("dialog").showModal();
      break;
    case "dismiss":
      app.querySelector("dialog").close();
      break;
    case "setup":
      setup(b.dataset.mode);
      break;
    case "startQuick":
      state.roundCount = Number(document.getElementById("roundCount").value);
      start(b.dataset.mode);
      break;
    case "history":
      drawHistory();
      break;
    case "clearHistory":
      if (confirm("ล้างประวัติคะแนน?")) {
        clearHistory();
        drawHistory();
      }
      break;
    case "rules":
      rules();
      break;
    case "categories":
      categories();
      break;
    case "start":
      start(b.dataset.mode, b.dataset.category);
      break;
    case "home":
      drawHome();
      break;
    case "replay":
      state.game.mode === "DEMO" ? rules() : setup(state.game.mode);
      break;
    default:
      act(
        b.dataset.action,
        b.dataset.index === undefined ? null : Number(b.dataset.index),
        ev.detail > 0,
      );
  }
});
document.getElementById("home").addEventListener("click", () => {
  if (state.catalog && !busy && canLeaveGame()) drawHome();
});
document.getElementById("history").addEventListener("click", () => {
  if (state.catalog && !busy && canLeaveGame()) drawHistory();
});
run(async () => {
  db = await loadData();
  state.catalog = getCatalog(db);
  drawHome();
});
document.querySelector("#home").insertAdjacentHTML("beforeend", icon("home"));
document
  .querySelector("#history")
  .insertAdjacentHTML("afterbegin", icon("trophy"));
const full = document.querySelector("#fullscreen");
full.hidden = !document.fullscreenEnabled;
function updateFull() {
  const active = !!document.fullscreenElement;
  full.title = active ? "ออกจากโหมดเต็มจอ" : "เต็มจอ";
  full.setAttribute("aria-label", full.title);
  full.innerHTML = icon(active ? "shrink" : "expand");
}
updateFull();
document.addEventListener("fullscreenchange", updateFull);
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fail(new Error("ไม่สามารถเปิดโหมดเต็มจอได้"));
  }
};

const back = document.querySelector("#back");
back.innerHTML = icon("back");
back.onclick = () => {
  if (busy || !state.catalog) return;
  if (state.screen === "categories") return rules();
  if (!canLeaveGame()) return;
  if (["game", "finish"].includes(state.screen)) {
    if (state.game.mode === "DEMO") rules();
    else setup(state.game.mode);
  } else drawHome();
};
