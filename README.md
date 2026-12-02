# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/clmthy/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/clmthy/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

LUMEN DRIFT — a single-player canvas arcade game. Pilot a lantern-moth through the ember fall: catch falling gold shards, dodge spiked void orbs, graze an orb for +25, catch an ember beside one for double, and chain combos into a x5 multiplier. Waves escalate from streams to arcs, veils, spirals and crosswinds; every 12 combo a gift drifts down — shield, magnet, heart, or still air. Score sits on top, lives are hearts in the corner, the wave number is top-right, and game over shows the final score. No libraries, no network — all art and sound are code-generated, and the game runs from static files.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080/game/index.html in a desktop browser. Mouse or WASD / arrows to move, Enter or click to start, P to pause, M for sound, R to restart after game over.

## How it plays

One rule to learn, a hundred rounds to master: embers are worth 10, big embers 25, and every 10 combo adds +1 to the multiplier (up to x5). Letting an ember hit the ground breaks the combo; touching a void orb costs a life. The risk pays: slipping past an orb scores a +25 graze, and an ember caught within reach of an orb pays double. Waves run about half a minute each and clear with a bonus; the fall gets faster and the patterns denser every wave.

---

<sub>Entered on [make.fun](https://make.fun/?ref=bxw2msg9&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
