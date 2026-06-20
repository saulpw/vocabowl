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
  if (words < 12000)  return "A solid start, with plenty of room to grow.";
  if (words < 30000)  return "Good range — comfortable in everyday reading and conversation.";
  if (words < 55000)  return "Strong. You reach well past the common words.";
  if (words < 80000)  return "Impressive — a wide, well-stocked vocabulary.";
  return "Exceptional — among the broadest vocabularies we measure.";
}

// The end-screen "verdict" — generated locally (no AI, no network). Tiered.
export function verdict(words) {
  if (words < 12000) return {
    profile: "A curious, growing vocabulary with lots of headroom — every new word counts.",
    study: "Read widely and often; learning a word a day adds up quickly.",
  };
  if (words < 30000) return {
    profile: "A dependable, well-rounded vocabulary that serves you in work and conversation.",
    study: "Branch into longer-form writing — novels and essays stretch your range.",
  };
  if (words < 55000) return {
    profile: "A broad vocabulary with real range; you reach past the obvious comfortably.",
    study: "Keep feeding it — varied reading and the odd crossword keep it sharp.",
  };
  if (words < 80000) return {
    profile: "An extensive vocabulary, at ease with elegant and uncommon words alike.",
    study: "Etymology pays off — a word's roots help you place new ones.",
  };
  return {
    profile: "An exceptional vocabulary — unusually wide and deep.",
    study: "At this point you're as likely to define a word as to look one up.",
  };
}
