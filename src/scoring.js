// Scoring model. Five frequency bands whose sizes sum to exactly 100,000, so a
// perfect run reads "100,000" and the headline claim and the result finally agree
// (the original summed to 85,000 while claiming 171,476 — HN's "math" complaint).

export const QUESTIONS_PER_LEVEL = 20; // default (Full = 100 / 5 bands)

// Test lengths the player can pick. perLevel must divide evenly across the 5 bands
// so the sample stays stratified. total = perLevel × LEVELS.length.
export const LENGTHS = [
  { total: 10,  perLevel: 2,  label: "Quick",    note: "~1 min · rough" },
  { total: 30,  perLevel: 6,  label: "Standard", note: "~3 min" },
  { total: 100, perLevel: 20, label: "Full",     note: "the full taste" },
];

export const LEVELS = [
  { id: 0, name: "Core Basics",  blurb: "Everyday words",        band: 6000  },
  { id: 1, name: "Intermediate", blurb: "Work & school",         band: 14000 },
  { id: 2, name: "Advanced",     blurb: "Literature & news",     band: 22000 },
  { id: 3, name: "Expert",       blurb: "Scholarly & GRE-grade", band: 28000 },
  { id: 4, name: "Grandmaster",  blurb: "The wonderfully obscure", band: 30000 },
];

export const TOTAL_WORDS = LEVELS.reduce((s, l) => s + l.band, 0); // 100,000

// estimate = Σ (accuracy in band × band size); perLevel = questions asked per band
export function estimate(levelScores, perLevel = QUESTIONS_PER_LEVEL) {
  let total = 0;
  LEVELS.forEach((lvl, i) => {
    total += (levelScores[i] / perLevel) * lvl.band;
  });
  return Math.round(total);
}

// One-line summary, tiered. Light, British-flavoured, encouraging.
export function feedbackLine(words) {
  if (words < 12000)  return "A grand start — the whole bowl of English is yours to ladle.";
  if (words < 30000)  return "Tidy work. You'd hold your own at any dinner party.";
  if (words < 55000)  return "Impressive. You likely know what an aglet is without peeking.";
  if (words < 80000)  return "Formidable. A walking thesaurus with a hearty appetite for words.";
  return "Extraordinary. One suspects you've been quietly eating dictionaries.";
}

// The end-screen "verdict" — generated locally (no AI, no network). Tiered.
export function verdict(words) {
  if (words < 12000) return {
    profile: "A curious and growing palate for language — every word here is a fresh ingredient waiting to be tasted.",
    study: "Read widely and often; a daily word with your morning tea works wonders.",
  };
  if (words < 30000) return {
    profile: "A dependable, well-stocked vocabulary that serves you nicely in work and conversation alike.",
    study: "Branch into a good novel or two; the longer the sentences, the richer the broth.",
  };
  if (words < 55000) return {
    profile: "A genuine word-lover with range — you reach past the obvious and rather enjoy doing so.",
    study: "A dose of P.G. Wodehouse and the odd cryptic crossword will keep the edge keen.",
  };
  if (words < 80000) return {
    profile: "A connoisseur of fine words, comfortable in the company of the elegant and the arcane.",
    study: "Dabble in etymology — knowing a word's roots is half the joy of knowing the word.",
  };
  return {
    profile: "A true lexical gourmand. You don't merely know words; you appear to collect them like rare spices.",
    study: "Frankly, you might consider writing the next dictionary rather than reading one.",
  };
}
