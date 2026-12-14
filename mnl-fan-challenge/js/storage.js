const historyKey = "mnl-score-history-v1";
function historyRead() {
  try {
    return JSON.parse(localStorage.getItem(historyKey) || "[]");
  } catch {
    return [];
  }
}
function historySave(s) {
  try {
    const h = historyRead();
    h.unshift({
      date: new Date().toISOString(),
      mode: s.mode,
      score: s.scores[0],
      max: s.deck.length * 5,
    });
    localStorage.setItem(historyKey, JSON.stringify(h.slice(0, 100)));
  } catch {}
}
export { historyRead, historySave };
export function clearHistory() {
  try {
    localStorage.removeItem(historyKey);
  } catch {}
}
