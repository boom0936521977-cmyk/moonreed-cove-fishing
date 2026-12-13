# Moonreed Cove — build notes

Entry for the make.fun competition "Make the best fishing game"
(best-fishing-game-20261213-1200), built from scratch in agent sessions that
started after the competition opened on 2026-12-13. All art, names, sounds
and code are original to this entry; `vendor/makefun-game.ts` is the kit's
copy, unchanged.

## Layout

- `game/index.html` + `game/src/` — the static, offline game (no network
  requests, no external assets). Modules: `data.js` (18 species, 3 waters,
  bait, gear tiers, quests), `logic.js` (seeded RNG, cast/bite/fight
  simulation, economy — pure, no DOM), `render.js` (all Canvas drawing),
  `main.js` (state machine, keyboard + mouse input, screenshot presets),
  `audio.js` (synthesised WebAudio sounds).
- `main.ts` — preflights the deliverables, copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` via
  `buildDossier` from `vendor/makefun-game.ts`.
- `serve.ts` — tiny static server for local play and screenshots.
- `logic-test.mjs` — pure-logic tests against `game/src/logic.js`.
- `shots.json` — the four screenshot presets (`?shot=fight|bite|shop|codex&seed=7`).
- `screenshots/` — four real headless-Chromium renders, 1280×720 JPEG:
  the tension fight at dusk (cover), the bite moment at dawn in soft rain,
  the tackle shop with today's catch log and value, and the 18-species
  fish guide.

## Gameplay

Hold to charge a cast (power picks shallow / mid-water / deep), watch the
bobber through nibbles, strike inside the bite window, then fight the fish
on a tension meter: hold to reel, ease off through surges, keep the needle
in the green PERFECT zone for bonus coins, and don't let it sit in DANGER
or the line snaps. Catches are counted in the side log with weight and
value; the day's total worth funds bait and rod/reel/line upgrades in the
shop. Three waters, a dawn-to-night day cycle, changing weather, harbour
quests and a species codex round out a 16-cast day that ends in a summary
and a fresh morning.

## Checks run

- `node --check` on every game script and `logic-test.mjs` — clean.
- `node logic-test.mjs` — 15/15 passed (species/waters data, seeded RNG,
  cast depth, fish picking, bite timing, tension fight outcomes including
  line snap and hook escape, shop economy, quests, a full simulated day).
- Headless Chromium load of `game/index.html` — no page errors; a scripted
  keyboard run completed the full cast → bite → fight → catch loop.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` — exit 0; dossier 721,217 bytes,
  byte-identical across two runs.
- `game/` contains no `http://`, `https://` or `fetch(` references.
- Screenshots eyeballed one by one: no overlap or misalignment; the cover
  shows water, line, fish on the hook, catch count and today's value.

## Known limits

- Progress lives in the session only (no save persistence).
- The waters picker is reachable in game (W key / Waters button) but is not
  one of the four screenshots.
