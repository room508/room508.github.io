# MNL FAN CHALLENGE

**ROOM 508 · THE QUIZ SHOW**

A Thai-language entertainment quiz for movie and TV fans. Reveal up to five clues, guess the answer, and earn more points by revealing fewer clues.

[**Play MNL FAN CHALLENGE**](https://room508.github.io/mnl-fan-challenge/)

## EP03 · Harry Potter Vol. 1

One host runs a Thai quiz for 1–4 players. Each game draws 20 multiple-choice
questions and then 4 clue questions without repeats. Reveal the answer, select
everyone who answered correctly, then advance to apply the points. Select
nobody to skip the award. Multiple choice earns 1 point. Open the five clues
in any order for 5 down to 1 point. A perfect game earns 40 points.

The episode loads `data/hp01.json` only when opened. To refresh the bank,
copy the supplied `docs/MNL_HP01.json` into that file, preserving UTF-8,
choice order and zero-based answer indexes. Run the tests before publishing.
Only the copy inside this site is needed at runtime.

## Features

- 735 Quick Play questions across 8 game modes and 699 unique answer groups.
- Randomized games of 5, 10, 20 or 50 questions, without repeating answer groups within a game.
- Five interactive clue cards, automatic answer validation and answer explanations.
- Demo Round with three categories, four customizable player names and host-controlled scoring.
- Local Quick Play score history (up to 100 completed games).
- Responsive layout for mobile, tablet and desktop.
- Fully static website hosted on GitHub Pages; no backend, API key or Google Apps Script required.

## Quick Play modes

| Mode | Description | Questions |
| --- | --- | ---: |
| THE MIX | คละทุกหมวด | 735 |
| MNL REWIND | ย้อนรอยหนัง MNL | 133 |
| MNL BINGE | ย้อนรอยซีรีส์ MNL | 120 |
| BLOCKBUSTER | มหากาพย์หนังเทศ | 120 |
| SIAM CINEMA | มนตร์เสน่ห์หนังไทย | 127 |
| BINGE WATCH | เซียนซีรีส์ | 166 |
| GLOBAL ICONS | ตัวละครระดับโลก | 116 |
| SIAM ICONS | ตัวละครขวัญใจคนไทย | 106 |

Questions may belong to multiple modes. The total number of distinct questions is 735, not the sum of the rows above.

## How to play

1. Select a Quick Play mode and the number of questions.
2. Open clue cards in any order, or answer immediately.
3. Submit your answer. Each question allows one attempt; a wrong answer or a skipped question earns zero points.
4. Review the answer and move to the next question.
5. Complete the game to save your score locally.

| Clues opened | Points for a correct answer |
| ---: | ---: |
| 0–1 | 5 |
| 2 | 4 |
| 3 | 3 |
| 4 | 2 |
| 5 | 1 |

### EP02 · Marvel Timeline

One to four players take turns arranging five MCU film events. After everyone locks in an order, each correct position earns one point. The game uses 50 questions across three levels and offers 5, 10, or 20 questions depending on the selected pool. Each reveal links to a film dialogue transcript and an independent plot summary.

### EP01 · Dunedays

Choose one to four players. The host awards points across 20 trivia questions, four five-clue characters, and two timeline challenges. The timeline reveal follows the source sheet order. Dunedays scores last for the current game.

The [Dunesday Quiz sheet](https://docs.google.com/spreadsheets/d/1glQ5-zRVwt2FF0IKhubaHrcujhQiZRjXFNZqcMTKwOM/edit) was imported into `data/dunedays.json`. Publish a new copy of the JSON to apply spreadsheet edits.

### Demo Round

Choose CHARACTER, SPECIAL ITEM or LOCATION as the starting category. The host reveals the answer and awards or removes points for each of the four players. Demo scores are separate from Quick Play history.

### Episodes

| Episode | Title | Status |
| --- | --- | --- |
| DEMO | Demo Round | Playable |
| EP01 | Dunedays | Playable |
| EP02 | Marvel Timeline | Playable |
| EP03–EP05 | Coming Soon | Locked |

## Technical overview

| Component | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, vanilla JavaScript |
| Database | Five JSON files under `data/` |
| State | In-memory game state |
| Score history | Browser `localStorage` |
| Hosting | GitHub Pages (`main`, repository root) |

The question database was migrated from the original Google Sheets application. The original spreadsheet and Apps Script were not modified.

### Repository structure

```text
mnl-fan-challenge/
├── index.html     # Page shell
├── css/style.css  # Layout and theme
├── js/            # App, UI, engine, data and storage modules
├── data/          # Questions, modes, episodes, demo and rules
├── docs/          # Architecture and verification
├── CHANGELOG.md
└── README.md
```

See [Architecture](docs/architecture.md) for module responsibilities and release checks.

## Development and deployment

Serve the repository root over HTTP so browser modules and JSON requests work. Opening the HTML file directly is unsupported. No build step is required.

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000/`.

To publish changes:

1. Test changes on a feature branch.
2. Merge reviewed changes into `main`.
3. GitHub Pages automatically rebuilds the site.
4. Check the [Actions tab](https://github.com/room-508/mnl-fan-challenge/actions) for deployment status.

The publishing source is configured in [Settings → Pages](https://github.com/room508/room508.github.io/settings/pages): **Deploy from a branch**, `main`, `/ (root)`.

## Data and maintenance

The `data/` directory contains separate JSON files for `questions`, `modes`, `episodes`, `demo` and `rules`. Keep question IDs and answer-group IDs stable, preserve five clues per question, and update mode counts when adding or removing questions. Changes in the original Google Sheet do not automatically sync to GitHub.

## Validation

Run the same checks as GitHub Actions with Node.js 24 from the repository root.

```sh
node --test --test-isolation=none tests/*.test.mjs
```

No packages are required. The suite checks question fields, IDs, modes, Demo categories, episode availability, scoring and answer matching. Review warnings for shared answers and repeated clue sets before editing groups. A title and a character may intentionally share a name. The tests check structure and gameplay, not factual accuracy.

## Known limitations

- Answers are publicly accessible in the public JSON files. This is intentional for the static version.
- Game sessions and scores are not synchronized across devices or players. Clearing browser storage removes local history.
- Locked episodes, special clues, jackpots and score multipliers are not implemented as playable features in this release.
- Answer images and references depend on third-party URLs; availability is not guaranteed.
- No shared leaderboard or administrative content editor is included.

See the [changelog](CHANGELOG.md) for release history.

## Credits

Created for **ROOM 508 / MNL Podcast**. Movie and TV titles, characters, images and linked references belong to their respective rights holders. No license for redistribution of third-party media is implied.
