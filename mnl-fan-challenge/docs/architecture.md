# Game architecture

The page loads `js/app.js` as a browser module. Keep asset URLs relative so deployment under a GitHub Pages project path works.

- `app.js` coordinates startup, navigation, actions and the current screen.
- `data.js` loads the five JSON files concurrently and builds the catalog.
- `engine.js` selects a deck, tracks the active game and returns the visible game state after each action. Quick Play uses distinct answer groups. Demo uses manual scoring.
- `ui.js` renders the catalog, setup, game, results and history into the main element.
- `storage.js` keeps the latest 100 Quick Play scores under the existing `mnl-score-history-v1` key.

## Before merging

Serve the project over HTTP. Check the home screen on mobile and desktop. Play a Quick Play game, open a clue while typing, submit a guess and check history after completion. Play Demo, toggle a player's score and confirm that history stays unchanged. Check the browser console and verify all five JSON requests succeed.

## Visual assets

The MNL logo and eight Quick Play cover photos come from the original ROOM 508 Apps Script deployment. Filenames match mode codes. Keep those paths aligned when adding modes.
