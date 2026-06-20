import { BANK } from "./questions.js";
import {
  LEVELS, QUESTIONS_PER_LEVEL, TOTAL_WORDS, LENGTHS,
  estimate, feedbackLine, verdict,
} from "./scoring.js";

const app = document.getElementById("app");
const LS_BEST = "vocabowl.best";
const LS_MASTERED = "vocabowl.mastered";
const REVEAL_MS = 1300;
const LABELS = ["1", "2", "3", "4"];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- persistence ---------- */
const loadBest = () => parseInt(localStorage.getItem(LS_BEST) || "0", 10);
const loadMastered = () => {
  try {
    const a = JSON.parse(localStorage.getItem(LS_MASTERED) || "[]");
    return new Set(Array.isArray(a) ? a.map(String) : []);
  } catch { return new Set(); }
};
const saveMastered = (s) => localStorage.setItem(LS_MASTERED, JSON.stringify([...s]));

/* ---------- utils ---------- */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- state ---------- */
let mastered = loadMastered();
let state = null;
let timer = null;

function buildRun(perLevel) {
  const run = [];
  for (const lvl of LEVELS) {
    const fresh = BANK[lvl.id].filter((q) => !mastered.has(q.word));
    const pool = fresh.length >= perLevel ? fresh : BANK[lvl.id];
    const pick = shuffle(pool.slice()).slice(0, perLevel);
    for (const q of pick) {
      const options = shuffle([q.correct, ...q.distractors]);
      run.push({
        levelId: lvl.id, word: q.word, correct: q.correct,
        options, correctIndex: options.indexOf(q.correct),
      });
    }
  }
  return run;
}

function startGame(perLevel = QUESTIONS_PER_LEVEL) {
  clearTimeout(timer);
  state = {
    screen: "quiz",
    perLevel,
    run: buildRun(perLevel),
    idx: 0,
    selected: null,
    locked: false,
    levelScores: new Array(LEVELS.length).fill(0),
    results: [],        // { word, correct, isRight }
    newMastered: 0,
  };
  renderQuiz();
}

/* ---------- start screen ---------- */
function renderStart() {
  state = { screen: "start" };
  const best = loadBest();
  const total = mastered.size;
  app.innerHTML = `
    <section class="screen center stack">
      ${LOGO}
      <div>
        <h1 class="title">Voca<span class="bowl">Bowl</span></h1>
        <span class="tagline">A hearty bowl of words</span>
      </div>
      <p class="lede">English has roughly ${TOTAL_WORDS.toLocaleString()} words worth knowing.
        Take a quick 100-word taste test and we'll estimate how many are in your bowl.</p>
      <div class="chips">
        ${best ? chip("Best estimate", best.toLocaleString()) : ""}
        ${total ? chip("Words mastered", total.toLocaleString()) : ""}
      </div>
      <div class="lengths" id="lengths">
        ${LENGTHS.map((l) => `
          <button class="length ${l.total === 100 ? "feature" : ""}" data-n="${l.perLevel}">
            <span class="n">${l.total}</span>
            <span class="lab">${l.label}</span>
            <span class="sub">${l.note}</span>
          </button>`).join("")}
      </div>
      <p class="muted" style="font-size:.72rem;margin:0">Pick a length — fewer words is quicker but a rougher estimate.</p>
      <button class="btn ghost" id="how">How does this work?</button>
      <div class="feats">
        <span>⌨️ Keyboard-friendly</span><span>🔒 Private &amp; offline</span><span>🥣 No sign-up</span>
      </div>
      <p class="credit">Inspired by <a href="https://vocabowl-870366514258.us-west1.run.app/">VocabOwl</a> which was itself inspired by <em>Hannah Fry &amp; Michael Stevens</em> talking on a podcast. Rebuilt and improved, keyboard-first.</p>
    </section>`;
  app.querySelectorAll(".length").forEach((el) => {
    el.onclick = () => startGame(+el.dataset.n);
  });
  app.querySelector("#how").onclick = openMethodology;
}
const chip = (k, v) => `<div class="chip"><div class="k">${k}</div><div class="v">${v}</div></div>`;

/* ---------- quiz screen ---------- */
function renderQuiz() {
  const q = state.run[state.idx];
  const lvl = LEVELS[q.levelId];
  const progress = (state.idx / state.run.length) * 100;
  app.innerHTML = `
    <section class="screen">
      <div class="qhead">
        <div class="qrow">
          <span class="level-tag">Lvl ${q.levelId + 1} · ${esc(lvl.name)}</span>
          <span class="count">${state.idx + 1} / ${state.run.length}</span>
        </div>
        <div class="bar"><i style="width:${progress}%"></i></div>
      </div>
      <div class="qbody">
        <p class="prompt">Which meaning fits this word?</p>
        <div class="word-card"><div class="word">${esc(q.word)}</div></div>
        <div class="options" id="options">
          ${q.options.map((opt, i) => `
            <button class="opt" data-i="${i}">
              <span class="badge">${LABELS[i]}</span><span>${esc(opt)}</span>
            </button>`).join("")}
        </div>
        <p class="hint"><kbd>1</kbd>–<kbd>4</kbd> to pick · <kbd>Enter</kbd> to submit ·
          or double-click an answer to do both</p>
      </div>
      <div class="qfoot" id="foot"></div>
    </section>`;

  const opts = [...app.querySelectorAll(".opt")];
  opts.forEach((el) => {
    const i = +el.dataset.i;
    // tap to select; tap the selected option again (or double-click) to submit
    el.onclick = () => { if (state.selected === i && !state.locked) submit(); else select(i); };
    el.ondblclick = () => { select(i); submit(); };
  });
}

function select(i) {
  if (state.locked) return;
  state.selected = i;
  app.querySelectorAll(".opt").forEach((el) =>
    el.classList.toggle("selected", +el.dataset.i === i));
}

function submit() {
  if (state.locked || state.selected == null) return;
  const q = state.run[state.idx];
  const isRight = state.selected === q.correctIndex;
  state.locked = true;
  state.levelScores[q.levelId] += isRight ? 1 : 0;
  state.results.push({ word: q.word, correct: q.correct, isRight });

  if (isRight && !mastered.has(q.word)) {
    mastered.add(q.word);
    state.newMastered++;
  }

  app.querySelectorAll(".opt").forEach((el) => {
    const i = +el.dataset.i;
    el.classList.add("locked");
    el.classList.remove("selected");
    if (i === q.correctIndex) el.classList.add("correct");
    else if (i === state.selected) el.classList.add("wrong");
    else el.classList.add("dim");
  });

  const phrase = isRight ? pick(GOOD) : pick(BAD);
  const last = state.idx + 1 >= state.run.length;
  app.querySelector("#foot").innerHTML = `
    <div class="feedback ${isRight ? "ok" : "no"}">
      <span class="mark">${isRight ? "✓" : "✕"}</span>
      <span>
        <span>${phrase}</span>
        ${isRight ? "" : `<br><span class="meaning">${esc(q.word)}: ${esc(q.correct)}</span>`}
      </span>
    </div>
    <button class="btn next ${isRight ? "green" : ""}" id="next">${last ? "See results" : "Next"} →</button>`;
  app.querySelector("#next").onclick = advance;

  if (!reduceMotion) timer = setTimeout(advance, REVEAL_MS);
}

function advance() {
  clearTimeout(timer);
  if (!state.locked) return;
  state.idx++;
  state.selected = null;
  state.locked = false;
  if (state.idx >= state.run.length) finish();
  else renderQuiz();
}

const GOOD = ["Correct.", "Right.", "Spot on.", "Exactly.", "Nicely done.",
  "That's the one.", "Well judged.", "Yes, correct."];
const BAD = ["Not quite.", "Incorrect.", "Not that one.", "Close, but no.",
  "Afraid not.", "Wide of the mark.", "Just missed it.", "Not this time."];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/* ---------- result screen ---------- */
function finish() {
  saveMastered(mastered);
  const words = estimate(state.levelScores, state.perLevel);
  const prevBest = loadBest();
  const isBest = words > prevBest;
  if (isBest) localStorage.setItem(LS_BEST, String(words));

  const v = verdict(words);
  const misses = state.results.filter((r) => !r.isRight);

  app.innerHTML = `
    <section class="screen stack">
      <div class="result-card">
        <div class="result-hero">
          ${isBest && prevBest > 0 ? `<span class="best-flag">New best</span>` : ""}
          <div class="k">Your estimated vocabulary</div>
          <div class="big" id="counter">0</div>
          <div class="of">words · out of ~${TOTAL_WORDS.toLocaleString()}</div>
        </div>
        <div class="result-body stack">
          <p class="verdict-line">“${feedbackLine(words)}”</p>
          ${state.newMastered ? `<div class="note">You mastered ${state.newMastered} new word${state.newMastered > 1 ? "s" : ""}.</div>` : ""}
          <div class="card-tint a">
            <h4>The verdict</h4><p>${esc(v.profile)}</p>
          </div>
          <div class="card-tint b">
            <h4>On the menu next</h4><p>${esc(v.study)}</p>
          </div>
          <div class="breakdown">
            <h4>How you did, band by band</h4>
            ${LEVELS.map((lvl, i) => {
              const sc = state.levelScores[i];
              const pct = Math.round((sc / state.perLevel) * 100);
              return `<div class="brow">
                <span class="nm">${esc(lvl.name)}</span>
                <span class="track"><i style="width:${pct}%"></i></span>
                <span class="sc">${sc}/${state.perLevel}</span>
              </div>`;
            }).join("")}
          </div>
          ${misses.length ? `
          <div class="review">
            <details>
              <summary>Review ${misses.length} word${misses.length > 1 ? "s" : ""} you missed</summary>
              ${misses.map((m) => `<div class="miss">
                <a class="w" href="https://en.wiktionary.org/wiki/${encodeURIComponent(m.word.toLowerCase())}#English"
                   target="_blank" rel="noopener noreferrer">${esc(m.word)}</a>
                — <span class="d">${esc(m.correct)}</span>
              </div>`).join("")}
            </details>
          </div>` : `<div class="note">Flawless — not a single word missed.</div>`}
          <div class="lifetime">Lifetime words mastered: ${mastered.size.toLocaleString()}</div>
        </div>
      </div>
      <div class="stack" style="width:100%">
        <button class="btn green" id="again">Taste ${state.run.length} again</button>
        <button class="btn ghost" id="home">Pick a different length</button>
        <button class="btn ghost" id="how">How is this calculated?</button>
      </div>
    </section>`;

  const sameLength = state.perLevel;
  app.querySelector("#again").onclick = () => startGame(sameLength);
  app.querySelector("#home").onclick = renderStart;
  app.querySelector("#how").onclick = openMethodology;
  countUp(app.querySelector("#counter"), words);
}

function countUp(el, target) {
  if (reduceMotion || target === 0) { el.textContent = target.toLocaleString(); return; }
  const dur = 1400, t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    const eased = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(target * eased).toLocaleString();
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- methodology modal ---------- */
function openMethodology() {
  const wrap = document.createElement("div");
  wrap.className = "modal-bg";
  wrap.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-label="How VocaBowl works">
      <header><h3>The recipe</h3><button class="x" aria-label="Close">✕</button></header>
      <div class="content">
        <h4>The bands</h4>
        <p>We split English into five frequency bands and serve you an equal slice from each — you pick a
          total of ${LENGTHS.map((l) => l.total).join(", ")} words. The bands are sized to add up to a round
          <b>${TOTAL_WORDS.toLocaleString()}</b>, so a perfect run reads exactly that, whatever length you
          choose. (The number you'll see is an <em>estimate of your active vocabulary</em>, not a count of
          every word in the dictionary. Fewer questions means a quicker but rougher estimate.)</p>
        <ul class="bands">
          ${LEVELS.map((l) => `<li><span>${l.id + 1}. ${esc(l.name)}</span><b>~${l.band.toLocaleString()}</b></li>`).join("")}
        </ul>
        <h4>The maths</h4>
        <div class="formula">estimate = Σ (your accuracy in a band × that band's size)</div>
        <p class="muted" style="font-size:.82rem">Get 70% of the Intermediate words right and we credit you
          with roughly 70% of that band.</p>
        <h4>The honest caveats</h4>
        <ul>
          <li>It's a quick taste test, not a lab measurement — stratified sampling is a rough heuristic.</li>
          <li>Four choices means a lucky guess can land 1-in-4; treat the figure as a fun ballpark.</li>
          <li>Definitions were re-curated and answer lengths rebalanced, so always picking the
            longest option now scores about 67% — down from roughly 80% in the original, though
            not zero.</li>
        </ul>
        <p class="credit">Concept inspired by the original <em>VocabOwl</em> and popular vocabulary-size chatter
          from Prof. Hannah Fry &amp; Michael Stevens.</p>
      </div>
    </div>`;
  const close = () => { wrap.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  wrap.onclick = (e) => { if (e.target === wrap) close(); };
  wrap.querySelector(".x").onclick = close;
  document.addEventListener("keydown", onKey);
  document.body.appendChild(wrap);
  wrap.querySelector(".x").focus();
}

/* ---------- global keyboard ---------- */
document.addEventListener("keydown", (e) => {
  if (!state || state.screen !== "quiz") return;
  if (document.querySelector(".modal-bg")) return;
  const key = e.key.toLowerCase();

  if (state.locked) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); advance(); }
    return;
  }
  // letter or digit selects (and a repeat-press / Enter submits)
  let idx = null;
  if (/^[1-4]$/.test(key)) idx = +key - 1;
  const q = state.run[state.idx];

  if (idx != null && idx < q.options.length) {
    e.preventDefault();
    if (state.selected === idx) submit();   // press the same key twice to confirm
    else select(idx);
    return;
  }
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); submit(); }
});

/* ---------- bowl logo ---------- */
const LOGO = `
<svg class="logo" viewBox="0 0 120 120" role="img" aria-label="VocaBowl">
  <g fill="none" stroke="#b9923b" stroke-width="4" stroke-linecap="round" opacity="0.8">
    <path d="M46 34c-5-5 1-10-4-15"/><path d="M62 34c-5-5 1-10-4-15"/><path d="M78 34c-5-5 1-10-4-15"/>
  </g>
  <path d="M16 56h88a44 44 0 0 1-88 0z" fill="#fff5ea" stroke="#e0762f" stroke-width="3"/>
  <rect x="10" y="52" width="100" height="11" rx="5.5" fill="#e0762f"/>
  <text x="38" y="86" font-family="Georgia, serif" font-size="22" font-weight="700" fill="#c2611f">V</text>
  <text x="54" y="90" font-family="Georgia, serif" font-size="17" font-weight="700" fill="#b9923b">o</text>
  <text x="68" y="85" font-family="Georgia, serif" font-size="22" font-weight="700" fill="#3f9b6b">B</text>
</svg>`;

/* ---------- boot ---------- */
renderStart();
