# VocaBowl 🥣

A quick, keyboard-first vocabulary "taste test" that estimates your active English
vocabulary from 100 multiple-choice words. **Fully static** — plain HTML/CSS/JS, no
framework, no build step, no backend, **no network requests at all** (your scores live
only in `localStorage`).

It's a derivative of the original [VocabOwl](https://vocabowl-870366514258.us-west1.run.app/)
("The Scientific Word Count"), rebuilt to fix the ergonomics and content gripes raised in
its [Hacker News thread](https://news.ycombinator.com/item?id=48598586).

## What's different from the original

- **One action per word.** Pick with the keyboard (`1`–`4`, labelled to match) and press `Enter`,
  or just **double-click** an answer. No separate *Check* then *Continue* — submit reveals
  the answer briefly and auto-advances. (Original needed three clicks per word.)
- **Honest maths.** The five frequency bands sum to exactly **100,000**, so a perfect run
  reads `100,000` instead of the original's 85,000-under-a-171,476-headline mismatch.
- **De-slopped word bank.** Circular definitions (e.g. *lethargic = "affected by lethargy"*)
  rewritten; answer lengths rebalanced so **picking the longest option is far less reliable** —
  an always-longest guess now scores ~67%, down from ~80% in the original (no correct answer is
  more than 7 characters longer than its longest distractor); the "semicolon = correct" tell removed.
- **End-of-test review** of every word you missed, with its correct meaning.
- **No AI / no API key.** The original's only live dependency was one Gemini call for the
  end-screen blurb; that's now generated locally.
- **Fresh look.** New "bowl of words" identity and palette; mobile-first layout with no
  below-the-fold submit button and no layout shift.

## Run locally

It's just files — open `index.html`, or:

```sh
make dev                      # serves on http://localhost:8000 (PORT=… to override)
# or: python3 -m http.server 8000
```

## Deploy

Any static host. A `netlify.toml` is included (`publish = "."`); point
`vocabowl.ideatrial.com` (or any domain) at the deploy. Nothing is server-side.

## Layout

```
index.html        shell
favicon.svg       bowl mark
src/styles.css    theme (system fonts — zero network)
src/questions.js  the curated word bank (224 words across 5 bands)
src/scoring.js    band sizes (sum = 100,000), estimate(), local verdict text
src/app.js        state machine + screens + keyboard/double-click handling
```

## Known limitations (honest notes)

- Multiple-choice means a lucky 1-in-4 guess still helps; the estimate is a fun ballpark,
  not a measurement. An optional "I don't know" button could tighten this later.
- The correct answer and one distractor are often near-antonyms — a residual structural
  tell from the source bank, only partly mitigated. A future content pass could diversify
  distractor relationships.
- "Stratified sampling" is a rough heuristic; band sizes are reasonable but not gospel.

## Credits

Concept inspired by the original *VocabOwl* and popular vocabulary-size chatter from
Prof. Hannah Fry & Michael Stevens. Definitions re-curated for this rebuild.
