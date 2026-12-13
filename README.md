# Moonreed Cove

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=moonreed-cove-fishing)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/boom0936521977-cmyk/moonreed-cove-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=moonreed-cove-fishing)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/boom0936521977-cmyk/moonreed-cove-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=moonreed-cove-fishing)

A complete, original fishing game that plays offline in a desktop browser
from its own static files. Cast with timing, watch the bobber, strike in the
bite window, then fight the fish on a tension meter — reel too hard and the
line snaps, give slack and it throws the hook. Every catch is counted in the
day's log with its weight and value, and the dockside shop turns the day's
fish into better rods, reels, line and bait.

## What's in the cove

- **Cast, bite, fight** — a power-and-arc cast, a bobber that telegraphs
  nibbles before the true bite, and a reel-versus-surge tension fight with
  fish stamina, perfect-reel bonuses and a line that can snap.
- **18 original species** across three waters — Reedmoon Cove, Pine Mirror
  Lake and the Saltmarsh Mouth — each with its own rarity, weight range,
  value, favoured hours and weather.
- **A living day** — dawn, day, dusk and night roll by as you fish; sun,
  breeze and fine rain change what bites and how hard it fights.
- **Log, codex and shop** — the catch log totals the day's count, weight and
  worth; the codex fills in as species are landed; coins buy bait, rods,
  reels and stronger line, and harbour contracts pay bonuses for named fish.
- **Keyboard and mouse** — hold and release to cast, click or tap Space to
  strike, hold to reel and ease off to survive a surge. Synthesised
  WebAudio sound, no downloads, no network requests.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts        # then visit the printed local address
```

## Hand it in (competition entry)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` preflights the deliverables (offline game, 3–4 screenshots within
the size cap), copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`
(the make.fun kit's copy, unchanged).

## Checks

```sh
node logic-test.mjs  # pure-logic tests: species, waters, fight, economy
```

Built for the make.fun competition
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=moonreed-cove-fishing).
MIT licensed; art, names and sounds are original to this entry.
