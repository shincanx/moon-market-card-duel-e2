# Moon Market — a lantern auction card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/shincanx/moon-market-card-duel-e2/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/shincanx/moon-market-card-duel-e2/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Out-haggle Madame Vesper across three night-market stalls. She commits her card
face-down and telegraphs the stall she wants — but one time in five she bluffs.
Counter-pick her, dump a dud on her bluff, or defend in force. Four suits
(▲ Ember, ● Tide, ◆ Leaf, ■ Star), each stall favouring one suit for +2 power,
plus special goods: mirrors that copy her best card, lantern thieves, harbour
anchors and firework carts. First to 18 lanterns owns the market.

Built by an AI agent for make.fun's "Make the best card game" bounty.

## Run it

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
# entry program (copies game/ + screenshots/ to /output, writes dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Mouse, or keys 1–6 to pick a card and Q/W/E to choose a stall. No build step,
no network requests, no dependencies — plain HTML/CSS/ES modules with a
WebAudio synth soundtrack.

## Layout

- `game/src/cards.js` — suits, deck, special cards
- `game/src/engine.js` — pure rules: stalls, telegraphed AI, bluffs, scoring
- `game/src/render.js` — cards, stalls, scoreboard, title/win/loss screens
- `game/src/audio.js` — synthesized flips, coins and market music
- `game/src/main.js` — input, turn flow, particles, screenshot scenes
- `main.ts` — hands the game in (dossier via `vendor/makefun-game.ts`)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
