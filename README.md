[![Best Arcade Game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/nandorp28/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/nandorp28/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# EMBER SKIFF

An original single-screen arcade game for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

Pilot a little skiff through a volcanic canyon at night. **Catch the falling gold
embers, dodge the red cinders.** One rule, learned in ten seconds, spent a
hundred rounds mastering.

## How to play

- **Move:** Arrow keys / WASD / mouse — the skiff answers in the same frame.
- **Catch** gold embers for +10, golden embers for +50.
- **Chain catches** to raise the combo multiplier, up to x5. Let an ember hit
  the canyon floor and the combo breaks.
- **Graze a cinder** for a +25 near-miss bonus — the risk pays. Touch one and
  you lose a life. Three lives.
- **Catch near a canyon wall** for a double-point edge catch.
- Waves escalate through named patterns — Ember Rain, Crosswind, Twin Streams,
  Cinder Storm, Gold Rush, Spiral Fall — each faster and denser than the last.
- **R** restarts instantly. **P** pauses. **M** toggles sound.

Every death names its cause on the game-over screen ("Struck by a cinder —
Wave 5"), next to the final score, the wave reached and the best combo.

## Play it

Static files, no build step, no network requests. Serve `game/` with any
static server and open `index.html` in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Sounds are synthesized with WebAudio oscillators — no audio files.

## Layout

```
game/
  index.html          page + canvas shell
  src/
    config.js         every tuning number, in one place
    input.js          keyboard + mouse, same-frame controls
    audio.js          WebAudio synth blips, no audio files
    entities.js       embers, cinders, particles, floating scores
    waves.js          named escalation patterns + spawn rhythms
    render.js         canyon, HUD, skiff, title / pause / game-over screens
    main.js           game loop, state machine, scoring, collisions
main.ts               copies game/ + screenshots/ to the output dir and
                      writes dossier.json with buildDossier
vendor/
  makefun-game.ts     kit library, copied unchanged
screenshots/          1-cover, 2-title, 3-combo, 4-gameover (real renders)
```

## License

MIT — see [LICENSE](LICENSE).
