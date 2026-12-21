# The Glasshouse at Midnight

[![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/kkazushi-eng/glasshouse-at-midnight/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/kkazushi-eng/glasshouse-at-midnight/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

The last tour left an hour ago, and the iron gate clicked shut behind them —
and behind you. Rain hammers the glass, the lamps burn low, and somewhere in
this house of palms and orchids is the great iron key. The plants, as ever,
know more than they say.

A point-and-click escape in four rooms — Palm Court, Orchid Gallery, Potting
Shed and Rain Tower — with seven interlocking locks and one moonflower that
only blooms for moonlight, properly bent. Five to ten minutes, no dead ends,
and a grade at the gate.

![The Palm Court fountain wakes, and something iron glints in the basin](screenshots/1-cover.jpg)

## How to play

1. **Click anything that glints** to examine or take it. Hovering shows its
   name; the narration line and objective at the bottom always tell you what
   you just learned and what is worth doing next.
2. **Hold an item, then click where it belongs.** Click an item in your
   pockets (or press `1`–`6`) to hold it, then click the thing it should be
   used on. Wrong pairings are refused kindly, with a pointer.
3. **Wander** between the four rooms with the side arrows, `←` `→` or `A`/`D`.
4. **Read the house.** Charts, stained glass and plant labels hold the clues;
   everything that matters is written into your **Notebook** (`J`) so you
   never have to memorise a number.
5. **Stuck?** The **Hint** button gives three tiers of help for wherever you
   are — a nudge, a pointer, then the plain answer. Each hint adds 45 seconds
   to your graded time, so the grade stays honest.

Your escape saves automatically (Continue on the title screen picks it up),
and your best grade, time and score are kept between visits.

![Behind the ivy: a brass dial set with four moons](screenshots/2-moon-dial.jpg)

## The house

| Room | What waits there |
|------|------------------|
| **Palm Court** | The locked iron gate, a dry fountain, a marble gardener, and four moons in stained glass |
| **Orchid Gallery** | A three-wheel glass cabinet, a curtain of ivy, and orchids watching politely |
| **Potting Shed** | The bench, a watering chart, a leaf-stamped drawer, and a cat made entirely of confidence |
| **Rain Tower** | A rusted valve, a crankless winch, a brass cradle, and a moonflower bud tight as a fist |

The chain, without the answers: something sharp reveals something round;
something round hides something small; something small opens something deep;
something deep wakes the water; the water gives up something iron; something
iron opens the sky; and the sky, bent through glass, persuades a flower to
give up the key. Every lock's clue is painted, written or labelled somewhere
in the house.

![Moonlight, properly bent — the moonflower opens](screenshots/3-moonflower.jpg)

## Controls

| Input | Action |
|-------|--------|
| Click | Examine / take / use the held item |
| Click a pocket item, or `1`–`6` | Hold or put away an item |
| `←` `→`, `A` `D`, side arrows | Move between rooms |
| `J` | Notebook of found clues |
| `H` | Help |
| `P` / `Esc` | Pause |
| `M` | Sound on/off |

## Scoring

Escape time is graded S–D (S under six graded minutes). Hints add 45 seconds
each to the graded time and trim the score, which starts at 10,000. There is
no way to lose, soft-lock or destroy an item — the worst a wrong guess earns
is a sentence from the narrator.

![Out into the wet, wonderful night](screenshots/4-escaped.jpg)

## Tech notes

- Static files under `game/`, no build step, no network, no libraries:
  `game/index.html` plus ES modules in `game/src/`. Open it through any
  static server (`node serve.ts`, then http://localhost:8080).
- Canvas 2D, all art procedural: arched glazing with rain running down it,
  layered palms and orchids, a working fountain, moonbeam and rainbow,
  flickering lamps, drifting dust — painted fresh every frame from code.
- Puzzle logic (`game/src/logic.js`) is pure and DOM-free: rooms, items, both
  combination locks, the objective/hint engine, grading and save format. The
  same code the browser plays is driven headlessly by the logic tests,
  including two full solve paths in different orders, wrong-code and
  wrong-moon refusals, and a save/restore finish.
- Sound is procedural WebAudio (`game/src/audio.js`): rain hush and a low
  night pad under small brass-and-wood interface sounds — snips, rattles,
  splashes, and the bloom chime. No audio files.
- Deterministic screenshot states via `?shot=cover|dial|tower|results&seed=1`
  (see `shots.json`); progress and best escape persist in `localStorage`.

<details>
<summary>Walkthrough (spoilers)</summary>

1. Potting Shed: take the **pruning shears** from the bench; read the
   **watering chart** (Mon 4, Wed 1, Fri 7).
2. Palm Court: examine the **stained glass** (Half, Crescent, Full, Gibbous).
3. Orchid Gallery: hold the shears, click the **ivy**, then click the
   **moon dial** and press Half → Crescent → Full → Gibbous. Take the
   **small brass key**.
4. Potting Shed: hold the brass key, click the **drawer**, take the
   **oil can**.
5. Rain Tower: hold the oil can, click the **valve wheel**, then click it
   again to turn it. The fountain wakes.
6. Palm Court: click the **fountain** to lift out the **winch crank**.
7. Orchid Gallery: click the **cabinet**, enter **4-1-7**, take the
   **glass prism**.
8. Rain Tower: hold the prism, click the **brass cradle**; hold the crank,
   click the **winch**. The dome opens, the beam bends, the **moonflower**
   blooms. Click it to take the **iron gate key**.
9. Palm Court: hold the iron key, click the **gate**. Out.

</details>

## Licence

MIT — see [LICENSE](LICENSE).
