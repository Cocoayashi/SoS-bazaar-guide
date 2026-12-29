// ============================================================
//  EDIT THIS FILE to fill in the game data.
//  Everything else reads from here.
// ============================================================

// Price multiplier for each quality level (half stars).
// Source: r/storyofseasons post "Yellow Brooch value growth from
// level 0.5 to 7.0". Each multiplier = that level's value / the
// 0.5-star value (7114 G), so the "base price" is the 0.5-star price.
const QUALITY_MULTIPLIERS = {
  "0.5": 1.0,
  "1.0": 1.0339,
  "1.5": 1.0678,
  "2.0": 1.1162,
  "2.5": 1.1647,
  "3.0": 1.2337,
  "3.5": 1.3028,
  "4.0": 1.4014,
  "4.5": 1.5001,
  "5.0": 1.6501,
  "5.5": 1.8002,
  "6.0": 2.15,
  "6.5": 2.4998,
  "7.0": 2.9999,
};

// Trends that raise prices. "bonus" is a multiplier:
// 1.5 means +50%. Add, rename or remove entries as needed.
// Overlapping trends do NOT stack: the calculator uses only
// the largest bonus among the trends you tick.
const TRENDS = [
  { name: "Example trend A", bonus: 1.5 },
  { name: "Example trend B", bonus: 1.2 },
];
