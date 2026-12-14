# ROOM 508

A collection of browser games for quiz nights and shared-tablet play. [Visit the ROOM 508 homepage](https://room508.github.io/)

## Games

| Game | How to play |
| --- | --- |
| [MNL Fan Challenge](https://room508.github.io/mnl-fan-challenge/) | Guess movies, series, and characters from clues. Play Quick Play or open an episode such as Dunedays or Marvel Timeline. |
| [Imposter Game](https://room508.github.io/imposter-game/) | Choose a category and pass the device to reveal each player's role. Then discuss and find the imposter. |

## Repository layout

| Path | Contents |
| --- | --- |
| [`index.html`](index.html) | Homepage with links to both games |
| [`mnl-fan-challenge/`](mnl-fan-challenge/) | Quiz code, questions, artwork, and tests |
| [`imposter-game/`](imposter-game/) | Party game code and 12 category files |

For quiz rules and question data, see the [MNL Fan Challenge README](mnl-fan-challenge/README.md).

## Run locally

From the repository root, start a static server.

```sh
python -m http.server 8000
```

Open <http://localhost:8000/>. Both games load data over HTTP. No build step is required.

Run the quiz validation suite with Node.js 24.

```sh
node --test --test-isolation=none mnl-fan-challenge/tests/*.test.mjs
```

## Deployment and analytics

GitHub Pages serves the root of the `main` branch. Check deployment and quiz validation in [GitHub Actions](https://github.com/room508/room508.github.io/actions).

The homepage and both games use the GA4 measurement ID `G-HNS7L9D6WS`. Use **Reports → Realtime** in GA4 to confirm incoming traffic for `room508.github.io`.
