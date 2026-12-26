const files = ["questions", "modes", "episodes", "demo", "rules"];
export async function loadData() {
  return Object.fromEntries(
    await Promise.all(
      files.map(async (name) => {
        const response = await fetch(
          new URL("../data/" + name + ".json", import.meta.url),
        );
        if (!response.ok) throw Error("Unable to load " + name);
        return [name, await response.json()];
      }),
    ),
  );
}
export function getCatalog(db) {
  return {
    questionCount: db.questions.length,
    modes: db.modes,
    episodes: db.episodes,
    rules: db.rules,
    players: ["คุณมีน", "คุณตั้น", "คุณเพชร", "คุณแขกรับเชิญ"],
  };
}

export async function loadHP01() {
  const response = await fetch(new URL("../data/hp01.json", import.meta.url));
  if (!response.ok) throw new Error("โหลดคำถาม Harry Potter ไม่สำเร็จ กรุณาลองอีกครั้ง");
  return response.json();
}

export async function loadDunedays() {
  const response = await fetch(
    new URL("../data/dunedays.json", import.meta.url),
  );
  if (!response.ok) throw new Error("โหลดคำถาม Dunedays ไม่สำเร็จ กรุณาลองอีกครั้ง");
  return response.json();
}
