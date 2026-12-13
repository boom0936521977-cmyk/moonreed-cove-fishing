// Moonreed Cove logic tests — run with: node logic-test.mjs
import assert from "node:assert/strict";
import { FISH, WATERS, BAITS, GEAR, QUESTS, PHASES } from "./game/src/data.js";
import {
  makeRng, depthFromPower, castDistance, pickFish, rollWeight, fishValue,
  biteDelay, startFight, stepFight, tensionZone, perfectBonus, gearPrice,
  canBuy, questProgress, questDone, daySummary, phaseForCast, CASTS_PER_DAY,
} from "./game/src/logic.js";

let passed = 0;
function ok(name, fn) { fn(); passed++; console.log("ok -", name); }

ok("18 fish, unique ids, sane fields", () => {
  assert.equal(FISH.length, 18);
  assert.equal(new Set(FISH.map(f => f.id)).size, 18);
  for (const f of FISH) {
    assert.ok(f.minKg > 0 && f.maxKg > f.minKg, f.id);
    assert.ok(f.rarity >= 1 && f.rarity <= 5, f.id);
    assert.ok(f.baseValue > 0 && f.strength >= 1 && f.strength <= 10, f.id);
    assert.ok([0, 1, 2].includes(f.depth), f.id);
    assert.ok(f.phases.length >= 1 && f.phases.every(p => PHASES.some(x => x.id === p)), f.id);
    assert.ok(f.water === "any" || WATERS.some(w => w.id === f.water), f.id);
  }
  for (const w of WATERS) assert.ok(FISH.filter(f => f.water === w.id).length >= 4, w.id);
  assert.ok(FISH.some(f => f.rarity === 5), "has legendaries");
});

ok("seeded RNG is deterministic and in range", () => {
  const a = makeRng(42), b = makeRng(42), c = makeRng(43);
  const sa = Array.from({ length: 50 }, () => a());
  const sb = Array.from({ length: 50 }, () => b());
  assert.deepEqual(sa, sb);
  assert.ok(sa.every(v => v >= 0 && v < 1));
  assert.notDeepEqual(sa, Array.from({ length: 50 }, () => c()));
});

ok("cast power maps to depth zones and distance", () => {
  assert.equal(depthFromPower(0), 0);
  assert.equal(depthFromPower(37), 0);
  assert.equal(depthFromPower(38), 1);
  assert.equal(depthFromPower(77), 1);
  assert.equal(depthFromPower(78), 2);
  assert.equal(depthFromPower(100), 2);
  assert.ok(castDistance(100, 3) > castDistance(100, 0));
  assert.ok(castDistance(80, 0) > castDistance(20, 0));
});

ok("pickFish respects water and favours phase/depth", () => {
  const rng = makeRng(7);
  for (let i = 0; i < 300; i++) {
    const f = pickFish(rng, { waterId: "pine", depth: 2, phaseId: "night", baitId: "crumb" });
    assert.ok(f.water === "pine" || f.water === "any");
  }
  // Night deep in the cove should sometimes produce the lantern catfish.
  const rng2 = makeRng(99);
  const seen = new Set();
  for (let i = 0; i < 600; i++)
    seen.add(pickFish(rng2, { waterId: "reed", depth: 2, phaseId: "night", baitId: "pearl" }).id);
  assert.ok(seen.has("lanterncat"));
  assert.ok(seen.size >= 3);
});

ok("weight and value scale sensibly", () => {
  const rng = makeRng(5);
  for (const f of FISH) {
    for (let i = 0; i < 40; i++) {
      const kg = rollWeight(rng, f);
      assert.ok(kg >= f.minKg - 0.01 && kg <= f.maxKg + 0.01, `${f.id} ${kg}`);
    }
    assert.ok(fishValue(f, f.maxKg) > fishValue(f, f.minKg), f.id);
    assert.ok(fishValue(f, f.minKg) >= 1);
  }
});

ok("better bait and rain shorten bite delay on average", () => {
  const avg = (opts) => {
    const rng = makeRng(123);
    let s = 0; for (let i = 0; i < 400; i++) s += biteDelay(rng, opts);
    return s / 400;
  };
  const fish = FISH[0];
  const plain = avg({ baitId: "crumb", weatherId: "clear", phaseId: "day", fish });
  const fancy = avg({ baitId: "pearl", weatherId: "rain", phaseId: "day", fish });
  assert.ok(fancy < plain * 0.6, `${fancy} vs ${plain}`);
});

ok("tension zones", () => {
  assert.equal(tensionZone(5), "slack");
  assert.equal(tensionZone(40), "perfect");
  assert.equal(tensionZone(70), "strained");
  assert.equal(tensionZone(95), "danger");
});

ok("skilled reeling catches a mid fish; perfect time earns bonus", () => {
  const fish = FISH.find(f => f.id === "mooncarp");
  const rng = makeRng(2024);
  const s = startFight(fish, 2.0, { rod: 1, reel: 1, line: 1 });
  let guard = 0;
  while (s.status === "fighting" && guard++ < 60 * 120) {
    // Skill: reel in the green, ease off before danger.
    stepFight(s, 1 / 60, s.tension < 68, rng);
  }
  assert.equal(s.status, "caught");
  assert.ok(s.perfectTime > 1, "spent time in perfect zone");
  assert.ok(perfectBonus(s) > 0 && perfectBonus(s) <= 60);
});

ok("holding reel forever snaps the line", () => {
  const fish = FISH.find(f => f.id === "stormtuna");
  const rng = makeRng(8);
  const s = startFight(fish, 12, { rod: 0, reel: 0, line: 0 });
  let guard = 0;
  while (s.status === "fighting" && guard++ < 60 * 60) stepFight(s, 1 / 60, true, rng);
  assert.equal(s.status, "snapped");
});

ok("never reeling lets the fish escape", () => {
  const fish = FISH.find(f => f.id === "reedperch");
  const rng = makeRng(11);
  const s = startFight(fish, 0.8, { rod: 0, reel: 0, line: 0 });
  let guard = 0;
  while (s.status === "fighting" && guard++ < 60 * 60) stepFight(s, 1 / 60, false, rng);
  assert.equal(s.status, "escaped");
});

ok("better line survives danger longer than cotton line", () => {
  const fish = FISH.find(f => f.id === "frostpike");
  const timeToSnap = (line) => {
    const rng = makeRng(31);
    const s = startFight(fish, 5, { rod: 0, reel: 0, line });
    let t = 0;
    while (s.status === "fighting" && t < 120) { stepFight(s, 1 / 60, true, rng); t += 1 / 60; }
    return t;
  };
  assert.ok(timeToSnap(3) > timeToSnap(0));
});

ok("shop economy: prices, max tier, affordability", () => {
  for (const g of GEAR) {
    assert.equal(gearPrice(g.id, g.tiers.length - 1), null);
    assert.ok(gearPrice(g.id, 0) > 0);
  }
  assert.ok(canBuy(100, 80));
  assert.ok(!canBuy(50, 80));
  assert.ok(!canBuy(9999, null));
  assert.equal(BAITS[0].price, 0);
  assert.ok(BAITS[3].rareMul > BAITS[0].rareMul);
});

ok("quests and day summary", () => {
  const log = [
    { fish: FISH[0], kg: 0.3, value: 5 },
    { fish: FISH[2], kg: 2.4, value: 40 },
    { fish: FISH[3], kg: 3.1, value: 70 },
  ];
  const sum = daySummary(log);
  assert.equal(sum.count, 3);
  assert.equal(sum.totalValue, 115);
  assert.equal(sum.best.fish.id, "lanterncat");
  assert.equal(sum.species, 3);
  assert.ok(questDone(QUESTS[0], log));           // catch 3
  assert.ok(questDone(QUESTS[1], log));           // over 2 kg
  assert.ok(questDone(QUESTS[2], log));           // rarity 3+
  assert.ok(!questDone(QUESTS[3], log));          // 150 value not reached
  assert.equal(questProgress(QUESTS[3], log), 115);
  assert.equal(daySummary([]).best, null);
});

ok("day phases advance dawn to night", () => {
  assert.equal(phaseForCast(0).id, "dawn");
  assert.equal(phaseForCast(4).id, "day");
  assert.equal(phaseForCast(8).id, "dusk");
  assert.equal(phaseForCast(CASTS_PER_DAY - 1).id, "night");
});

ok("full simulated day produces a plausible catch log", () => {
  const rng = makeRng(777);
  const log = [];
  for (let cast = 0; cast < CASTS_PER_DAY; cast++) {
    const phase = phaseForCast(cast);
    const power = 30 + rng() * 65;
    const fish = pickFish(rng, {
      waterId: WATERS[cast % 3].id, depth: depthFromPower(power),
      phaseId: phase.id, baitId: "worm",
    });
    const kg = rollWeight(rng, fish);
    const s = startFight(fish, kg, { rod: 1, reel: 1, line: 1 });
    let guard = 0;
    while (s.status === "fighting" && guard++ < 60 * 90)
      stepFight(s, 1 / 60, s.tension < 66, rng);
    if (s.status === "caught") log.push({ fish, kg, value: fishValue(fish, kg) + perfectBonus(s) });
  }
  assert.ok(log.length >= 6, `caught ${log.length}`);
  assert.ok(daySummary(log).totalValue > 80);
});

console.log(`\nAll ${passed} logic tests passed.`);
