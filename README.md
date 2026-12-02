# lumen-tide

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/jkai7339/lumen-tide/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/jkai7339/lumen-tide/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Lumen Tide — an original arcade game that runs entirely in the browser. You are a little lantern wisp flying a night sky: catch the falling lights to feed your lantern and build a combo, dodge the gloom that drifts up from the dark, and when your lantern is full, press SPACE to burst it apart in a nova. Golden lights are worth more, waves quicken and bring darters and splitters, and every death tells you exactly what caught you. Built with plain canvas and WebAudio, no network and no build step — the game is plain static files under game/.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 to play

mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# the hand-in program: copies the game to the output dir and writes its dossier
```

## How to play

- **WASD / arrow keys or mouse** — fly the wisp
- **SPACE** — nova burst, when the lantern is full (8 lights)
- **P** — pause, **M** — mute, **R** — instant restart

Catch lights to score: each catch is worth 10 points times your combo multiplier (up to ×5), golden lights are worth 50. A light that hits the ground breaks your combo. Touching gloom costs one of your three lantern flames. Clearing a wave's quota of lights starts the next, faster wave.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7d29s74j&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
