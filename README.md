[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Andy74453533/makefun-turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Andy74453533/makefun-turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Gobble Dash — The Great Turkey Escape

Thanksgiving is tomorrow, and one turkey refuses to be dinner. **Gobble Dash** is a
complete original 2D escape game that runs offline in a desktop browser from static
files: outrun the farmer through the farmyard, the barn and the kitchen, dodge fences,
hay bales, low branches, falling carving knives and the dreaded oven, grab corn to
slow the farmer down, and reach the forest 1000 metres away.

Built for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01).

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server),
then run:

- **SPACE / ↑ / CLICK** — jump
- **↓** — duck under low branches
- **SHIFT** — dash
- **P** — pause, **M** — mute, **R** — restart

The farmer never stops coming: every stumble lets him close in, every cob of corn
buys a little room. Lose all three hearts — or let him catch you — and dinner is
served. Reach 1000 m and you are free.

## What is in the game

- Title screen, a run in play with a HUD (score, distance, lives, stage, and a
  farmer-proximity meter), and end screens for **Caught** and **Escaped**, both with
  a restart.
- Three stages that grow harder: the **Farmyard**, the **Barn** (falling carving
  knives join the chase), and the **Kitchen** (the oven, with fire inside).
- A farmer who chases, gains ground over time, and lunges closer every time the
  turkey stumbles.
- Original art drawn in code (no image files), and original sounds synthesized
  live with WebAudio — including the turkey's gobble.

## Layout

- `game/` — the playable game: `index.html` plus ES modules in `game/src/`
  (`main.js` loop and screens, `world.js` stages and obstacles, `turkey.js` and
  `farmer.js` actors, `render.js` all the drawing, `audio.js` synthesized sound,
  `input.js` keyboard and mouse, `config.js` tuning, `shots.js` screenshot scenes).
- `screenshots/` — 4 real renders of the game in a browser.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`).
- `serve.ts` — a tiny static server for local play-testing (`node serve.ts`).

## Play-test

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

Screenshot scenes are staged with `?shot=title|play|caught|escaped&seed=7` — real
renders of the game's own code, frozen for the camera.

## License

MIT — see [LICENSE](LICENSE).
