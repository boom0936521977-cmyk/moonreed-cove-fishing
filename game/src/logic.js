// Moonreed Cove — pure game logic. No DOM, no canvas: fully testable in Node.
import { FISH, WATERS, BAITS, GEAR, QUESTS, PHASES, WEATHERS } from "./data.js";

// Deterministic seeded RNG (mulberry32) so screenshots and tests are stable.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function depthFromPower(power) {
  // power 0..100 -> landing depth zone. Perfect band is mid-water.
  if (power < 38) return 0;
  if (power < 78) return 1;
  return 2;
}

export function castDistance(power, rodTier) {
  return Math.round(18 + power * 0.9 + rodTier * 9); // metres, for display
}

export function fishPool(waterId, depth, phaseId) {
  return FISH.filter(
    (f) => (f.water === waterId || f.water === "any") && Math.abs(f.depth - depth) <= 1
  ).map((f) => ({ fish: f, phaseBonus: f.phases.includes(phaseId) }));
}

// Weighted pick: exact depth and favourite phase raise odds; rarity lowers them.
export function pickFish(rng, { waterId, depth, phaseId, baitId }) {
  const bait = BAITS.find((b) => b.id === baitId) || BAITS[0];
  const pool = fishPool(waterId, depth, phaseId);
  let total = 0;
  const weights = pool.map(({ fish, phaseBonus }) => {
    let w = Math.pow(0.42, fish.rarity - 1) * 100;
    if (fish.depth === depth) w *= 2.2;
    if (phaseBonus) w *= 1.9; else w *= 0.35;
    if (fish.rarity >= 3) w *= bait.rareMul;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i].fish;
  }
  return pool[pool.length - 1].fish;
}

export function rollWeight(rng, fish) {
  // Skew toward small; rare big ones feel earned.
  const t = Math.pow(rng(), 1.6);
  return +(fish.minKg + t * (fish.maxKg - fish.minKg)).toFixed(2);
}

export function fishValue(fish, kg) {
  const sizeRatio = kg / Math.max(0.1, (fish.minKg + fish.maxKg) / 2);
  return Math.max(1, Math.round(fish.baseValue * (0.55 + sizeRatio * 0.75)));
}

// Seconds until a bite, shortened by bait and weather.
export function biteDelay(rng, { baitId, weatherId, phaseId, fish }) {
  const bait = BAITS.find((b) => b.id === baitId) || BAITS[0];
  const weather = WEATHERS.find((w) => w.id === weatherId) || WEATHERS[0];
  let base = 2.2 + rng() * 4.5;
  if (fish && fish.phases.includes(phaseId)) base *= 0.75;
  return Math.max(0.9, base / (bait.biteMul * weather.biteMul));
}

// ---- Fight simulation -----------------------------------------------------
// state: { tension 0..100, distance m, stamina 0..100, surge timer, redTime,
//          slackTime, perfectTime, status: fighting|caught|snapped|escaped }
export function startFight(fish, kg, gear) {
  return {
    fish, kg,
    tension: 32,
    distance: 26 + fish.strength * 4 + kg * 1.5,
    startDistance: 26 + fish.strength * 4 + kg * 1.5,
    stamina: 100,
    surge: 0, surgeTimer: 1.6,
    redTime: 0, slackTime: 0, perfectTime: 0, elapsed: 0,
    status: "fighting",
    gear: { rod: gear.rod || 0, reel: gear.reel || 0, line: gear.line || 0 },
  };
}

export function tensionZone(tension) {
  if (tension < 18) return "slack";
  if (tension < 62) return "perfect";
  if (tension < 85) return "strained";
  return "danger";
}

// Advance the fight by dt seconds. reeling = player holds reel input.
export function stepFight(s, dt, reeling, rng) {
  if (s.status !== "fighting") return s;
  s.elapsed += dt;
  // Fish surges: bursts of pulling power, weaker as stamina drains.
  s.surgeTimer -= dt;
  if (s.surgeTimer <= 0) {
    s.surge = (0.6 + rng() * 1.1) * (0.35 + (s.stamina / 100) * 0.85);
    s.surgeTimer = 1.1 + rng() * 1.8;
  }
  s.surge = Math.max(0, s.surge - dt * 0.9);
  const pull = s.fish.strength * 2.1 * (0.4 + s.surge);
  if (reeling) {
    s.tension += (16 + pull) * dt;
    const reelSpeed = 3.2 + s.gear.reel * 1.1;
    const zone = tensionZone(s.tension);
    if (zone === "perfect") {
      s.distance -= reelSpeed * dt;
      s.stamina -= (7 + s.gear.reel * 1.6) * dt;
      s.perfectTime += dt;
    } else if (zone === "strained") {
      s.distance -= reelSpeed * 0.55 * dt;
      s.stamina -= 4.5 * dt;
    } else if (zone === "slack") {
      s.distance -= reelSpeed * 0.4 * dt;
    }
  } else {
    s.tension -= (26 - s.gear.line * 2) * dt;
    s.distance += s.fish.strength * 0.55 * (0.4 + s.surge) * dt; // fish runs
    s.stamina = Math.min(100, s.stamina + 1.1 * dt);
  }
  s.tension = Math.max(0, Math.min(108, s.tension));
  const zone = tensionZone(s.tension);
  // Danger: sustained red tension snaps the line (better line lasts longer).
  if (zone === "danger") {
    s.redTime += dt;
    if (s.redTime > 0.85 + s.gear.line * 0.45) s.status = "snapped";
  } else s.redTime = Math.max(0, s.redTime - dt * 2);
  // Slack: too loose for too long and the hook shakes free.
  if (zone === "slack" && s.elapsed > 1.2) {
    s.slackTime += dt;
    if (s.slackTime > 2.6) s.status = "escaped";
  } else s.slackTime = Math.max(0, s.slackTime - dt * 2);
  if (s.stamina <= 0) s.distance -= 6 * dt; // exhausted fish comes in
  if (s.distance <= 0 && s.status === "fighting") s.status = "caught";
  return s;
}

export function perfectBonus(s) {
  // Reward for time spent reeling in the green zone.
  return Math.min(60, Math.round(s.perfectTime * 4));
}

// ---- Economy / progression -------------------------------------------------
export function gearPrice(gearId, currentTier) {
  const g = GEAR.find((x) => x.id === gearId);
  if (!g || currentTier >= g.tiers.length - 1) return null;
  return g.prices[currentTier + 1];
}

export function canBuy(coins, price) {
  return price !== null && coins >= price;
}

export function questProgress(quest, dayLog) {
  const count = dayLog.length;
  const totalValue = dayLog.reduce((a, c) => a + c.value, 0);
  const maxKg = dayLog.reduce((a, c) => Math.max(a, c.kg), 0);
  const maxRarity = dayLog.reduce((a, c) => Math.max(a, c.fish.rarity), 0);
  switch (quest.kind) {
    case "count": return Math.min(quest.target, count);
    case "weight": return Math.min(quest.target, +maxKg.toFixed(2));
    case "rarity": return Math.min(quest.target, maxRarity);
    case "value": return Math.min(quest.target, totalValue);
    default: return 0;
  }
}

export function questDone(quest, dayLog) {
  return questProgress(quest, dayLog) >= quest.target;
}

export function daySummary(dayLog) {
  return {
    count: dayLog.length,
    totalKg: +dayLog.reduce((a, c) => a + c.kg, 0).toFixed(2),
    totalValue: dayLog.reduce((a, c) => a + c.value, 0),
    best: dayLog.length ? dayLog.reduce((a, c) => (c.value > a.value ? c : a)) : null,
    species: new Set(dayLog.map((c) => c.fish.id)).size,
  };
}

// Time advances one phase every few casts; a day is 16 casts of energy.
export const CASTS_PER_DAY = 16;
export function phaseForCast(castsUsed) {
  return PHASES[Math.min(PHASES.length - 1, Math.floor(castsUsed / 4))];
}

export function waterById(id) { return WATERS.find((w) => w.id === id) || WATERS[0]; }
export function questByIndex(i) { return QUESTS[i % QUESTS.length]; }
