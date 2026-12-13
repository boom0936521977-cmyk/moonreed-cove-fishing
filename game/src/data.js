// Moonreed Cove — original species, waters, bait, gear and quest data.
// Pure data only: no DOM, no rendering. Imported by both game and tests.

export const PHASES = [
  { id: "dawn", name: "Dawn", sky: ["#f7c59f", "#f2e3c9"], sun: "#ffb36b", water: ["#7fb5a8", "#3e7d78"] },
  { id: "day", name: "Day", sky: ["#a8d8ea", "#e8f6f3"], sun: "#fff3a6", water: ["#6fb7c9", "#2f7f96"] },
  { id: "dusk", name: "Dusk", sky: ["#f2997a", "#7d5ba6"], sun: "#ff8c5a", water: ["#5d8aa8", "#2c4a6b"] },
  { id: "night", name: "Night", sky: ["#1b2a4a", "#3a4a7a"], sun: "#f5f0d8", water: ["#2c4a6b", "#16283f"] },
];

export const WEATHERS = [
  { id: "clear", name: "Clear", biteMul: 1.0, icon: "☀" },
  { id: "breeze", name: "Breeze", biteMul: 1.2, icon: "≋" },
  { id: "rain", name: "Soft Rain", biteMul: 1.45, icon: "☂" },
];

export const WATERS = [
  {
    id: "reed", name: "Reedmoon Cove", cn: "芦苇湾",
    blurb: "Calm reeds, friendly fish. A gentle place to learn the line.",
    difficulty: 1, sky: "#f2997a", deep: "#2c4a6b",
  },
  {
    id: "pine", name: "Pine Mirror Lake", cn: "松镜湖",
    blurb: "Cold, clear and deep. Strong fish hide under the pines.",
    difficulty: 2, sky: "#a8d8ea", deep: "#1f5f6b",
  },
  {
    id: "salt", name: "Saltmarsh Mouth", cn: "盐沼口",
    blurb: "Tide water where river meets sea. Rare giants pass at dusk.",
    difficulty: 3, sky: "#7d5ba6", deep: "#243b5a",
  },
];

// rarity: 1 common .. 5 legendary. depth: 0 shallow,1 mid,2 deep.
// phases: preferred times of day. strength: fight power 1..10.
export const FISH = [
  { id: "silverminnow", name: "Silver Minnow", cn: "银沫鱼", rarity: 1, water: "reed", depth: 0, phases: ["dawn","day"], minKg: 0.1, maxKg: 0.4, baseValue: 4, strength: 1, color: "#c0d6e4", accent: "#7fa8c9" },
  { id: "reedperch", name: "Reed Perch", cn: "芦鲈", rarity: 1, water: "reed", depth: 1, phases: ["day","dusk"], minKg: 0.3, maxKg: 1.2, baseValue: 9, strength: 2, color: "#8fbf6f", accent: "#4a7c3a" },
  { id: "mooncarp", name: "Moon Carp", cn: "月鲤", rarity: 2, water: "reed", depth: 1, phases: ["dusk","night"], minKg: 0.8, maxKg: 3.5, baseValue: 22, strength: 3, color: "#e8d8a8", accent: "#c9a84c" },
  { id: "lanterncat", name: "Lantern Catfish", cn: "灯笼鲶", rarity: 3, water: "reed", depth: 2, phases: ["night"], minKg: 1.5, maxKg: 6.0, baseValue: 48, strength: 5, color: "#6b7fa3", accent: "#ffd97a" },
  { id: "goldreed", name: "Golden Reedling", cn: "金芦灵", rarity: 5, water: "reed", depth: 2, phases: ["dawn"], minKg: 0.5, maxKg: 1.5, baseValue: 220, strength: 6, color: "#ffd700", accent: "#ff9f2e" },
  { id: "pinegoby", name: "Pine Goby", cn: "松虾虎", rarity: 1, water: "pine", depth: 0, phases: ["day"], minKg: 0.1, maxKg: 0.5, baseValue: 6, strength: 1, color: "#a8b8a0", accent: "#5a6b52" },
  { id: "mirrortrout", name: "Mirror Trout", cn: "镜鳟", rarity: 2, water: "pine", depth: 1, phases: ["dawn","day"], minKg: 0.5, maxKg: 2.8, baseValue: 26, strength: 4, color: "#b8d4e8", accent: "#e88ca0" },
  { id: "frostpike", name: "Frost Pike", cn: "霜梭鱼", rarity: 3, water: "pine", depth: 2, phases: ["day","dusk"], minKg: 1.2, maxKg: 7.0, baseValue: 55, strength: 6, color: "#d8ecf5", accent: "#4a90b8" },
  { id: "deepbell", name: "Deep Bell Eel", cn: "深钟鳗", rarity: 4, water: "pine", depth: 2, phases: ["night"], minKg: 2.0, maxKg: 9.0, baseValue: 110, strength: 7, color: "#4a5a8a", accent: "#a8c8ff" },
  { id: "aurora", name: "Aurora Koi", cn: "极光锦鲤", rarity: 5, water: "pine", depth: 1, phases: ["night","dawn"], minKg: 1.0, maxKg: 4.0, baseValue: 260, strength: 7, color: "#a8f0d8", accent: "#ff8fd8" },
  { id: "tidecrabfish", name: "Tide Runner", cn: "潮行鱼", rarity: 1, water: "salt", depth: 0, phases: ["day","dusk"], minKg: 0.2, maxKg: 0.9, baseValue: 8, strength: 2, color: "#e8b88a", accent: "#c97a4c" },
  { id: "saltbass", name: "Salt Bass", cn: "盐鲈", rarity: 2, water: "salt", depth: 1, phases: ["dawn","dusk"], minKg: 0.7, maxKg: 4.5, baseValue: 30, strength: 4, color: "#9ab8c9", accent: "#3a6b8a" },
  { id: "marshray", name: "Marsh Ray", cn: "沼鳐", rarity: 3, water: "salt", depth: 2, phases: ["dusk","night"], minKg: 2.5, maxKg: 12.0, baseValue: 75, strength: 7, color: "#8a7a9b", accent: "#d8c8e8" },
  { id: "stormtuna", name: "Storm Tuna", cn: "风暴金枪", rarity: 4, water: "salt", depth: 2, phases: ["day"], minKg: 4.0, maxKg: 18.0, baseValue: 140, strength: 9, color: "#3a6ba8", accent: "#ffd94c" },
  { id: "moonwhale", name: "Moonwhale Pup", cn: "月鲸幼崽", rarity: 5, water: "salt", depth: 2, phases: ["night"], minKg: 6.0, maxKg: 25.0, baseValue: 400, strength: 10, color: "#c8d8f0", accent: "#fff3a6" },
  { id: "bubblefin", name: "Bubblefin", cn: "泡泡鳍", rarity: 1, water: "any", depth: 0, phases: ["dawn","day","dusk","night"], minKg: 0.1, maxKg: 0.6, baseValue: 5, strength: 1, color: "#f5c8d8", accent: "#e88ca0" },
  { id: "inkshadow", name: "Ink Shadow", cn: "墨影鱼", rarity: 3, water: "any", depth: 2, phases: ["night","dusk"], minKg: 0.8, maxKg: 3.0, baseValue: 60, strength: 5, color: "#2c2c3a", accent: "#8a8ac9" },
  { id: "sunscale", name: "Sunscale", cn: "日鳞鱼", rarity: 2, water: "any", depth: 1, phases: ["day","dawn"], minKg: 0.4, maxKg: 2.0, baseValue: 24, strength: 3, color: "#ffd97a", accent: "#ff8c5a" },
];

export const BAITS = [
  { id: "crumb", name: "Bread Crumb", price: 0, biteMul: 1.0, rareMul: 1.0, blurb: "Free and humble." },
  { id: "worm", name: "Glow Worm", price: 30, biteMul: 1.35, rareMul: 1.2, blurb: "Wriggles with light." },
  { id: "shrimp", name: "Moon Shrimp", price: 90, biteMul: 1.6, rareMul: 1.6, blurb: "Rare fish love it." },
  { id: "pearl", name: "Pearl Lure", price: 220, biteMul: 1.9, rareMul: 2.4, blurb: "Legends notice pearls." },
];

export const GEAR = [
  { id: "rod", name: "Rod", tiers: ["Bamboo Rod", "Willow Rod", "Carbon Moon Rod", "Starwood Rod"], prices: [0, 80, 240, 600], blurb: "Longer casts, deeper water." },
  { id: "reel", name: "Reel", tiers: ["Wooden Reel", "Brass Reel", "Smooth Reel", "Silent Reel"], prices: [0, 70, 200, 520], blurb: "Reel in faster, tire fish sooner." },
  { id: "line", name: "Line", tiers: ["Cotton Line", "Silk Line", "Braided Line", "Moonthread Line"], prices: [0, 60, 180, 480], blurb: "Survive the red tension zone." },
];

export const QUESTS = [
  { id: "q1", text: "Catch any 3 fish today", kind: "count", target: 3, reward: 40 },
  { id: "q2", text: "Catch a fish over 2 kg", kind: "weight", target: 2, reward: 60 },
  { id: "q3", text: "Catch a Moon Carp or rarer (★3+)", kind: "rarity", target: 3, reward: 90 },
  { id: "q4", text: "Earn 150 coins of fish today", kind: "value", target: 150, reward: 80 },
  { id: "q5", text: "Catch 8 fish in one day", kind: "count", target: 8, reward: 120 },
];

export const RARITY_NAMES = ["", "Common", "Fine", "Rare", "Epic", "Legendary"];
export const DEPTH_NAMES = ["Shallow", "Mid-water", "Deep"];
