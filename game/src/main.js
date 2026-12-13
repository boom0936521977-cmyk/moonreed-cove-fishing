// Moonreed Cove — game state machine, input and shot presets.
import { FISH, PHASES, WEATHERS, BAITS, GEAR } from "./data.js";
import {
  makeRng, depthFromPower, castDistance, pickFish, rollWeight, fishValue,
  biteDelay, startFight, stepFight, perfectBonus, gearPrice, questDone,
  phaseForCast, waterById, questByIndex, CASTS_PER_DAY,
} from "./logic.js";
import { draw, hitRegions, W, H } from "./render.js";
import { sfx, setSound, soundOn } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
const seed = parseInt(params.get("seed") || "7", 10) || 7;
const rng = makeRng(seed * 7919 + 13);

const S = {
  day: 1, castsUsed: 0, castsLeft: CASTS_PER_DAY,
  phase: PHASES[0], weather: WEATHERS[0], water: waterById("reed"),
  coins: 40, log: [], codex: {}, quest: questByIndex(0), questClaimed: false,
  mode: "aim", overlay: null, paused: false, sound: true, hover: null,
  power: 0, powerDir: 1, depth: 1, distance: 0,
  bobber: null, fishPos: null, fight: null, hooked: null,
  castT: 0, castFrom: null, castTo: null,
  waitTimer: 0, biteTimer: 0, banner: null, bannerTimer: 0,
  message: "A new dawn on Reedmoon Cove", submessage: "Hold SPACE or mouse to charge your cast",
  baitId: "crumb", ownedBaits: ["crumb"], gear: { rod: 0, reel: 0, line: 0 },
  reeling: false, reelTick: 0, questIndex: 0,
};

function setMessage(m, sub = "") { S.message = m; S.submessage = sub; }
function showBanner(title, sub, fish = null, secs = 2.8) {
  S.banner = { title, sub, fish }; S.bannerTimer = secs;
}

function refreshPhase() {
  const next = phaseForCast(S.castsUsed);
  if (next.id !== S.phase.id) {
    S.phase = next;
    S.weather = WEATHERS[Math.floor(rng() * WEATHERS.length)];
    if (next.id === "night") sfx.night();
  }
}

function beginCharge() {
  if (S.mode !== "aim" || S.overlay) return;
  S.mode = "charging"; S.power = 0; S.powerDir = 1;
  setMessage("Charging…", "Release in the gold zone for mid-water, push deep for giants");
}
function releaseCast() {
  if (S.mode !== "charging") return;
  S.depth = depthFromPower(S.power);
  S.distance = castDistance(S.power, S.gear.rod);
  S.castsUsed++; S.castsLeft = CASTS_PER_DAY - S.castsUsed;
  refreshPhase();
  const bx = Math.min(872, 360 + S.power * 5.1);
  const by = 458 + S.depth * 30;
  S.castFrom = { x: 285, y: 255 }; S.castTo = { x: bx, y: by };
  S.bobber = { ...S.castFrom }; S.castT = 0; S.mode = "casting";
  setMessage("", "");
  sfx.cast();
}
function landCast() {
  S.bobber = { ...S.castTo };
  S.hooked = pickFish(rng, { waterId: S.water.id, depth: S.depth, phaseId: S.phase.id, baitId: S.baitId });
  S.waitTimer = biteDelay(rng, { baitId: S.baitId, weatherId: S.weather.id, phaseId: S.phase.id, fish: S.hooked });
  S.mode = "waiting";
  setMessage("The bobber settles…", `${S.distance} m out in ${["shallow water", "mid-water", "the deep"][S.depth]}`);
  sfx.splash();
}
function strike() {
  if (S.mode === "waiting") {
    S.mode = "aim"; S.bobber = null;
    showBanner("Too early!", "You yanked the bait away. Wait for the !", null, 2.0);
    sfx.escape(); afterCast();
  } else if (S.mode === "bite") {
    const kg = rollWeight(rng, S.hooked);
    S.fight = startFight(S.hooked, kg, S.gear);
    S.fishPos = { x: 800, y: 472 };
    S.mode = "fight"; setMessage("", "");
    sfx.hook();
  }
}
function resolveFight() {
  const f = S.fight;
  if (f.status === "caught") {
    const value = fishValue(f.fish, f.kg);
    const bonus = perfectBonus(f);
    S.log.push({ fish: f.fish, kg: f.kg, value: value + bonus });
    S.coins += value + bonus;
    S.codex[f.fish.id] = (S.codex[f.fish.id] || 0) + 1;
    showBanner(
      `Caught a ${f.fish.name}!`,
      `${f.kg.toFixed(2)} kg  •  sold for 🪙 ${value}${bonus ? `  +  🪙 ${bonus} perfect-reel bonus` : ""}`,
      f.fish, 3.2
    );
    sfx.caught(f.fish.rarity); setTimeout(() => sfx.coin(), 350);
    if (!S.questClaimed && questDone(S.quest, S.log)) {
      S.questClaimed = true; S.coins += S.quest.reward;
      setTimeout(() => { showBanner("📜 Quest complete!", `+🪙 ${S.quest.reward} — ${S.quest.text}`, null, 2.6); sfx.quest(); }, 3300);
    }
  } else if (f.status === "snapped") {
    showBanner("💥 The line snapped!", "Release before the red zone cooks your line.", f.fish, 2.6);
    sfx.snap();
  } else {
    showBanner("It slipped the hook…", "Keep some tension on — slack line shakes hooks free.", f.fish, 2.6);
    sfx.escape();
  }
  S.fight = null; S.bobber = null; S.mode = "aim"; S.reeling = false;
  afterCast();
}
function afterCast() {
  if (S.castsLeft <= 0) {
    setTimeout(() => { if (!S.overlay) { S.overlay = "settle"; sfx.night(); } }, S.banner ? 3400 : 600);
    setMessage("The moon climbs. Time to settle up.", "");
  } else {
    setMessage(`${S.phase.name} on ${S.water.name}`, `${S.castsLeft} casts left today — hold to charge the next one`);
  }
}
function newDay() {
  S.day++; S.castsUsed = 0; S.castsLeft = CASTS_PER_DAY; S.log = [];
  S.phase = PHASES[0]; S.weather = WEATHERS[Math.floor(rng() * WEATHERS.length)];
  S.questIndex++; S.quest = questByIndex(S.questIndex); S.questClaimed = false;
  S.overlay = null; S.mode = "aim"; S.banner = null;
  setMessage(`Day ${S.day} — a fresh dawn`, "New quest in the side panel. Tight lines!");
}

function pressAction() {
  if (S.overlay || S.paused) return;
  if (S.mode === "aim") beginCharge();
  else if (S.mode === "waiting" || S.mode === "bite") strike();
  else if (S.mode === "fight") S.reeling = true;
}
function releaseAction() {
  if (S.mode === "charging") releaseCast();
  if (S.mode === "fight") S.reeling = false;
}

function handleButton(id) {
  sfx.click();
  if (id === "close") S.overlay = null;
  else if (id === "newday") newDay();
  else if (id === "sound") { S.sound = !S.sound; setSound(S.sound); }
  else if (["shop", "journal", "codex", "waters", "help"].includes(id)) S.overlay = id;
  else if (id.startsWith("bait:")) {
    const b = BAITS.find(x => "bait:" + x.id === id);
    if (S.ownedBaits.includes(b.id)) S.baitId = b.id;
    else if (S.coins >= b.price) { S.coins -= b.price; S.ownedBaits.push(b.id); S.baitId = b.id; sfx.coin(); }
    else showBanner("Not enough coins", `The ${b.name} costs 🪙 ${b.price}. Catch more fish!`, null, 2.0);
  } else if (id.startsWith("gear:")) {
    const g = GEAR.find(x => "gear:" + x.id === id);
    const price = gearPrice(g.id, S.gear[g.id]);
    if (price !== null && S.coins >= price) { S.coins -= price; S.gear[g.id]++; sfx.coin(); }
    else if (price !== null) showBanner("Not enough coins", `That upgrade costs 🪙 ${price}.`, null, 2.0);
  } else if (id.startsWith("water:")) {
    S.water = waterById(id.slice(6)); S.overlay = null;
    setMessage(`Now fishing ${S.water.name}`, S.water.blurb);
  }
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener("mousedown", (e) => {
  const p = canvasPos(e);
  const hit = hitRegions(S).find(r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
  if (hit) { handleButton(hit.id); return; }
  pressAction();
});
window.addEventListener("mouseup", releaseAction);
canvas.addEventListener("mousemove", (e) => {
  const p = canvasPos(e);
  const hit = hitRegions(S).find(r => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
  S.hover = hit ? hit.id : null;
  canvas.style.cursor = hit ? "pointer" : "default";
});
window.addEventListener("keydown", (e) => {
  if (e.code === "Space") { e.preventDefault(); if (!e.repeat) pressAction(); }
  else if (e.key === "Escape") S.overlay = null;
  else if (e.key === "p" || e.key === "P") S.paused = !S.paused;
  else if (e.key === "m" || e.key === "M") { S.sound = !S.sound; setSound(S.sound); }
  else if (e.key === "e" || e.key === "E") { if (!S.overlay) S.overlay = "settle"; }
  else if (!S.overlay && "sjgw h".includes(e.key.toLowerCase())) {
    const map = { s: "shop", j: "journal", g: "codex", w: "waters", h: "help" };
    S.overlay = map[e.key.toLowerCase()];
  }
});
window.addEventListener("keyup", (e) => {
  if (e.code === "Space") { e.preventDefault(); releaseAction(); }
});

function update(dt) {
  if (S.paused || S.overlay) return;
  if (S.banner) { S.bannerTimer -= dt; if (S.bannerTimer <= 0) S.banner = null; }
  if (S.mode === "charging") {
    S.power += S.powerDir * dt * 95;
    if (S.power >= 100) { S.power = 100; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.mode === "casting") {
    S.castT += dt / 0.75;
    const t = Math.min(1, S.castT);
    S.bobber.x = S.castFrom.x + (S.castTo.x - S.castFrom.x) * t;
    S.bobber.y = S.castFrom.y + (S.castTo.y - S.castFrom.y) * t - Math.sin(t * Math.PI) * 150;
    if (t >= 1) landCast();
  } else if (S.mode === "waiting") {
    S.waitTimer -= dt;
    if (S.waitTimer <= 0) {
      S.mode = "bite"; S.biteTimer = 0.95; setMessage("", "");
      sfx.bite();
    }
  } else if (S.mode === "bite") {
    S.biteTimer -= dt;
    if (S.biteTimer <= 0) {
      S.mode = "aim"; S.bobber = null;
      showBanner("Too late…", "It tasted the bait and vanished. Strike on the !", null, 2.2);
      sfx.escape(); afterCast();
    }
  } else if (S.mode === "fight" && S.fight) {
    stepFight(S.fight, dt, S.reeling, rng);
    const f = S.fight;
    S.fishPos.x = 350 + Math.max(0, f.distance / f.startDistance) * 500;
    S.fishPos.y = 472;
    if (S.reeling) {
      S.reelTick -= dt;
      if (S.reelTick <= 0) { sfx.reelTick(); S.reelTick = 0.09; }
      if (f.tension > 85 && Math.random() < dt * 3) sfx.creak();
    }
    if (f.status !== "fighting") resolveFight();
  }
}

// ---- Deterministic screenshot presets -------------------------------------
function presetLog(ids) {
  return ids.map(([id, kg]) => {
    const fish = FISH.find(f => f.id === id);
    return { fish, kg, value: fishValue(fish, kg) };
  });
}
function applyShot(name) {
  const baseLog = presetLog([
    ["silverminnow", 0.32], ["reedperch", 0.94], ["mooncarp", 2.41],
    ["bubblefin", 0.44], ["sunscale", 1.36],
  ]);
  S.log = baseLog;
  S.codex = { silverminnow: 3, reedperch: 2, mooncarp: 1, bubblefin: 4, sunscale: 1, lanterncat: 1, mirrortrout: 2, saltbass: 1 };
  S.coins = 342; S.day = 3; S.castsUsed = 9; S.castsLeft = 7;
  S.quest = questByIndex(3); S.questClaimed = false;
  if (name === "fight") {
    S.phase = PHASES[2]; S.weather = WEATHERS[1]; S.water = waterById("salt");
    const fish = FISH.find(f => f.id === "marshray");
    S.fight = startFight(fish, 8.4, { rod: 1, reel: 1, line: 1 });
    S.fight.tension = 58; S.fight.distance = 17; S.fight.stamina = 46; S.fight.perfectTime = 6;
    S.gear = { rod: 1, reel: 1, line: 1 }; S.baitId = "worm"; S.ownedBaits = ["crumb", "worm"];
    S.fishPos = { x: 648, y: 472 }; S.mode = "fight"; S.reeling = true;
    setMessage("", "");
  } else if (name === "bite") {
    S.phase = PHASES[0]; S.weather = WEATHERS[2]; S.water = waterById("reed");
    S.mode = "bite"; S.bobber = { x: 648, y: 488 }; S.depth = 1; S.distance = 64;
    S.power = 62; setMessage("", "");
  } else if (name === "shop") {
    S.phase = PHASES[1]; S.weather = WEATHERS[0]; S.water = waterById("pine");
    S.overlay = "shop"; S.gear = { rod: 1, reel: 1, line: 0 };
    S.baitId = "worm"; S.ownedBaits = ["crumb", "worm"];
  } else if (name === "codex") {
    S.phase = PHASES[3]; S.weather = WEATHERS[0]; S.water = waterById("reed");
    S.overlay = "codex";
    S.codex = { silverminnow: 5, reedperch: 3, mooncarp: 2, lanterncat: 1, pinegoby: 2, mirrortrout: 2, frostpike: 1, tidecrabfish: 3, saltbass: 2, bubblefin: 6, sunscale: 2, inkshadow: 1 };
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {
    draw(ctx, S, 2.35); // frozen, deterministic frame for screenshots
  } else {
    update(dt);
    draw(ctx, S, now / 1000);
  }
  requestAnimationFrame(frame);
}

if (shot) {
  applyShot(shot);
  const caption = document.querySelector("p");
  if (caption) caption.style.display = "none";
  document.body.style.alignItems = "flex-start";
}
window.__moonreed = { state: S, version: 1 };
requestAnimationFrame(frame);
