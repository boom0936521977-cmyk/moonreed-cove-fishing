// Moonreed Cove — all artwork is original canvas drawing. No image assets.
import { FISH, WATERS, BAITS, GEAR, RARITY_NAMES, DEPTH_NAMES } from "./data.js";
import { tensionZone, daySummary, questProgress, gearPrice } from "./logic.js";

export const W = 1280, H = 720, SCENE_W = 918;

export function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function txt(c, s, x, y, size = 18, color = "#fff", align = "left", weight = 700) {
  c.fillStyle = color; c.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
function panel(c, x, y, w, h, fill = "rgba(16,34,52,0.88)") {
  rr(c, x, y, w, h, 14); c.fillStyle = fill; c.fill();
  c.strokeStyle = "rgba(255,255,255,0.25)"; c.lineWidth = 1.5; c.stroke();
}

// Clickable regions, shared by drawing and input handling.
export function hitRegions(S) {
  const regs = [];
  const bx = 940, bw = 152, bh = 44;
  const labels = [
    ["shop", "🛒 Shop"], ["journal", "📓 Journal"],
    ["codex", "🐟 Fish Guide"], ["waters", "🗺 Waters"],
    ["help", "❓ Help"], ["sound", S.sound ? "🔊 Sound On" : "🔇 Sound Off"],
  ];
  labels.forEach(([id, label], i) => {
    regs.push({ id, label, x: bx + (i % 2) * (bw + 12), y: 548 + Math.floor(i / 2) * (bh + 8), w: bw, h: bh });
  });
  if (S.overlay === "shop") {
    BAITS.forEach((b, i) => regs.push({ id: "bait:" + b.id, x: 150, y: 150 + i * 62, w: 430, h: 54 }));
    GEAR.forEach((g, i) => regs.push({ id: "gear:" + g.id, x: 620, y: 150 + i * 84, w: 500, h: 74 }));
    regs.push({ id: "close", x: 560, y: 622, w: 160, h: 46 });
  }
  if (S.overlay === "waters") {
    WATERS.forEach((w, i) => regs.push({ id: "water:" + w.id, x: 120 + i * 360, y: 190, w: 330, h: 330 }));
    regs.push({ id: "close", x: 560, y: 622, w: 160, h: 46 });
  }
  if (S.overlay === "journal" || S.overlay === "codex" || S.overlay === "help" || S.overlay === "settle") {
    regs.push({ id: S.overlay === "settle" ? "newday" : "close", x: 540, y: 622, w: 200, h: 46 });
  }
  return regs;
}

export function drawFish(c, fish, x, y, len, flip = 1, angle = 0, alpha = 1) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(flip, 1); c.globalAlpha = alpha;
  const h = len * 0.36;
  // tail
  c.fillStyle = fish.accent;
  c.beginPath(); c.moveTo(-len * 0.42, 0); c.lineTo(-len * 0.72, -h * 0.75);
  c.lineTo(-len * 0.62, 0); c.lineTo(-len * 0.72, h * 0.75); c.closePath(); c.fill();
  // body
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, fish.color); g.addColorStop(1, fish.accent);
  c.fillStyle = g;
  c.beginPath(); c.ellipse(0, 0, len / 2, h / 2, 0, 0, Math.PI * 2); c.fill();
  // dorsal + side fin
  c.fillStyle = fish.accent;
  c.beginPath(); c.moveTo(-len * 0.1, -h * 0.42); c.quadraticCurveTo(len * 0.08, -h * 0.95, len * 0.24, -h * 0.4);
  c.closePath(); c.fill();
  c.beginPath(); c.ellipse(len * 0.05, h * 0.18, len * 0.13, h * 0.22, 0.6, 0, Math.PI * 2); c.fill();
  // stripes / scales
  c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = Math.max(1.5, len * 0.02);
  for (let i = -1; i <= 1; i++) {
    c.beginPath(); c.arc(i * len * 0.16, 0, h * 0.34, -1.1, 1.1); c.stroke();
  }
  // gill + eye + mouth
  c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = Math.max(1.5, len * 0.018);
  c.beginPath(); c.arc(len * 0.28, 0, h * 0.36, -1.2, 1.2); c.stroke();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(len * 0.36, -h * 0.14, len * 0.055, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#14202e"; c.beginPath(); c.arc(len * 0.38, -h * 0.14, len * 0.03, 0, Math.PI * 2); c.fill();
  c.strokeStyle = "rgba(0,0,0,0.5)";
  c.beginPath(); c.arc(len * 0.47, h * 0.08, len * 0.05, 0.4, 2.2); c.stroke();
  c.restore();
}

function drawSky(c, S, t) {
  const ph = S.phase;
  const g = c.createLinearGradient(0, 0, 0, 430);
  g.addColorStop(0, ph.sky[1]); g.addColorStop(1, ph.sky[0]);
  c.fillStyle = g; c.fillRect(0, 0, SCENE_W, 440);
  // sun / moon
  const sx = ph.id === "dawn" ? 700 : ph.id === "day" ? 760 : ph.id === "dusk" ? 640 : 720;
  const sy = ph.id === "day" ? 95 : ph.id === "night" ? 90 : 250;
  const glow = c.createRadialGradient(sx, sy, 10, sx, sy, 150);
  glow.addColorStop(0, ph.sun); glow.addColorStop(1, "rgba(255,255,255,0)");
  c.globalAlpha = 0.55; c.fillStyle = glow; c.fillRect(sx - 160, sy - 160, 320, 320); c.globalAlpha = 1;
  c.fillStyle = ph.sun; c.beginPath(); c.arc(sx, sy, ph.id === "night" ? 34 : 44, 0, Math.PI * 2); c.fill();
  if (ph.id === "night") {
    c.fillStyle = ph.sky[1]; c.beginPath(); c.arc(sx + 16, sy - 8, 30, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fff";
    for (let i = 0; i < 70; i++) {
      const x = (i * 137.5) % SCENE_W, y = (i * 61.3) % 300;
      c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i));
      c.fillRect(x, y, 2.4, 2.4);
    }
    c.globalAlpha = 1;
  }
  // clouds
  c.fillStyle = ph.id === "night" ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.75)";
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 300 + t * (6 + i * 2)) % (SCENE_W + 240)) - 120, cy = 70 + i * 42;
    c.beginPath();
    c.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    c.ellipse(cx + 42, cy + 6, 46, 16, 0, 0, Math.PI * 2);
    c.ellipse(cx - 44, cy + 7, 42, 15, 0, 0, Math.PI * 2);
    c.fill();
  }
  // far hills + pine silhouettes
  c.fillStyle = ph.id === "night" ? "#22344f" : "#5d7d8a";
  c.beginPath(); c.moveTo(0, 430);
  c.quadraticCurveTo(180, 300, 380, 395); c.quadraticCurveTo(560, 320, 740, 400);
  c.quadraticCurveTo(840, 355, SCENE_W, 405); c.lineTo(SCENE_W, 440); c.lineTo(0, 440); c.fill();
  c.fillStyle = ph.id === "night" ? "#16263c" : "#3d5c52";
  for (let i = 0; i < 16; i++) {
    const x = 30 + i * 58, base = 432, hgt = 52 + ((i * 37) % 46);
    c.beginPath(); c.moveTo(x, base - hgt); c.lineTo(x - 15, base); c.lineTo(x + 15, base); c.fill();
    c.fillRect(x - 2.5, base - 8, 5, 10);
  }
}

function drawWater(c, S, t) {
  const ph = S.phase;
  const g = c.createLinearGradient(0, 430, 0, H);
  g.addColorStop(0, ph.water[0]); g.addColorStop(1, ph.water[1]);
  c.fillStyle = g; c.fillRect(0, 430, SCENE_W, H - 430);
  // sun glitter path
  c.fillStyle = ph.sun;
  for (let i = 0; i < 46; i++) {
    const y = 442 + i * 6;
    const spread = 26 + i * 2.6;
    const x = 660 + Math.sin(i * 2.7 + t * 2) * spread * 0.55;
    c.globalAlpha = 0.28 - i * 0.004;
    c.fillRect(x - spread / 2, y, spread, 2.6);
  }
  c.globalAlpha = 1;
  // wave strokes
  c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = 452 + row * 38;
    for (let i = 0; i < 9; i++) {
      const x = ((i * 127 + row * 53 + t * (14 + row * 3)) % (SCENE_W + 80)) - 40;
      c.beginPath(); c.arc(x, y, 17, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    }
  }
  // underwater shadow fish drifting
  for (let i = 0; i < 5; i++) {
    const fx = ((t * (16 + i * 5) + i * 230) % (SCENE_W + 160)) - 80;
    const fy = 520 + i * 34 + Math.sin(t * 1.6 + i * 2) * 7;
    drawFish(c, FISH[(i * 3 + S.day) % FISH.length], fx, fy, 62 + i * 9, 1, Math.sin(t * 2 + i) * 0.07, 0.30);
  }
  // reeds at edges
  for (const side of [0, 1]) {
    for (let i = 0; i < 14; i++) {
      const x = side ? SCENE_W - 8 - i * 7 : 8 + i * 7;
      const hgt = 90 + ((i * 29) % 70);
      const sway = Math.sin(t * 1.4 + i) * 5;
      c.strokeStyle = S.phase.id === "night" ? "#2c4a3a" : "#4a7c4f"; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x, 560); c.quadraticCurveTo(x + sway, 560 - hgt * 0.6, x + sway * 1.7, 560 - hgt); c.stroke();
      if (i % 3 === 0) { c.fillStyle = "#8a5a3a"; c.fillRect(x + sway * 1.7 - 4, 548 - hgt, 8, 26); }
    }
  }
  if (S.weather.id === "rain") {
    c.strokeStyle = "rgba(200,225,255,0.55)"; c.lineWidth = 1.6;
    for (let i = 0; i < 90; i++) {
      const x = (i * 97 + t * 260) % SCENE_W, y = (i * 53 + t * 420) % 700;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y + 17); c.stroke();
    }
  }
}

function rodTip(S, t) {
  const bend = S.mode === "fight" && S.fight ? S.fight.tension / 100 * 46 : S.mode === "charging" ? S.power * 0.28 : 6;
  return { x: 268 + bend * 0.4, y: 268 + bend + Math.sin(t * 1.8) * 2 };
}

function drawFisher(c, S, t) {
  // dock
  c.fillStyle = "#7a5a3d"; c.fillRect(0, 512, 300, 18);
  c.fillStyle = "#64482f";
  for (let i = 0; i < 6; i++) c.fillRect(8 + i * 50, 512, 4, 18);
  c.fillRect(28, 530, 14, 96); c.fillRect(240, 530, 14, 96);
  c.fillStyle = "#8a6a48"; c.fillRect(0, 504, 300, 10);
  // bucket with caught fish tails
  c.fillStyle = "#b8574d"; c.beginPath();
  c.moveTo(52, 462); c.lineTo(108, 462); c.lineTo(100, 506); c.lineTo(60, 506); c.closePath(); c.fill();
  c.fillStyle = "#96463f"; c.fillRect(50, 456, 60, 9);
  if (S.log.length) drawFish(c, S.log[S.log.length - 1].fish, 80, 452, 52, 1, -0.7);
  // fisher: legs, coat, head, hat, arm to rod
  const fx = 178, fy = 504;
  c.strokeStyle = "#33415c"; c.lineWidth = 15; c.lineCap = "round";
  c.beginPath(); c.moveTo(fx, fy - 66); c.lineTo(fx - 14, fy - 4); c.stroke();
  c.beginPath(); c.moveTo(fx, fy - 66); c.lineTo(fx + 20, fy - 4); c.stroke();
  c.fillStyle = "#e07a4f"; rr(c, fx - 24, fy - 138, 50, 80, 16); c.fill(); // coat
  c.fillStyle = "#c95f38"; rr(c, fx - 24, fy - 82, 50, 12, 6); c.fill();
  c.fillStyle = "#f2c49b"; c.beginPath(); c.arc(fx + 2, fy - 158, 21, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#f5d76e"; c.beginPath(); c.ellipse(fx + 2, fy - 172, 36, 9, 0, 0, Math.PI * 2); c.fill();
  rr(c, fx - 17, fy - 196, 38, 26, 9); c.fillStyle = "#e8c84f"; c.fill();
  c.fillStyle = "#33415c"; c.beginPath(); c.arc(fx + 12, fy - 158, 3.2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = "#a86a4a"; c.lineWidth = 3;
  c.beginPath(); c.arc(fx + 10, fy - 148, 7, 0.3, 1.6); c.stroke();
  const tip = rodTip(S, t);
  const hand = { x: fx + 34, y: fy - 112 };
  c.strokeStyle = "#e07a4f"; c.lineWidth = 13;
  c.beginPath(); c.moveTo(fx + 16, fy - 124); c.lineTo(hand.x, hand.y); c.stroke();
  // rod
  c.strokeStyle = "#5a4030"; c.lineWidth = 5;
  c.beginPath(); c.moveTo(hand.x - 26, hand.y + 16);
  c.quadraticCurveTo(hand.x + 46, hand.y - 66, tip.x, tip.y); c.stroke();
  c.fillStyle = "#c9a84c"; c.beginPath(); c.arc(hand.x + 4, hand.y + 12, 9, 0, Math.PI * 2); c.fill();
  return { tip, hand };
}

function drawLineAndBobber(c, S, t, tip) {
  if (S.mode === "aim" || S.mode === "charging") {
    // lure dangling from rod tip
    const lx = tip.x + Math.sin(t * 2.2) * 6, ly = tip.y + 52;
    c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(tip.x, tip.y); c.lineTo(lx, ly); c.stroke();
    c.fillStyle = "#e8452c"; c.beginPath(); c.arc(lx, ly + 5, 7, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(lx, ly, 7, Math.PI, Math.PI * 2); c.fill();
    return;
  }
  const rawTarget = S.mode === "fight" && S.fight ? S.fishPos : S.bobber;
  if (!rawTarget) return;
  // In a fight the line ends at the fish's mouth, not its centre.
  const target = S.mode === "fight" && S.fight
    ? { x: rawTarget.x - 112, y: rawTarget.y - 16 } : rawTarget;
  const sag = S.mode === "fight" ? Math.max(2, 26 - S.fight.tension * 0.26) : 42;
  c.strokeStyle = S.mode === "fight" && S.fight && tensionZone(S.fight.tension) === "danger"
    ? "#ff5a4c" : "rgba(255,255,255,0.9)";
  c.lineWidth = S.mode === "fight" ? 2.4 : 1.8;
  c.beginPath(); c.moveTo(tip.x, tip.y);
  c.quadraticCurveTo((tip.x + target.x) / 2, Math.min(tip.y, target.y) + sag, target.x, target.y);
  c.stroke();
  if (S.mode === "casting") {
    c.fillStyle = "#e8452c"; c.beginPath(); c.arc(target.x, target.y, 7, 0, Math.PI * 2); c.fill();
    return;
  }
  if (S.mode === "waiting" || S.mode === "bite") {
    const dip = S.mode === "bite" ? 9 + Math.sin(t * 26) * 4 : Math.sin(t * 2.4) * 3;
    // ripples
    c.strokeStyle = "rgba(255,255,255,0.65)"; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = 14 + ((t * 26 + i * 16) % 48);
      c.globalAlpha = 0.7 - r / 80;
      c.beginPath(); c.ellipse(target.x, target.y + 8, r, r * 0.3, 0, 0, Math.PI * 2); c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = "#e8452c"; c.beginPath(); c.arc(target.x, target.y + dip, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(target.x, target.y + dip, 10, Math.PI, Math.PI * 2); c.fill();
    c.fillStyle = "#ffd94c"; c.fillRect(target.x - 1.6, target.y + dip - 24, 3.2, 15);
    if (S.mode === "bite") {
      const pulse = 1 + Math.sin(t * 14) * 0.14;
      c.save(); c.translate(target.x, target.y - 74); c.scale(pulse, pulse);
      c.fillStyle = "#ffd94c"; c.beginPath(); c.arc(0, 0, 27, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#e8452c"; c.lineWidth = 4; c.stroke();
      txt(c, "!", 0, 2, 40, "#c22e1c", "center", 900);
      c.restore();
      c.font = '900 27px "Segoe UI", system-ui, sans-serif';
      c.textAlign = "center"; c.textBaseline = "middle";
      c.strokeStyle = "rgba(90,40,10,0.85)"; c.lineWidth = 6;
      c.strokeText("BITE! Press SPACE / Click!", target.x, target.y - 122);
      txt(c, "BITE! Press SPACE / Click!", target.x, target.y - 122, 27, "#fff", "center", 900);
    }
  }
  if (S.mode === "fight" && S.fight) {
    const f = S.fight;
    const leap = Math.max(0, Math.sin(t * 2.6)) ** 3;
    const fy = rawTarget.y - leap * 86;
    // splash
    c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 2.6;
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * (0.15 + i * 0.1);
      const r = 26 + leap * 40 + Math.sin(t * 9 + i) * 6;
      c.beginPath();
      c.moveTo(rawTarget.x, rawTarget.y + 6);
      c.lineTo(rawTarget.x + Math.cos(a) * r, rawTarget.y + 6 + Math.sin(a) * r * 0.8);
      c.stroke();
    }
    c.beginPath(); c.ellipse(rawTarget.x, rawTarget.y + 8, 58 + leap * 30, 15, 0, 0, Math.PI * 2); c.stroke();
    const len = 120 + Math.min(150, f.kg * 13);
    drawFish(c, f.fish, rawTarget.x, fy, len, -1, -0.32 - leap * 0.35);
    // hook sparkle at mouth
    c.fillStyle = "#ffe98a";
    c.beginPath(); c.arc(rawTarget.x - len * 0.46, fy - 8, 5 + Math.sin(t * 10) * 2, 0, Math.PI * 2); c.fill();
  }
}

function drawBottomBar(c, S, t) {
  const x = 28, y = 640, w = 862;
  if (S.mode === "aim" || S.mode === "charging") {
    panel(c, x, y - 8, w, 66);
    txt(c, S.mode === "charging" ? "Release to cast!" : "Hold SPACE / mouse to charge your cast", x + 18, y + 12, 22, "#fff");
    // power bar with depth zones
    const bx = x + 18, bw = w - 36, by = y + 30;
    const zones = [["#7fc98f", 0, 0.38, "SHALLOW"], ["#ffd94c", 0.38, 0.78, "MID-WATER ★"], ["#5a8fd6", 0.78, 1, "DEEP"]];
    for (const [col, a, b, label] of zones) {
      c.fillStyle = col; rr(c, bx + bw * a, by, bw * (b - a) - 3, 20, 6); c.fill();
      txt(c, label, bx + bw * (a + b) / 2, by + 11, 13, "#17304a", "center", 900);
    }
    if (S.mode === "charging") {
      const px = bx + bw * S.power / 100;
      c.fillStyle = "#fff"; c.beginPath();
      c.moveTo(px, by - 8); c.lineTo(px - 9, by - 22); c.lineTo(px + 9, by - 22); c.fill();
      c.fillRect(px - 2, by - 4, 4, 28);
    }
  } else if (S.mode === "fight" && S.fight) {
    const f = S.fight, zone = tensionZone(f.tension);
    panel(c, x, y - 34, w, 92);
    txt(c, `🎣 ${f.fish.name}  ${f.kg.toFixed(2)} kg`, x + 18, y - 14, 23, "#ffd94c");
    txt(c, `${Math.max(0, f.distance).toFixed(0)} m to shore`, x + w - 18, y - 14, 20, "#fff", "right");
    const bx = x + 18, bw = w - 36, by = y + 6;
    const segs = [["#9aa7b4", 0, 0.18, "SLACK"], ["#58c96b", 0.18, 0.62, "PERFECT — REEL!"], ["#ffd94c", 0.62, 0.85, "STRAINED"], ["#ff5a4c", 0.85, 1, "DANGER!"]];
    for (const [col, a, b, label] of segs) {
      c.fillStyle = col; rr(c, bx + bw * a, by, bw * (b - a) - 3, 24, 6); c.fill();
      txt(c, label, bx + bw * (a + b) / 2, by + 13, 13.5, "#17304a", "center", 900);
    }
    const px = bx + bw * Math.min(100, f.tension) / 100;
    c.fillStyle = "#fff"; c.strokeStyle = "#17304a"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(px, by - 4); c.lineTo(px - 10, by - 20); c.lineTo(px + 10, by - 20); c.closePath(); c.fill(); c.stroke();
    c.fillRect(px - 2, by, 4, 24);
    const hint = zone === "danger" ? "⚠ RELEASE! Line about to snap!"
      : zone === "slack" ? "Too slack — hold to reel or it escapes!"
      : S.reeling ? "Reeling… watch the tension!" : "Hold SPACE / mouse to reel — release to ease tension";
    txt(c, hint, x + w / 2, y + 44, 19, zone === "danger" ? "#ff8a7a" : "#d8ecf5", "center");
    // fish stamina
    txt(c, "fish stamina", x + 430, y - 30, 11.5, "#f5c8a8", "center", 600);
    c.fillStyle = "rgba(255,255,255,0.25)"; rr(c, x + 330, y - 24, 200, 12, 6); c.fill();
    c.fillStyle = "#ff9f6b"; rr(c, x + 330, y - 24, 200 * Math.max(0, f.stamina) / 100, 12, 6); c.fill();
  } else if (S.mode === "waiting" || S.mode === "bite") {
    panel(c, x, y - 8, w, 66, S.mode === "bite" ? "rgba(120,52,16,0.92)" : undefined);
    if (S.mode === "bite") {
      txt(c, "⚡ BITE! Strike NOW — SPACE or click!", x + 18, y + 12, 25, "#ffd94c");
      txt(c, `Cast power ${Math.round(S.power)}%  •  ${DEPTH_NAMES[S.depth]}  •  ${S.distance} m out — the window is closing!`, x + 18, y + 42, 17, "#ffe8d8", "left", 600);
    } else {
      txt(c, `Waiting for a bite…  ${DEPTH_NAMES[S.depth]}  •  ${S.distance} m out`, x + 18, y + 12, 22, "#fff");
      txt(c, "Watch the bobber. Strike the instant it plunges — too early scares the fish!", x + 18, y + 40, 17, "#bcd8e8", "left", 600);
    }
  } else if (S.mode === "casting") {
    panel(c, x, y - 8, w, 66);
    txt(c, "Casting…", x + 18, y + 24, 24, "#fff");
  }
}

function drawSidePanel(c, S) {
  const x = SCENE_W, w = W - SCENE_W;
  const g = c.createLinearGradient(x, 0, W, 0);
  g.addColorStop(0, "#1d3550"); g.addColorStop(1, "#14263c");
  c.fillStyle = g; c.fillRect(x, 0, w, H);
  c.fillStyle = "#ffd94c"; c.fillRect(x, 0, 3, H);
  txt(c, "🌙 MOONREED", x + w / 2, 34, 30, "#ffd94c", "center", 900);
  txt(c, "C O V E", x + w / 2, 66, 21, "#fff", "center", 900);
  const sum = daySummary(S.log);
  const rows = [
    [`Day ${S.day}`, `${S.phase.name} ${S.weather.icon} ${S.weather.name}`],
    [S.water.name, `${S.castsLeft} casts left`],
    [`🪙 ${S.coins} coins`, `Bait: ${(BAITS.find(b => b.id === S.baitId) || BAITS[0]).name}`],
  ];
  rows.forEach((r, i) => {
    txt(c, r[0], x + 20, 104 + i * 30, 18.5, "#fff");
    txt(c, r[1], x + w - 20, 104 + i * 30, 17, "#a8c8e0", "right", 600);
  });
  // today's catch box — the headline numbers
  panel(c, x + 16, 196, w - 32, 104, "rgba(255,217,76,0.13)");
  txt(c, "TODAY'S CATCH", x + w / 2, 218, 16, "#ffd94c", "center", 900);
  txt(c, `🐟 ${sum.count} fish`, x + 34, 250, 25, "#fff");
  txt(c, `${sum.totalKg} kg`, x + w - 34, 250, 22, "#d8ecf5", "right");
  txt(c, `Today's value: 🪙 ${sum.totalValue}`, x + w / 2, 282, 22, "#ffd94c", "center", 900);
  // quest
  const q = S.quest;
  panel(c, x + 16, 310, w - 32, 62, "rgba(88,201,107,0.14)");
  txt(c, "📜 Quest: " + q.text, x + 30, 332, 16.5, "#c8f0d0");
  txt(c, `Progress ${questProgress(q, S.log)} / ${q.target}   Reward 🪙 ${q.reward}${S.questClaimed ? "  ✓ done" : ""}`, x + 30, 356, 16, "#fff", "left", 600);
  // recent log
  txt(c, "Catch log", x + 20, 392, 18, "#ffd94c");
  const recent = S.log.slice(-4).reverse();
  if (!recent.length) txt(c, "No fish yet — cast your line!", x + 20, 420, 16.5, "#a8c8e0", "left", 600);
  recent.forEach((entry, i) => {
    const y = 420 + i * 30;
    c.fillStyle = entry.fish.color; c.beginPath(); c.arc(x + 30, y, 8, 0, Math.PI * 2); c.fill();
    txt(c, `${entry.fish.name} ${"★".repeat(entry.fish.rarity)}`, x + 46, y, 16.5, "#fff", "left", 600);
    txt(c, `${entry.kg.toFixed(2)}kg 🪙${entry.value}`, x + w - 20, y, 15.5, "#ffd94c", "right", 600);
  });
  // buttons
  for (const r of hitRegions(S)) {
    if (r.y < 540) continue;
    rr(c, r.x, r.y, r.w, r.h, 11);
    c.fillStyle = S.hover === r.id ? "#2e5a86" : "#24466a"; c.fill();
    c.strokeStyle = "rgba(255,255,255,0.3)"; c.lineWidth = 1.4; c.stroke();
    txt(c, r.label, r.x + r.w / 2, r.y + r.h / 2 + 1, 18, "#fff", "center");
  }
}

function drawBanner(c, S) {
  if (!S.banner) return;
  const { title, sub, fish } = S.banner;
  panel(c, 190, 96, 540, fish ? 150 : 110, "rgba(16,34,52,0.93)");
  if (fish) drawFish(c, fish, 460, 140, 170, 1, -0.08);
  txt(c, title, 460, fish ? 208 : 140, 30, "#ffd94c", "center", 900);
  if (sub) txt(c, sub, 460, fish ? 234 : 172, 19, "#fff", "center", 600);
}

function overlayShell(c, title) {
  c.fillStyle = "rgba(8,18,30,0.78)"; c.fillRect(0, 0, W, H);
  panel(c, 70, 46, W - 140, H - 92, "#18314c");
  txt(c, title, W / 2, 92, 36, "#ffd94c", "center", 900);
}
function closeButton(c, S, label = "Close  (Esc)") {
  for (const r of hitRegions(S)) {
    if (r.id !== "close" && r.id !== "newday") continue;
    rr(c, r.x, r.y, r.w, r.h, 12);
    c.fillStyle = S.hover === r.id ? "#58c96b" : "#3d9b52"; c.fill();
    txt(c, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 20, "#fff", "center", 900);
  }
}

function drawShop(c, S) {
  overlayShell(c, "🛒 Tackle Shop");
  txt(c, `Your coins: 🪙 ${S.coins}   •   Fish sell automatically when caught`, W / 2, 128, 19, "#d8ecf5", "center", 600);
  txt(c, "BAIT", 150, 142 - 14, 1, "rgba(0,0,0,0)");
  for (const r of hitRegions(S)) {
    if (r.id.startsWith("bait:")) {
      const b = BAITS.find(x => "bait:" + x.id === r.id);
      const owned = S.ownedBaits.includes(b.id), active = S.baitId === b.id;
      rr(c, r.x, r.y, r.w, r.h, 12);
      c.fillStyle = active ? "#2e6b46" : S.hover === r.id ? "#2e5a86" : "#24466a"; c.fill();
      c.strokeStyle = active ? "#58c96b" : "rgba(255,255,255,0.3)"; c.lineWidth = 2; c.stroke();
      txt(c, `${b.name}${active ? "  ✓ in use" : owned ? "  (owned)" : ""}`, r.x + 18, r.y + 19, 20, "#fff");
      txt(c, b.blurb, r.x + 18, r.y + 41, 15.5, "#a8c8e0", "left", 600);
      txt(c, owned ? "" : `🪙 ${b.price}`, r.x + r.w - 18, r.y + 27, 20, "#ffd94c", "right", 900);
    }
    if (r.id.startsWith("gear:")) {
      const g = GEAR.find(x => "gear:" + x.id === r.id);
      const tier = S.gear[g.id], price = gearPrice(g.id, tier);
      rr(c, r.x, r.y, r.w, r.h, 12);
      c.fillStyle = S.hover === r.id ? "#2e5a86" : "#24466a"; c.fill();
      c.strokeStyle = "rgba(255,255,255,0.3)"; c.lineWidth = 1.6; c.stroke();
      txt(c, `${g.name}: ${g.tiers[tier]}`, r.x + 18, r.y + 22, 20, "#fff");
      txt(c, g.blurb, r.x + 18, r.y + 48, 15.5, "#a8c8e0", "left", 600);
      txt(c, "●".repeat(tier + 1) + "○".repeat(g.tiers.length - tier - 1), r.x + r.w - 18, r.y + 22, 18, "#ffd94c", "right");
      txt(c, price === null ? "MAX" : `Upgrade 🪙 ${price}`, r.x + r.w - 18, r.y + 50, 18, "#ffd94c", "right", 900);
    }
  }
  // Today's catch log strip: what today's fish earned, funding the upgrades.
  const sum = daySummary(S.log);
  panel(c, 150, 428, 980, 138, "rgba(255,217,76,0.10)");
  txt(c, `📓 Today's catch log — 🐟 ${sum.count} fish  •  ${sum.totalKg} kg  •  Today's value 🪙 ${sum.totalValue}`, 176, 456, 21, "#ffd94c");
  const recent = S.log.slice(-6);
  if (!recent.length) txt(c, "No fish yet today — your log will fill up here.", 176, 500, 18, "#a8c8e0", "left", 600);
  recent.forEach((e, i) => {
    const x = 176 + (i % 3) * 330, y = 494 + Math.floor(i / 3) * 44;
    drawFish(c, e.fish, x + 30, y, 58, 1, 0);
    txt(c, e.fish.name, x + 68, y - 9, 16.5, "#fff", "left", 600);
    txt(c, `${e.kg.toFixed(2)} kg  •  🪙 ${e.value}`, x + 68, y + 12, 15, "#ffd94c", "left", 600);
  });
  txt(c, "Better bait = faster bites & rarer fish. Better line = survive the red zone.", W / 2, 596, 17, "#a8c8e0", "center", 600);
  closeButton(c, S);
}

function drawJournal(c, S) {
  overlayShell(c, "📓 Catch Journal");
  const sum = daySummary(S.log);
  txt(c, `Today: 🐟 ${sum.count} fish  •  ${sum.totalKg} kg  •  Today's value 🪙 ${sum.totalValue}  •  ${sum.species} species`, W / 2, 132, 21, "#fff", "center");
  const rows = S.log.slice(-11).reverse();
  if (!rows.length) txt(c, "Nothing caught yet today. The moon is waiting…", W / 2, 300, 22, "#a8c8e0", "center", 600);
  rows.forEach((e, i) => {
    const y = 178 + i * 38;
    if (i % 2 === 0) { c.fillStyle = "rgba(255,255,255,0.06)"; rr(c, 170, y - 16, 940, 34, 8); c.fill(); }
    drawFish(c, e.fish, 225, y, 66, 1, 0);
    txt(c, e.fish.name, 280, y, 20, "#fff");
    txt(c, "★".repeat(e.fish.rarity) + " " + RARITY_NAMES[e.fish.rarity], 540, y, 17, "#ffd94c", "left", 600);
    txt(c, `${e.kg.toFixed(2)} kg`, 790, y, 19, "#d8ecf5", "right");
    txt(c, `🪙 ${e.value}`, 1080, y, 20, "#ffd94c", "right", 900);
  });
  closeButton(c, S);
}

function drawCodex(c, S) {
  overlayShell(c, "🐟 Fish Guide — 18 species of the Cove");
  FISH.forEach((f, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 105 + col * 368, y = 150 + row * 76;
    const seen = (S.codex[f.id] || 0) > 0;
    rr(c, x, y, 348, 66, 11);
    c.fillStyle = seen ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.04)"; c.fill();
    drawFish(c, f, x + 52, y + 33, 78, 1, 0, seen ? 1 : 0.22);
    txt(c, seen ? f.name : "???", x + 108, y + 20, 18.5, seen ? "#fff" : "#7a90a8");
    txt(c, seen ? `${"★".repeat(f.rarity)} ${RARITY_NAMES[f.rarity]} • ${DEPTH_NAMES[f.depth]}` : "Not caught yet", x + 108, y + 44, 14.5, "#ffd94c", "left", 600);
    if (seen) txt(c, `×${S.codex[f.id]}`, x + 330, y + 20, 17, "#a8c8e0", "right");
  });
  closeButton(c, S);
}

function drawWaters(c, S) {
  overlayShell(c, "🗺 Choose Your Water");
  for (const r of hitRegions(S)) {
    if (!r.id.startsWith("water:")) continue;
    const w = WATERS.find(x => "water:" + x.id === r.id);
    const active = S.water.id === w.id;
    rr(c, r.x, r.y, r.w, r.h, 16);
    const g = c.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    g.addColorStop(0, w.sky); g.addColorStop(0.55, "#7fb5c9"); g.addColorStop(1, w.deep);
    c.fillStyle = g; c.fill();
    c.strokeStyle = active ? "#ffd94c" : "rgba(255,255,255,0.4)"; c.lineWidth = active ? 4 : 1.6; c.stroke();
    // mini scene: sun, reeds, a fish
    c.fillStyle = "#fff3a6"; c.beginPath(); c.arc(r.x + r.w - 58, r.y + 54, 26, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#3d6b4f"; c.lineWidth = 4;
    for (let i = 0; i < 7; i++) {
      const rx = r.x + 22 + i * 13;
      c.beginPath(); c.moveTo(rx, r.y + 210); c.quadraticCurveTo(rx + 5, r.y + 150, rx + 10, r.y + 108 - (i % 3) * 16); c.stroke();
    }
    const sample = FISH.find(f => f.water === w.id && f.rarity >= 3) || FISH[0];
    drawFish(c, sample, r.x + r.w / 2 + 30, r.y + 196, 150, -1, -0.15);
    panel(c, r.x + 12, r.y + 228, r.w - 24, 90, "rgba(10,24,40,0.82)");
    txt(c, w.name, r.x + r.w / 2, r.y + 250, 22, "#fff", "center", 900);
    txt(c, `Difficulty ${"●".repeat(w.difficulty)}${"○".repeat(3 - w.difficulty)}${active ? "  •  fishing here" : ""}`, r.x + r.w / 2, r.y + 276, 15.5, "#ffd94c", "center", 600);
    // wrap blurb into two lines manually by width
    const words = w.blurb.split(" "); let line = "", ly = r.y + 298;
    for (const word of words) {
      if ((line + word).length > 38 && ly < r.y + 312) { txt(c, line.trim(), r.x + r.w / 2, ly, 14.5, "#d8ecf5", "center", 600); line = ""; ly += 19; }
      line += word + " ";
    }
    txt(c, line.trim(), r.x + r.w / 2, ly, 14.5, "#d8ecf5", "center", 600);
  }
  closeButton(c, S);
}

function drawHelp(c, S) {
  overlayShell(c, "❓ How to Fish");
  const lines = [
    ["1  CAST", "Hold SPACE or mouse to charge, release to cast. Power chooses depth: shallow / mid / deep."],
    ["2  WAIT", "Watch the bobber. Different fish bite at dawn, day, dusk and night — and in the rain."],
    ["3  STRIKE", "When the ! appears, press SPACE / click instantly. Too early or too late and it escapes."],
    ["4  FIGHT", "Hold to reel, release to ease. Keep tension in the green PERFECT zone for bonus coins."],
    ["", "Red zone snaps your line. Slack line lets the hook shake free. Tire the fish out!"],
    ["5  EARN", "Fish sell for coins. Buy bait, rod, reel and line upgrades in the Shop."],
    ["6  EXPLORE", "Three waters, 18 species, daily quests. 16 casts a day — then settle up and sleep."],
    ["Keys", "SPACE cast / strike / reel   •   S shop   J journal   G guide   W waters   H help   M sound"],
  ];
  lines.forEach(([a, b], i) => {
    const y = 176 + i * 52;
    txt(c, a, 170, y, 21, "#ffd94c", "left", 900);
    txt(c, b, 300, y, 19, "#fff", "left", 600);
  });
  closeButton(c, S);
}

function drawSettle(c, S) {
  overlayShell(c, `🌙 Day ${S.day} — Settlement`);
  const sum = daySummary(S.log);
  const rows = [
    ["Fish caught", `🐟 ${sum.count}`],
    ["Total weight", `${sum.totalKg} kg`],
    ["Species found", `${sum.species} / 18`],
    ["Today's value", `🪙 ${sum.totalValue}`],
    ["Best catch", sum.best ? `${sum.best.fish.name} — 🪙 ${sum.best.value}` : "—"],
    ["Quest", S.questClaimed ? `✓ ${S.quest.text} (+🪙 ${S.quest.reward})` : `✗ ${S.quest.text}`],
    ["Coins in purse", `🪙 ${S.coins}`],
  ];
  rows.forEach(([a, b], i) => {
    const y = 190 + i * 56;
    if (i % 2 === 0) { c.fillStyle = "rgba(255,255,255,0.06)"; rr(c, 340, y - 22, 600, 46, 10); c.fill(); }
    txt(c, a, 380, y, 22, "#a8c8e0", "left", 600);
    txt(c, b, 900, y, 23, "#fff", "right", 900);
  });
  if (sum.best) drawFish(c, sum.best.fish, 640, 150, 130, 1, -0.06);
  closeButton(c, S, "☀ Start Day " + (S.day + 1));
}

export function draw(c, S, t) {
  c.clearRect(0, 0, W, H);
  drawSky(c, S, t);
  drawWater(c, S, t);
  const { tip } = drawFisher(c, S, t);
  drawLineAndBobber(c, S, t, tip);
  // top-left location chip
  panel(c, 18, 16, 458, 52, "rgba(16,34,52,0.72)");
  txt(c, `📍 ${S.water.name}  •  ${S.phase.name}  ${S.weather.icon} ${S.weather.name}`, 36, 43, 19, "#fff");
  if (S.message && S.mode !== "fight") {
    txt(c, S.message, SCENE_W / 2, 96, 27, "#fff", "center", 900);
    if (S.submessage) txt(c, S.submessage, SCENE_W / 2, 128, 18, "#e8f4fa", "center", 600);
  }
  drawBottomBar(c, S, t);
  drawSidePanel(c, S);
  drawBanner(c, S);
  if (S.overlay === "shop") drawShop(c, S);
  else if (S.overlay === "journal") drawJournal(c, S);
  else if (S.overlay === "codex") drawCodex(c, S);
  else if (S.overlay === "waters") drawWaters(c, S);
  else if (S.overlay === "help") drawHelp(c, S);
  else if (S.overlay === "settle") drawSettle(c, S);
  if (S.paused && !S.overlay) {
    c.fillStyle = "rgba(8,18,30,0.55)"; c.fillRect(0, 0, SCENE_W, H);
    txt(c, "⏸ Paused — press P to resume", SCENE_W / 2, 340, 34, "#fff", "center", 900);
  }
}
