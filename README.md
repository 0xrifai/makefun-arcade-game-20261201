# Make the Best Arcade Game — make.fun entry

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/0xrifai/makefun-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/0xrifai/makefun-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

<sub>Entered on [make.fun](https://make.fun/?ref=6twtfdad&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>

## What this entry does

**Lumen Drift** — an original arcade game: you are a little light-moth
flying through a dark nebula. Gold lumen orbs drift past; collect them to
score, and chain them fast to build a combo multiplier up to x8. Red void
shards sweep across the field — touch one and you lose a life (3 lives),
but skim past one for a +5 graze bonus. Cyan surge cells grant a magnet
plus double points for 6 seconds. Each wave sets an orb quota to clear;
clear it for a bonus and the next wave arrives faster and denser. Score
at the top, lives as hearts top-left, wave top-right, and a game-over
screen with the final score, wave reached and best combo. All art is drawn
on canvas and all sounds and music are synthesized with WebAudio — no
clone of any existing commercial game, no network requests.

## How to play

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome (or run `node serve.ts` and open http://localhost:8080).

- **Steer:** WASD / arrow keys, or move the mouse — the moth follows it
- **Dash:** click or Space — a burst of speed with a blink of invulnerability (2.5 s recharge)
- **Pause:** P · **Mute:** M · **Restart after game over:** R or click

## Layout

- `game/` — the game itself: `index.html` plus its scripts (plain static
  files, no build step, no network requests)
- `screenshots/` — 3–4 screenshots of the game, taken from the game's own
  code in a browser (the first by name is the cover)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `shots.json` — the deterministic `?shot=` renders each screenshot came from
