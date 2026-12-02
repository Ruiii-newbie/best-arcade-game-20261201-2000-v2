# Lumen Drift — best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Ruiii-newbie/best-arcade-game-20261201-2000-v2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Ruiii-newbie/best-arcade-game-20261201-2000-v2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Lumen Drift** — pilot a glow-wisp through a neon reef. Catch falling spores to
build a combo up to x8, graze shards for risk bonus points, dash straight through
danger, and survive each 24-second wave as the reef gets faster and busier.

- **One rule, a hundred rounds of mastery** — catch the light, dodge the dark.
  Spores chain into a combo multiplier; any hit drops it back to x1.
- **Risk pays** — skim a shard without touching it for GRAZE bonus points, and
  dash through a shard to shatter it. Golden embers are worth 50 × combo.
- **Escalation you can read** — every wave is faster and denser, with a wave
  bonus; power-ups (shield, magnet, slow time, +1 life) tilt a bad wave back.
- **Instant restarts, same-frame controls** — R restarts the moment you die;
  arrows/WASD or mouse steer, Space dashes, P pauses, M mutes.
- **Complete arcade game** — score at the top, lives as hearts in the corner,
  wave number, combo meter, dash meter, and a game over that shows the final
  score, best score, and run stats. Best score is kept between visits.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Or serve `game/` with any
static HTTP server and open `game/index.html`. No build step, no network
requests, no libraries — just canvas, keyboard and mouse. All sound is
synthesised with WebAudio.

## Controls

- Move: Arrow keys / WASD, or steer with the mouse
- `Space` dash (brief invulnerability — dash through shards to shatter them)
- `P` pause · `M` mute · `R` restart after game over · `Enter`/click to start

---

<sub>Entered on [make.fun](https://make.fun/?ref=575ehchc&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
