# twin-harbor-spot-difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/lulutjati/twin-harbor-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/lulutjati/twin-harbor-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**Twin Harbor** — a spot-the-difference game. Two harbor pictures side by side,
seven sneaky changes in each scene, and three minutes on the clock. Every
picture is painted in code on canvas (no image assets, no network requests):
a lighthouse, clock-tower houses, sailboats, a pier cat, market stalls and
string lights, across three times of day — Harbor Dusk, Market Morning and
Lantern Night.

- 🖱 Click either picture to circle a difference (markers appear on both)
- ⌨️ Or steer the crosshair with arrow keys / WASD and press Enter
- ⏱ Wrong guesses cost 10 seconds; combo finds earn bonus points
- 💡 3 hints per scene pulse around a hiding spot
- 🔊 Synthesized WebAudio sound effects, mutable with M
- 🏆 Win screen lists every change you found; lose and the rest are revealed

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or hand the entry in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Static files only: `game/index.html` plus its ES modules under `game/src/`
(`scene.js` paints the harbor and defines the differences, `main.js` runs
the game, `audio.js` synthesizes the sounds). Screenshot poses used for
`screenshots/` are staged deterministically with `?shot=play|morning|night|win`
(see `shots.json`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=lulutjati&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
