# ribosome-proofreading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-file HTML interactive explorer of kinetic proofreading at the bacterial ribosome, with a Gillespie-driven proofreading state machine (primary) and a ribosome-on-mRNA assembly line spine (context).

**Architecture:** Develop as ES modules in `src/*.mjs` (unit-testable via `node --test`); `index.html` imports them via `<script type="module">`. Pure-logic core (`kinetics`, `mrna`, `trna-data`) drives event emission through a shared-clock orchestrator (`sim`), which feeds three DOM renderers (`assembly-line`, `state-machine`, `observables`) and receives config from `controls`. No build step. Serve locally via `python3 -m http.server` to satisfy browser module CORS.

**Tech Stack:** Vanilla JS (ES modules), Canvas (state-machine stage), SVG (assembly-line ribbon + Pareto plot), `localStorage` (Pareto persistence), Node built-in test runner for pure-logic TDD.

---

## File Structure

```
ribosome-proofreading/
├── index.html                  # Shipped artifact — all wiring + markup
├── style.css                   # Dark theme, layout regions
├── package.json                # Just scripts; no deps
├── .gitignore
├── README.md                   # How to run + dev notes
├── src/
│   ├── trna-data.mjs          # RATE_CONSTANTS, TRNA_ABUNDANCES, CODON_TABLE, ANTIBIOTIC_EFFECTS, DEFAULT_MRNA
│   ├── trna-classify.mjs      # classify(codon, tRNA) → 'cognate'|'near'|'non'; precompute TRNA_CLASS_MATRIX
│   ├── mrna.mjs               # parseFasta, codonAt
│   ├── kinetics.mjs           # Gillespie step() + runBatch(); state graph with three-way C0 competition
│   ├── sanity-checks.mjs      # The five invariants from spec §8 as callable assertions
│   ├── sim.mjs                # Orchestrator; shared sim-time clock; event emitter; stream vs batch modes
│   ├── dom-utils.mjs          # clearNode(), element factories — keeps DOM construction safe (no innerHTML)
│   ├── assembly-line.mjs      # SVG top-band renderer
│   ├── state-machine.mjs      # Canvas middle-stage renderer
│   ├── controls.mjs           # DOM controls → config; experiment presets
│   └── observables.mjs        # Error counter, GTP tax, histogram, pie, Pareto scatter + localStorage
├── tests/
│   ├── trna-data.test.mjs
│   ├── trna-classify.test.mjs
│   ├── mrna.test.mjs
│   ├── kinetics.test.mjs
│   └── sanity-checks.test.mjs
└── docs/superpowers/
    ├── specs/2026-04-16-ribosome-proofreading-design.md
    └── plans/2026-04-16-ribosome-proofreading.md  ← this file
```

**File ownership (single-responsibility):**
- `trna-data.mjs` — static lookup tables only. No logic.
- `trna-classify.mjs` — a pure function and a precomputed 64×43 matrix.
- `mrna.mjs` — string → codon-iterator, nothing else.
- `kinetics.mjs` — the simulation. No DOM. Takes config + state, returns events.
- `sanity-checks.mjs` — assertion functions that call `kinetics.runBatch()` and verify invariants.
- `sim.mjs` — event plumbing + clock. No DOM, but drives renderers via events.
- `dom-utils.mjs` — safe DOM construction helpers (no `innerHTML` anywhere in this project).
- Three DOM renderers — each owns one region of the page.
- `controls.mjs` / `observables.mjs` — UI-side DOM + state.

**DOM safety rule:** No `innerHTML` assignments anywhere. Use `clearNode()` to empty a node; use `createElement` + `textContent` + `appendChild` to build. SVG uses `createElementNS('http://www.w3.org/2000/svg', …)`. The hook-enforced rule exists because `innerHTML` with any string-composed input is an XSS-shaped pattern even when current inputs are trusted.

---

## Task 1: Project scaffolding

**Files:**
- Create: `package.json`, `.gitignore`, `README.md`, `index.html` (stub), `style.css` (stub)

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "ribosome-proofreading",
  "version": "0.1.0",
  "description": "Interactive explorer of kinetic proofreading at the bacterial ribosome",
  "type": "module",
  "scripts": {
    "test": "node --test tests/",
    "serve": "python3 -m http.server 8000"
  }
}
```

- [ ] **Step 2: Write `.gitignore`**

```
node_modules/
.DS_Store
```

- [ ] **Step 3: Write `README.md`**

```markdown
# ribosome-proofreading

Interactive explorer of kinetic proofreading at the bacterial ribosome.

## Run

```
npm run serve
# open http://localhost:8000
```

## Test (pure-logic core)

```
npm test
```

## Design

See `docs/superpowers/specs/2026-04-16-ribosome-proofreading-design.md`.
```

- [ ] **Step 4: Write `index.html` stub**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>ribosome-proofreading</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main id="app">
    <section id="assembly-line"></section>
    <section id="state-machine"></section>
    <section id="bottom">
      <div id="controls"></div>
      <div id="observables"></div>
    </section>
  </main>
  <script type="module" src="./src/main.mjs"></script>
</body>
</html>
```

- [ ] **Step 5: Write `style.css` stub**

```css
:root {
  --bg: #0a0a0f;
  --fg: #e8e8ec;
  --accent: #4ade80;
  --muted: #555;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--fg);
  font-family: ui-sans-serif, system-ui, sans-serif;
}
#app {
  display: grid;
  grid-template-rows: 15vh 60vh 25vh;
  height: 100vh;
}
#assembly-line, #state-machine, #bottom { border-bottom: 1px solid var(--muted); }
#bottom { display: grid; grid-template-columns: 1fr 1fr; }
```

- [ ] **Step 6: Verify Node test runner works**

Run: `mkdir tests && printf 'import { test } from "node:test";\nimport assert from "node:assert";\ntest("sanity", () => { assert.equal(1+1, 2); });\n' > tests/sanity.test.mjs && npm test`

Expected: output contains `✔ sanity` and `pass 1`.

- [ ] **Step 7: Remove probe test and commit**

```bash
rm tests/sanity.test.mjs
git add .
git commit -m "chore: scaffold project (package.json, index.html, style.css, README)"
```

---

## Task 2: Static data module — rate constants, tRNA abundances, codon table

**Files:**
- Create: `src/trna-data.mjs`
- Test: `tests/trna-data.test.mjs`

- [ ] **Step 1: Write the failing test**

`tests/trna-data.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RATE_CONSTANTS,
  TRNA_ABUNDANCES,
  CODON_TABLE,
  ANTIBIOTIC_EFFECTS,
  DEFAULT_MRNA,
} from '../src/trna-data.mjs';

test('RATE_CONSTANTS has cognate and near values for all four transitions', () => {
  for (const k of ['k_forward_1', 'k_reject_1', 'k_accommodate', 'k_reject_2']) {
    assert.ok(RATE_CONSTANTS[k].cognate > 0, `${k}.cognate > 0`);
    assert.ok(RATE_CONSTANTS[k].near > 0, `${k}.near > 0`);
  }
});

test('cognate rates favor forward, near-cognate rates favor rejection at checkpoint 1', () => {
  const { k_forward_1, k_reject_1 } = RATE_CONSTANTS;
  assert.ok(k_forward_1.cognate > k_reject_1.cognate,
    'cognate tRNAs mostly proceed');
  assert.ok(k_reject_1.near > k_forward_1.near,
    'near-cognate tRNAs mostly reject at checkpoint 1');
});

test('TRNA_ABUNDANCES has ≥40 entries with positive copy counts', () => {
  const entries = Object.entries(TRNA_ABUNDANCES);
  assert.ok(entries.length >= 40, `got ${entries.length}`);
  for (const [name, n] of entries) {
    assert.ok(n > 0, `${name} has non-positive count ${n}`);
  }
});

test('CODON_TABLE covers all 64 codons and maps to 20 aa + stop', () => {
  assert.equal(Object.keys(CODON_TABLE).length, 64);
  const aas = new Set(Object.values(CODON_TABLE).map(e => e.aa));
  assert.ok(aas.size >= 20, `expected ≥20 amino acids, got ${aas.size}`);
  assert.ok(aas.has('*'), 'stop codon present');
});

test('ANTIBIOTIC_EFFECTS has streptomycin, kirromycin, hygromycin', () => {
  for (const ab of ['streptomycin', 'kirromycin', 'hygromycin']) {
    assert.ok(ANTIBIOTIC_EFFECTS[ab], `${ab} defined`);
  }
});

test('DEFAULT_MRNA is a multiple of 3 and starts with ATG', () => {
  assert.equal(DEFAULT_MRNA.length % 3, 0);
  assert.equal(DEFAULT_MRNA.slice(0, 3), 'ATG');
});
```

- [ ] **Step 2: Run test; expect FAIL (module missing)**

Run: `npm test`

Expected: error `Cannot find module '../src/trna-data.mjs'`.

- [ ] **Step 3: Implement `src/trna-data.mjs`**

```js
// trna-data.mjs
// Static data for the bacterial ribosome decoding model.
// Rate constants: Gromadski & Rodnina 2004 (Mol. Cell 13:191) and
// Johansson, Lovmar, Ehrenberg 2008 (PNAS 105:13159).
// These are representative values — verify at implementation review time
// against primary-paper tables.

export const RATE_CONSTANTS = {
  // s^-1
  k_forward_1:  { cognate: 260,  near: 0.4 },   // codon recognition → GTPase activation
  k_reject_1:   { cognate: 0.2,  near: 8 },     // initial-binding rejection
  k_accommodate:{ cognate: 8,    near: 0.1 },   // peptide bond + translocation commit
  k_reject_2:   { cognate: 0.5,  near: 60 },    // post-hydrolysis rejection
  // Binding rate per effective [tRNA] concentration (μM^-1 s^-1)
  k_bind:       { cognate: 140,  near: 140, non: 140 },
};

// E. coli tRNA abundances (copies per cell), dos Reis, Savva, Wernisch 2004, NAR.
// Partial list — 43 bacterial tRNAs; values rounded.
export const TRNA_ABUNDANCES = {
  'Ala1': 3250, 'Ala2': 1740, 'Arg2': 4750, 'Arg3': 639, 'Arg4': 867, 'Arg5': 420,
  'Asn':  1193, 'Asp1': 2396, 'Cys':  1587, 'Gln1': 764, 'Gln2': 881,
  'Glu2': 4717, 'Gly1': 1068, 'Gly2': 1068, 'Gly3': 4359, 'His':  639,
  'Ile1': 1737, 'Ile2': 1737, 'Leu1': 4470, 'Leu2': 943, 'Leu3': 666,
  'Leu4': 1913, 'Leu5': 1031, 'Lys':  1924, 'Met_f': 1211, 'Met_m': 706,
  'Phe':  1037, 'Pro1': 900, 'Pro2': 720, 'Pro3': 581,
  'Ser1': 1296, 'Ser2': 344, 'Ser3': 1087, 'Ser5': 764,
  'Thr1': 104, 'Thr2': 541, 'Thr3': 1095, 'Thr4': 916,
  'Trp':  943, 'Tyr1': 769, 'Tyr2': 1261, 'Val1': 3840, 'Val2A': 630,
};

// Standard genetic code + cognate tRNA name for each codon.
// aa uses one-letter; '*' = stop.
export const CODON_TABLE = buildCodonTable();

function buildCodonTable() {
  const raw = `
    TTT F Phe  TTC F Phe  TTA L Leu1 TTG L Leu1
    CTT L Leu4 CTC L Leu4 CTA L Leu5 CTG L Leu2
    ATT I Ile1 ATC I Ile1 ATA I Ile2 ATG M Met_m
    GTT V Val1 GTC V Val1 GTA V Val1 GTG V Val2A
    TCT S Ser1 TCC S Ser1 TCA S Ser3 TCG S Ser5
    CCT P Pro1 CCC P Pro1 CCA P Pro2 CCG P Pro3
    ACT T Thr2 ACC T Thr2 ACA T Thr4 ACG T Thr3
    GCT A Ala1 GCC A Ala1 GCA A Ala2 GCG A Ala2
    TAT Y Tyr1 TAC Y Tyr1 TAA * _    TAG * _
    CAT H His  CAC H His  CAA Q Gln1 CAG Q Gln2
    AAT N Asn  AAC N Asn  AAA K Lys  AAG K Lys
    GAT D Asp1 GAC D Asp1 GAA E Glu2 GAG E Glu2
    TGT C Cys  TGC C Cys  TGA * _    TGG W Trp
    CGT R Arg2 CGC R Arg2 CGA R Arg3 CGG R Arg4
    AGT S Ser2 AGC S Ser2 AGA R Arg5 AGG R Arg5
    GGT G Gly3 GGC G Gly3 GGA G Gly1 GGG G Gly2
  `;
  const out = {};
  const tokens = raw.trim().split(/\s+/);
  for (let i = 0; i < tokens.length; i += 3) {
    out[tokens[i]] = { aa: tokens[i+1], trna: tokens[i+2] };
  }
  return out;
}

export const ANTIBIOTIC_EFFECTS = {
  streptomycin: {
    // Lowers discrimination at checkpoint 1 — effectively a 10× drop in
    // near-cognate rejection rate (Gromadski & Rodnina 2004 extensions).
    'k_reject_1.near': 0.1, // multiplier
  },
  kirromycin: {
    // Traps EF-Tu on the ribosome post-GTP-hydrolysis (Pape, Wintermeyer,
    // Rodnina 1998). Drives k_accommodate → ~0.
    'k_accommodate.cognate': 0.01,
    'k_accommodate.near':    0.01,
  },
  hygromycin: {
    // Blocks translocation; modeled as halting the ribosome after a
    // successful acceptance.
    halt_after_accept: true,
  },
};

// First ~30 codons of E. coli dhfr (dihydrofolate reductase) ORF.
export const DEFAULT_MRNA =
  'ATGATCAGTCTGATTGCGGCGTTAGCGGTAGATCGCGTTATCGGCATGGAAAACGCC' +
  'ATGCCGTGGAACCTGCCTGCCGATCTCGCCTGGTTTAAACGC';
```

- [ ] **Step 4: Run tests; expect PASS**

Run: `npm test`. All six tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/trna-data.mjs tests/trna-data.test.mjs
git commit -m "feat: static data module (rate constants, tRNA abundances, codon table)"
```

---

## Task 3: tRNA classifier — cognate/near/non precomputation

**Files:**
- Create: `src/trna-classify.mjs`
- Test: `tests/trna-classify.test.mjs`

Classification rule (per spec §4.1): **cognate** = Watson-Crick at codon positions 1 & 2 + wobble-allowed at 3. **Near-cognate** = exactly one mismatch at position 1 or 2, position 3 wobble-allowed. **Non-cognate** = else.

Wobble rules (simplified Crick): anticodon position 34 pairs with codon position 3; G-U and U-G wobbles allowed.

- [ ] **Step 1: Write the failing test**

`tests/trna-classify.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify, buildClassMatrix } from '../src/trna-classify.mjs';

test('classify: exact Watson-Crick match → cognate', () => {
  // Phe codon TTC, tRNA-Phe anticodon GAA (reads TTC, TTT via wobble)
  assert.equal(classify('TTC', { anticodon: 'GAA' }), 'cognate');
});

test('classify: G-U wobble at position 3 → cognate', () => {
  // tRNA-Phe anticodon GAA reads TTT via G-U wobble at position 3
  assert.equal(classify('TTT', { anticodon: 'GAA' }), 'cognate');
});

test('classify: single mismatch at position 1 → near-cognate', () => {
  // Codon CTC vs tRNA-Phe anticodon GAA: position 1 C vs required A — mismatch
  assert.equal(classify('CTC', { anticodon: 'GAA' }), 'near');
});

test('classify: two mismatches at positions 1 and 2 → non-cognate', () => {
  assert.equal(classify('CAC', { anticodon: 'GAA' }), 'non');
});

test('buildClassMatrix: each sense codon has ≥1 cognate tRNA', () => {
  const matrix = buildClassMatrix();
  for (const codon of Object.keys(matrix)) {
    if (codon === 'TAA' || codon === 'TAG' || codon === 'TGA') continue; // stop
    const cog = Object.values(matrix[codon]).filter(c => c === 'cognate');
    assert.ok(cog.length >= 1, `${codon}: no cognate tRNA found`);
  }
});
```

- [ ] **Step 2: Run; expect FAIL**

Run: `npm test`; expect missing-module error.

- [ ] **Step 3: Implement `src/trna-classify.mjs`**

```js
// trna-classify.mjs
// Assign each (codon, tRNA) pair to cognate / near / non per spec §4.1.

import { CODON_TABLE, TRNA_ABUNDANCES } from './trna-data.mjs';

const TRNA_ANTICODONS = {
  // Minimal anticodon lookup — in a full build these come from genomic tRNA-scan data.
  // Anticodons are written 5'→3'; pair reverse-complementarily with codon 5'→3'.
  Ala1: 'GGC', Ala2: 'TGC', Arg2: 'ACG', Arg3: 'TCG', Arg4: 'CCG', Arg5: 'TCT',
  Asn:  'GTT', Asp1: 'GTC', Cys:  'GCA', Gln1: 'TTG', Gln2: 'CTG',
  Glu2: 'TTC', Gly1: 'TCC', Gly2: 'CCC', Gly3: 'GCC', His:  'GTG',
  Ile1: 'GAT', Ile2: 'CAT', Leu1: 'CAA', Leu2: 'CAG', Leu3: 'GAG',
  Leu4: 'TAG', Leu5: 'TAA', Lys: 'TTT', Met_f: 'CAT', Met_m: 'CAT',
  Phe: 'GAA', Pro1: 'CGG', Pro2: 'TGG', Pro3: 'GGG',
  Ser1: 'GGA', Ser2: 'GCT', Ser3: 'TGA', Ser5: 'CGA',
  Thr1: 'GGT', Thr2: 'TGT', Thr3: 'CGT', Thr4: 'GGT',
  Trp: 'CCA', Tyr1: 'GTA', Tyr2: 'ATA', Val1: 'TAC', Val2A: 'GAC',
};

function pairs(codonBase, anticodonBase, allowWobble) {
  const wc = { A: 'T', T: 'A', G: 'C', C: 'G' };
  if (wc[codonBase] === anticodonBase) return true;
  if (!allowWobble) return false;
  // Crick wobble: codon 3'-base pairs with anticodon 5'-base
  if (codonBase === 'T' && anticodonBase === 'G') return true;
  if (codonBase === 'G' && anticodonBase === 'T') return true;
  return false;
}

export function classify(codon, trna) {
  const ac = trna.anticodon ?? TRNA_ANTICODONS[trna.name ?? trna];
  if (!ac) throw new Error(`Unknown tRNA: ${JSON.stringify(trna)}`);
  // Anticodon reversed so that codon[i] pairs with acRev[i].
  const acRev = ac.split('').reverse().join('');
  let mismatches = 0;
  for (let i = 0; i < 2; i++) {
    if (!pairs(codon[i], acRev[i], false)) mismatches++;
  }
  const p3match = pairs(codon[2], acRev[2], true);

  if (mismatches === 0 && p3match) return 'cognate';
  if (mismatches === 1 && p3match) return 'near';
  return 'non';
}

export function buildClassMatrix() {
  const trnaNames = Object.keys(TRNA_ABUNDANCES);
  const codons = Object.keys(CODON_TABLE);
  const matrix = {};
  for (const codon of codons) {
    matrix[codon] = {};
    for (const t of trnaNames) {
      matrix[codon][t] = classify(codon, { name: t });
    }
  }
  return matrix;
}

/** Effective per-class concentration at a given codon, in μM.
 *  Scales TRNA_ABUNDANCES (copies/cell) to concentration using cellVolumeFL. */
export function classConcentrations(codon, matrix, cellVolumeFL = 1.0) {
  // copies → moles = copies / 6.022e23; volume L = fL × 1e-15; μM = mol/L × 1e6.
  const scale = 1e15 / (6.022e23 * cellVolumeFL) * 1e6;
  const sums = { cognate: 0, near: 0, non: 0 };
  for (const [trna, n] of Object.entries(TRNA_ABUNDANCES)) {
    sums[matrix[codon][trna]] += n;
  }
  return {
    cognate: sums.cognate * scale,
    near:    sums.near    * scale,
    non:     sums.non     * scale,
  };
}
```

- [ ] **Step 4: Run tests; expect PASS**

Run: `npm test`. If any codon lacks a cognate tRNA, cross-check `TRNA_ANTICODONS` against NCBI tRNA tables and fix the affected entry.

- [ ] **Step 5: Commit**

```bash
git add src/trna-classify.mjs tests/trna-classify.test.mjs
git commit -m "feat: tRNA classification matrix (cognate/near/non with Crick wobble)"
```

---

## Task 4: mRNA module — parse and iterate

**Files:**
- Create: `src/mrna.mjs`
- Test: `tests/mrna.test.mjs`

- [ ] **Step 1: Write the failing test**

`tests/mrna.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codonAt, parseFasta, countCodons } from '../src/mrna.mjs';

test('codonAt returns codon at index i (zero-based)', () => {
  assert.equal(codonAt('ATGGAACGT', 0), 'ATG');
  assert.equal(codonAt('ATGGAACGT', 1), 'GAA');
  assert.equal(codonAt('ATGGAACGT', 2), 'CGT');
});

test('countCodons', () => {
  assert.equal(countCodons('ATGGAACGT'), 3);
  assert.equal(countCodons('ATGGAACG'), 2); // truncated
});

test('parseFasta strips header and whitespace, uppercases, validates DNA', () => {
  const txt = '>my seq\nATGGAA\nCGTAAA\n';
  assert.equal(parseFasta(txt), 'ATGGAACGTAAA');
  assert.throws(() => parseFasta('>x\nATGX'), /invalid/i);
});
```

- [ ] **Step 2: Run; expect FAIL**

- [ ] **Step 3: Implement `src/mrna.mjs`**

```js
// mrna.mjs — sequence handling.

export function codonAt(seq, i) {
  return seq.slice(i * 3, i * 3 + 3);
}

export function countCodons(seq) {
  return Math.floor(seq.length / 3);
}

export function parseFasta(text) {
  const body = text
    .split('\n')
    .filter(line => !line.startsWith('>'))
    .join('')
    .toUpperCase()
    .replace(/\s/g, '');
  if (!/^[ATGC]+$/.test(body)) {
    throw new Error(`invalid DNA sequence: contains non-ATGC characters`);
  }
  return body;
}
```

- [ ] **Step 4: Run; expect PASS**

- [ ] **Step 5: Commit**

```bash
git add src/mrna.mjs tests/mrna.test.mjs
git commit -m "feat: mRNA parsing and codon iteration"
```

---

## Task 5: Kinetics core — single-codon Gillespie step

**Files:**
- Create: `src/kinetics.mjs`
- Test: `tests/kinetics.test.mjs`

Model: per spec §4.1, three tRNA classes compete at C0 with rates k_bind × [T_class]. On entering C1 the class is fixed. Transitions from C1: k_forward (→ C2) or k_reject_1 (→ rejected, return to C0). From C2: k_accommodate (→ accepted) or k_reject_2 (→ rejected, return to C0). GTP hydrolysis occurs on every C1 → C2 transition (counter increments).

- [ ] **Step 1: Write the failing test**

`tests/kinetics.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateCodon, defaultConfig } from '../src/kinetics.mjs';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('simulateCodon eventually returns accepted=true', () => {
  const rng = mulberry32(42);
  const result = simulateCodon({
    concentrations: { cognate: 10, near: 0, non: 0 },
    config: defaultConfig(),
    rng,
  });
  assert.equal(result.accepted, true);
  assert.ok(result.dt > 0, 'total dwell time > 0');
  assert.ok(result.gtpCount >= 1, 'at least one GTP hydrolysis (C1 → C2)');
  assert.equal(result.acceptedClass, 'cognate');
});

test('simulateCodon with only near-cognate concentration → misincorporation', () => {
  const rng = mulberry32(7);
  const result = simulateCodon({
    concentrations: { cognate: 0, near: 10, non: 0 },
    config: defaultConfig(),
    rng,
  });
  assert.equal(result.accepted, true);
  assert.equal(result.acceptedClass, 'near');
});

test('simulateCodon records rejections in events', () => {
  const rng = mulberry32(99);
  const result = simulateCodon({
    concentrations: { cognate: 0.01, near: 50, non: 50 },
    config: defaultConfig(),
    rng,
  });
  const rejections1 = result.events.filter(e => e === 'reject_1').length;
  const rejections2 = result.events.filter(e => e === 'reject_2').length;
  assert.ok(rejections1 + rejections2 >= 1, 'some rejection must happen');
});
```

- [ ] **Step 2: Run; expect FAIL**

- [ ] **Step 3: Implement `src/kinetics.mjs`**

```js
// kinetics.mjs — Gillespie sampler for bacterial ribosomal decoding.
// Pure logic, no DOM. All randomness via injected rng (default: Math.random).

import { RATE_CONSTANTS } from './trna-data.mjs';

export function defaultConfig() {
  return {
    // f1, f2 are multipliers applied to the near-cognate rejection rates.
    // f=1 → wild-type. Larger f = stronger discrimination (faster near rejection).
    f1: 1,
    f2: 1,
    ablate_checkpoint_2: false,
    antibiotic: null, // null | 'streptomycin' | 'kirromycin' | 'hygromycin'
    T_scale: 1,
  };
}

function sampleTau(lambda, rng) {
  return -Math.log(1 - rng()) / lambda;
}

function sampleChoice(rates, rng) {
  const total = rates.reduce((s, r) => s + r.rate, 0);
  let u = rng() * total;
  for (const r of rates) {
    u -= r.rate;
    if (u <= 0) return r;
  }
  return rates[rates.length - 1]; // numerical safety
}

/** Applies f1/f2 sliders and antibiotic overrides.
 *  Per spec §10: f_i scales near-cognate k_reject_i directly (no forward compensation). */
function resolveRates(config) {
  const r = {
    k_forward_1:  { ...RATE_CONSTANTS.k_forward_1 },
    k_reject_1:   { ...RATE_CONSTANTS.k_reject_1 },
    k_accommodate:{ ...RATE_CONSTANTS.k_accommodate },
    k_reject_2:   { ...RATE_CONSTANTS.k_reject_2 },
    k_bind:       { ...RATE_CONSTANTS.k_bind },
  };
  r.k_reject_1.near *= config.f1;
  r.k_reject_2.near *= config.f2;
  if (config.ablate_checkpoint_2) {
    r.k_reject_2.cognate = 0;
    r.k_reject_2.near = 0;
  }
  if (config.antibiotic === 'streptomycin') {
    r.k_reject_1.near *= 0.1;
  } else if (config.antibiotic === 'kirromycin') {
    r.k_accommodate.cognate *= 0.01;
    r.k_accommodate.near    *= 0.01;
  }
  return r;
}

export function simulateCodon({
  concentrations,
  config,
  rng = Math.random,
  maxIter = 10000,
}) {
  const rates = resolveRates(config);
  const conc = {
    cognate: concentrations.cognate * config.T_scale,
    near:    concentrations.near    * config.T_scale,
    non:     concentrations.non     * config.T_scale,
  };
  const events = [];
  let dt = 0;
  let gtpCount = 0;
  let state = 'C0';
  let currentClass = null;

  for (let i = 0; i < maxIter; i++) {
    if (state === 'C0') {
      const options = [
        { rate: rates.k_bind.cognate * conc.cognate, target: 'C1', klass: 'cognate' },
        { rate: rates.k_bind.near    * conc.near,    target: 'C1', klass: 'near'    },
        { rate: rates.k_bind.non     * conc.non,     target: 'C1', klass: 'non'     },
      ].filter(o => o.rate > 0);
      if (options.length === 0) throw new Error('no tRNA available at C0');
      const total = options.reduce((s, o) => s + o.rate, 0);
      dt += sampleTau(total, rng);
      const chosen = sampleChoice(options, rng);
      currentClass = chosen.klass;
      state = 'C1';
      events.push(`bind_${currentClass}`);
    } else if (state === 'C1') {
      const klass = currentClass === 'non' ? 'near' : currentClass;
      const options = [
        { rate: rates.k_forward_1[klass], target: 'C2',       label: 'forward_1' },
        { rate: rates.k_reject_1[klass],  target: 'rejected', label: 'reject_1'  },
      ];
      const total = options.reduce((s, o) => s + o.rate, 0);
      dt += sampleTau(total, rng);
      const chosen = sampleChoice(options, rng);
      events.push(chosen.label);
      if (chosen.target === 'C2') {
        gtpCount++;
        state = 'C2';
      } else {
        state = 'C0';
      }
    } else if (state === 'C2') {
      const klass = currentClass === 'non' ? 'near' : currentClass;
      const options = [
        { rate: rates.k_accommodate[klass], target: 'accepted', label: 'accept' },
        { rate: rates.k_reject_2[klass],    target: 'rejected', label: 'reject_2' },
      ];
      const total = options.reduce((s, o) => s + o.rate, 0);
      if (total === 0) {
        throw new Error('C2 with zero total rate (check ablation + kirromycin combo)');
      }
      dt += sampleTau(total, rng);
      const chosen = sampleChoice(options, rng);
      events.push(chosen.label);
      if (chosen.target === 'accepted') {
        return {
          accepted: true,
          acceptedClass: currentClass === 'non' ? 'near' : currentClass,
          dt,
          gtpCount,
          events,
        };
      } else {
        state = 'C0';
      }
    }
  }
  return { accepted: false, acceptedClass: null, dt, gtpCount, events };
}
```

- [ ] **Step 4: Run; expect PASS**

- [ ] **Step 5: Commit**

```bash
git add src/kinetics.mjs tests/kinetics.test.mjs
git commit -m "feat: Gillespie sampler for single-codon decoding with C0 three-way competition"
```

---

## Task 6: Kinetics batch runner

**Files:**
- Modify: `src/kinetics.mjs` (add `runBatch`)
- Modify: `tests/kinetics.test.mjs` (add tests)

- [ ] **Step 1: Add the failing tests**

Append to `tests/kinetics.test.mjs`:

```js
import { runBatch } from '../src/kinetics.mjs';
import { buildClassMatrix, classConcentrations } from '../src/trna-classify.mjs';
import { DEFAULT_MRNA } from '../src/trna-data.mjs';

test('runBatch returns stats over N codons', () => {
  const matrix = buildClassMatrix();
  const result = runBatch({
    n: 200,
    mrna: DEFAULT_MRNA,
    classMatrix: matrix,
    config: defaultConfig(),
    rng: mulberry32(2026),
  });
  assert.equal(result.accepted + result.failed, 200);
  assert.ok(result.totalSimTime > 0);
  assert.ok(result.speed > 0, 'codons per second > 0');
  assert.ok(result.errorRate >= 0 && result.errorRate <= 1);
  assert.ok(result.gtpTax >= 1, 'gtpTax ≥ 1 (at least one GTP per accepted)');
});

test('runBatch reproducibility with same seed', () => {
  const matrix = buildClassMatrix();
  const cfg = defaultConfig();
  const a = runBatch({ n: 50, mrna: DEFAULT_MRNA, classMatrix: matrix, config: cfg, rng: mulberry32(1) });
  const b = runBatch({ n: 50, mrna: DEFAULT_MRNA, classMatrix: matrix, config: cfg, rng: mulberry32(1) });
  assert.equal(a.errorRate, b.errorRate);
  assert.equal(a.totalSimTime, b.totalSimTime);
});
```

- [ ] **Step 2: Run; expect FAIL (runBatch missing)**

- [ ] **Step 3: Implement `runBatch` in `src/kinetics.mjs`**

Append to `src/kinetics.mjs`:

```js
import { classConcentrations } from './trna-classify.mjs';
import { codonAt, countCodons } from './mrna.mjs';

export function runBatch({ n, mrna, classMatrix, config, rng = Math.random }) {
  const numCodons = countCodons(mrna);
  let accepted = 0, failed = 0, misincorporations = 0;
  let totalSimTime = 0, totalGtp = 0;
  const decodingTimes = { cognate: [], near: [] };
  const eventCounts = { reject_1: 0, reject_2: 0, accept: 0 };

  for (let i = 0; i < n; i++) {
    const codon = codonAt(mrna, i % numCodons);
    const conc = classConcentrations(codon, classMatrix);
    const result = simulateCodon({ concentrations: conc, config, rng });
    if (result.accepted) {
      accepted++;
      if (result.acceptedClass === 'near') misincorporations++;
      totalSimTime += result.dt;
      totalGtp += result.gtpCount;
      decodingTimes[result.acceptedClass].push(result.dt);
      eventCounts.accept++;
      eventCounts.reject_1 += result.events.filter(e => e === 'reject_1').length;
      eventCounts.reject_2 += result.events.filter(e => e === 'reject_2').length;
    } else {
      failed++;
    }
  }
  return {
    n, accepted, failed, misincorporations,
    totalSimTime, speed: accepted / totalSimTime,
    errorRate: accepted > 0 ? misincorporations / accepted : 0,
    gtpTax: accepted > 0 ? totalGtp / accepted : 0,
    decodingTimes,
    eventCounts,
  };
}
```

- [ ] **Step 4: Run; expect PASS**

- [ ] **Step 5: Commit**

```bash
git add src/kinetics.mjs tests/kinetics.test.mjs
git commit -m "feat: runBatch() over N codons with per-class stats"
```

---

## Task 7: Sanity checks from spec §8

**Files:**
- Create: `src/sanity-checks.mjs`
- Test: `tests/sanity-checks.test.mjs`

- [ ] **Step 1: Write the failing test**

`tests/sanity-checks.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkMultiplicativity,
  checkAblation,
  checkConcentrationIndependence,
  checkGtpAccounting,
} from '../src/sanity-checks.mjs';

test('multiplicativity: increasing f1·f2 reduces error', () => {
  const r = checkMultiplicativity({ f1: 2, f2: 2, n: 5000, seed: 1 });
  assert.ok(r.passed, `multiplicativity failed: ${r.message}`);
});

test('ablation: with checkpoint 2 ablated, error rises vs wild-type', () => {
  const r = checkAblation({ n: 5000, seed: 2 });
  assert.ok(r.passed, r.message);
});

test('concentration independence: speed scales with [T], fidelity does not', () => {
  const r = checkConcentrationIndependence({ n: 5000, seed: 3 });
  assert.ok(r.passed, r.message);
});

test('GTP accounting is exact', () => {
  const r = checkGtpAccounting({ n: 2000, seed: 4 });
  assert.ok(r.passed, r.message);
});
```

- [ ] **Step 2: Run; expect FAIL**

- [ ] **Step 3: Implement `src/sanity-checks.mjs`**

```js
// sanity-checks.mjs — invariant tests from spec §8.
// Run either from the Node test runner or from a UI button in the page.

import { runBatch, defaultConfig } from './kinetics.mjs';
import { buildClassMatrix } from './trna-classify.mjs';
import { DEFAULT_MRNA } from './trna-data.mjs';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wilsonCI(p, n, z = 1.96) {
  const denom = 1 + z*z/n;
  const centre = (p + z*z/(2*n)) / denom;
  const half = z * Math.sqrt(p*(1-p)/n + z*z/(4*n*n)) / denom;
  return [centre - half, centre + half];
}

export function checkMultiplicativity({ f1, f2, n, seed }) {
  const matrix = buildClassMatrix();
  const cfg = { ...defaultConfig(), f1, f2 };
  const result = runBatch({ n, mrna: DEFAULT_MRNA, classMatrix: matrix, config: cfg, rng: mulberry32(seed) });
  const baseline = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: { ...defaultConfig(), f1: 1, f2: 1 },
    rng: mulberry32(seed),
  });
  const ratio = baseline.errorRate / Math.max(result.errorRate, 1e-9);
  const passed = ratio >= 2;
  return {
    passed,
    message: `baseline/tuned error ratio = ${ratio.toFixed(2)} (expected ≥ 2 at f1·f2 = ${f1*f2})`,
    observed: result.errorRate,
    baselineError: baseline.errorRate,
  };
}

export function checkAblation({ n, seed }) {
  const matrix = buildClassMatrix();
  const ablated = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: { ...defaultConfig(), ablate_checkpoint_2: true },
    rng: mulberry32(seed),
  });
  const wildtype = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: defaultConfig(),
    rng: mulberry32(seed),
  });
  const passed = ablated.errorRate > wildtype.errorRate;
  return {
    passed,
    message: `ablated (${ablated.errorRate.toExponential(2)}) > wild-type (${wildtype.errorRate.toExponential(2)})`,
  };
}

export function checkConcentrationIndependence({ n, seed }) {
  const matrix = buildClassMatrix();
  const r1 = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: { ...defaultConfig(), T_scale: 1 },
    rng: mulberry32(seed),
  });
  const r2 = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: { ...defaultConfig(), T_scale: 2 },
    rng: mulberry32(seed),
  });
  const speedRatio = r2.speed / r1.speed;
  const errorDelta = Math.abs(r2.errorRate - r1.errorRate);
  const [lo1, hi1] = wilsonCI(r1.errorRate, n);
  const overlaps = r2.errorRate >= lo1 && r2.errorRate <= hi1 + 0.001;
  const passed = speedRatio > 1.5 && speedRatio < 2.5 && (overlaps || errorDelta < 0.005);
  return {
    passed,
    message: `speedRatio=${speedRatio.toFixed(2)} errorDelta=${errorDelta.toExponential(2)}`,
  };
}

export function checkGtpAccounting({ n, seed }) {
  const matrix = buildClassMatrix();
  const result = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: defaultConfig(),
    rng: mulberry32(seed),
  });
  const expected = result.eventCounts.accept + result.eventCounts.reject_2;
  const actualGtp = result.gtpTax * result.accepted;
  const passed = Math.abs(actualGtp - expected) < 0.5;
  return {
    passed,
    message: `gtp=${actualGtp.toFixed(0)} expected=accept+reject_2=${expected}`,
  };
}

export function runAllSanityChecks() {
  return {
    multiplicativity:           checkMultiplicativity({ f1: 2, f2: 2, n: 5000, seed: 1 }),
    ablation:                   checkAblation({ n: 5000, seed: 2 }),
    concentration_independence: checkConcentrationIndependence({ n: 5000, seed: 3 }),
    gtp_accounting:             checkGtpAccounting({ n: 2000, seed: 4 }),
  };
}
```

- [ ] **Step 4: Run; expect PASS**

If any check fails: investigate the underlying physics assumption, not the tolerance. Likely failure modes: (1) rate constants producing unphysical numbers, (2) `classConcentrations` returning zero for common codons, (3) slider semantics disagreeing with spec §10.

- [ ] **Step 5: Commit**

```bash
git add src/sanity-checks.mjs tests/sanity-checks.test.mjs
git commit -m "feat: sanity checks (multiplicativity, ablation, concentration independence, GTP accounting)"
```

---

## Task 8: Sim orchestrator — shared clock, event emitter, two modes

**Files:**
- Create: `src/sim.mjs`
- Test: `tests/sim.test.mjs`

- [ ] **Step 1: Write the failing test**

`tests/sim.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.mjs';

test('Sim emits codonAccepted for each accepted codon in batch mode', async () => {
  const sim = new Sim();
  let accepts = 0;
  sim.on('codonAccepted', () => accepts++);
  const summary = await sim.runBatch({ n: 100, seed: 42 });
  assert.equal(accepts, summary.accepted);
  assert.ok(summary.totalSimTime > 0);
});

test('Sim setConfig overrides propagate to simulation', async () => {
  const sim = new Sim();
  sim.setConfig({ f1: 10, f2: 10 });
  const strict = await sim.runBatch({ n: 1000, seed: 1 });
  sim.setConfig({ f1: 1, f2: 1 });
  const loose = await sim.runBatch({ n: 1000, seed: 1 });
  assert.ok(loose.errorRate > strict.errorRate,
    `expected loose (${loose.errorRate}) > strict (${strict.errorRate})`);
});
```

- [ ] **Step 2: Run; expect FAIL**

- [ ] **Step 3: Implement `src/sim.mjs`**

```js
// sim.mjs — orchestrator. Owns shared sim-time, manages event emission,
// and provides stream vs batch run modes.

import { simulateCodon, defaultConfig } from './kinetics.mjs';
import { buildClassMatrix, classConcentrations } from './trna-classify.mjs';
import { DEFAULT_MRNA } from './trna-data.mjs';
import { codonAt, countCodons } from './mrna.mjs';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Sim {
  constructor() {
    this.config = defaultConfig();
    this.classMatrix = buildClassMatrix();
    this.mrna = DEFAULT_MRNA;
    this.simTime = 0;
    this.listeners = {};
    this.running = false;
    this.streamHandle = null;
    this.speedFactor = 0.025; // 40× slowed default
  }

  on(eventName, fn) {
    (this.listeners[eventName] ??= new Set()).add(fn);
    return () => this.listeners[eventName].delete(fn);
  }

  emit(eventName, payload) {
    this.listeners[eventName]?.forEach(fn => fn(payload));
  }

  setConfig(partial) {
    this.config = { ...this.config, ...partial };
    this.emit('configChanged', this.config);
  }

  setMrna(seq) {
    this.mrna = seq;
    this.emit('mrnaChanged', seq);
  }

  async runBatch({ n, seed = Date.now() }) {
    const rng = mulberry32(seed);
    const numCodons = countCodons(this.mrna);
    let accepted = 0, misincorporations = 0;
    let totalSimTime = 0, totalGtp = 0;
    const decodingTimes = { cognate: [], near: [] };
    const eventCounts = { reject_1: 0, reject_2: 0, accept: 0 };

    const CHUNK = 200;
    for (let i = 0; i < n; i++) {
      const codon = codonAt(this.mrna, i % numCodons);
      const conc = classConcentrations(codon, this.classMatrix);
      const r = simulateCodon({ concentrations: conc, config: this.config, rng });
      if (r.accepted) {
        accepted++;
        if (r.acceptedClass === 'near') misincorporations++;
        totalSimTime += r.dt;
        totalGtp += r.gtpCount;
        decodingTimes[r.acceptedClass].push(r.dt);
        eventCounts.accept++;
        eventCounts.reject_1 += r.events.filter(e => e === 'reject_1').length;
        eventCounts.reject_2 += r.events.filter(e => e === 'reject_2').length;
        this.simTime += r.dt;
        this.emit('decodingEvent', { codonIndex: i, result: r });
        this.emit('codonAccepted', { codonIndex: i, result: r, simTime: this.simTime });
      }
      if (i % CHUNK === CHUNK - 1) await new Promise(res => setTimeout(res, 0));
    }
    const summary = {
      n, accepted, misincorporations,
      failed: n - accepted,
      totalSimTime,
      speed: accepted / totalSimTime,
      errorRate: accepted > 0 ? misincorporations / accepted : 0,
      gtpTax: accepted > 0 ? totalGtp / accepted : 0,
      decodingTimes,
      eventCounts,
      configSnapshot: { ...this.config },
    };
    this.emit('batchComplete', summary);
    return summary;
  }

  /** rAF-paced stream mode: one decoding event at a time, animated.
   *  speedFactor: wall-time ratio — 1 = real-time (~20 codons/sec), 0.025 = ~40× slow. */
  startStream({ seed = Date.now() } = {}) {
    if (this.running) return;
    this.running = true;
    const rng = mulberry32(seed);
    const numCodons = countCodons(this.mrna);
    let i = 0;
    let pendingEvent = null;
    let pendingUntil = 0;
    const tick = (now) => {
      if (!this.running) return;
      if (!pendingEvent) {
        const codon = codonAt(this.mrna, i % numCodons);
        const conc = classConcentrations(codon, this.classMatrix);
        const result = simulateCodon({ concentrations: conc, config: this.config, rng });
        pendingEvent = { codonIndex: i, result };
        pendingUntil = now + (result.dt * 1000) / this.speedFactor;
        this.emit('decodingEvent', pendingEvent);
      }
      if (now >= pendingUntil) {
        this.simTime += pendingEvent.result.dt;
        this.emit('codonAccepted', {
          codonIndex: pendingEvent.codonIndex,
          result: pendingEvent.result,
          simTime: this.simTime,
        });
        pendingEvent = null;
        i++;
      }
      this.streamHandle = requestAnimationFrame(tick);
    };
    this.streamHandle = requestAnimationFrame(tick);
  }

  pauseStream() {
    this.running = false;
    if (this.streamHandle) cancelAnimationFrame(this.streamHandle);
  }

  setSpeedFactor(v) {
    this.speedFactor = v;
    this.emit('speedChanged', v);
  }
}
```

Note: `requestAnimationFrame` is browser-only. The Node tests only exercise `runBatch`; stream-mode tests are manual in-browser.

- [ ] **Step 4: Run tests; expect PASS**

- [ ] **Step 5: Commit**

```bash
git add src/sim.mjs tests/sim.test.mjs
git commit -m "feat: Sim orchestrator with runBatch() and startStream()"
```

---

## Task 9: index.html layout + CSS for three regions

**Files:**
- Modify: `index.html`
- Modify: `style.css`

- [ ] **Step 1: Expand `index.html`**

Replace with:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>ribosome-proofreading</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main id="app">
    <section id="assembly-line">
      <svg id="assembly-svg" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"></svg>
    </section>
    <section id="state-machine">
      <canvas id="state-canvas"></canvas>
    </section>
    <section id="bottom">
      <div id="controls">
        <h3>Controls</h3>
        <label>f<sub>1</sub> <input type="range" id="f1" min="0" max="4" step="0.1" value="0"><output id="f1-val">1×</output></label>
        <label>f<sub>2</sub> <input type="range" id="f2" min="0" max="4" step="0.1" value="0"><output id="f2-val">1×</output></label>
        <label>[T] scale <input type="range" id="Tscale" min="-1" max="1" step="0.1" value="0"><output id="Tscale-val">1×</output></label>
        <label>Speed slow <input type="range" id="speed" min="0" max="4" step="0.1" value="1.6"><output id="speed-val">40×</output></label>
        <label>Antibiotic
          <select id="antibiotic">
            <option value="">none</option>
            <option value="streptomycin">streptomycin</option>
            <option value="kirromycin">kirromycin</option>
            <option value="hygromycin">hygromycin</option>
          </select>
        </label>
        <label><input type="checkbox" id="ablate"> Ablate checkpoint 2</label>
        <label>Mode
          <select id="mode">
            <option value="stream">stream</option>
            <option value="batch">batch</option>
          </select>
        </label>
        <label>Preset
          <select id="preset">
            <option value="">—</option>
            <option value="wildtype">wild-type</option>
            <option value="noproof">no proofreading</option>
            <option value="strep">streptomycin</option>
            <option value="kirro">kirromycin</option>
            <option value="hopfield">Hopfield extreme</option>
          </select>
        </label>
        <button id="run-batch">Run batch (10,000)</button>
        <button id="run-sanity">Run sanity checks</button>
        <button id="clear-pareto">Clear Pareto</button>
      </div>
      <div id="observables">
        <h3>Observables</h3>
        <div id="error-counter">error rate: —</div>
        <div id="gtp-tax">GTP/aa: —</div>
        <div id="event-pie"><svg id="pie-svg" width="120" height="120"></svg></div>
        <div id="decoding-hist"><svg id="hist-svg" width="260" height="110"></svg></div>
        <div id="pareto"><svg id="pareto-svg" width="360" height="180"></svg></div>
        <div id="sanity-report"></div>
      </div>
    </section>
  </main>
  <script type="module" src="./src/main.mjs"></script>
</body>
</html>
```

- [ ] **Step 2: Expand `style.css`**

Replace with:

```css
:root {
  --bg: #0a0a0f;
  --fg: #e8e8ec;
  --accent: #4ade80;
  --accent-cognate: #4ade80;
  --accent-near:    #f59e0b;
  --accent-non:     #f87171;
  --muted: #444;
  --panel: #15151d;
}
* { box-sizing: border-box; }
body {
  margin: 0; background: var(--bg); color: var(--fg);
  font-family: ui-sans-serif, system-ui, sans-serif;
}
h1, h2, h3 { font-family: ui-serif, Georgia, serif; font-weight: 500; }
#app { display: grid; grid-template-rows: 15vh 60vh 25vh; height: 100vh; }
#assembly-line, #state-machine, #bottom { border-bottom: 1px solid var(--muted); padding: 8px 16px; }
#state-machine { padding: 0; }
#state-canvas { display: block; width: 100%; height: 100%; }
#bottom { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 12px 16px; overflow: auto; }
#controls, #observables { background: var(--panel); border-radius: 8px; padding: 12px; display: grid; gap: 8px; align-content: start; }
#controls label { display: grid; grid-template-columns: 120px 1fr 60px; gap: 8px; align-items: center; font-size: 13px; }
button {
  background: var(--accent); color: var(--bg); border: 0; padding: 6px 12px;
  border-radius: 4px; font-family: inherit; cursor: pointer;
}
button:hover { filter: brightness(0.9); }
#observables > div { font-variant-numeric: tabular-nums; font-size: 13px; }
```

- [ ] **Step 3: Serve and visually verify layout**

Run: `npm run serve`. Open `http://localhost:8000`. Expect three horizontal regions sized 15/60/25 vh. Controls column left, observables right.

- [ ] **Step 4: Commit**

```bash
git add index.html style.css
git commit -m "feat: three-region layout (assembly-line / state-machine / bottom)"
```

---

## Task 10: DOM-safety helpers + controls module

**Files:**
- Create: `src/dom-utils.mjs`
- Create: `src/controls.mjs`
- Create: `src/main.mjs` (entry)

Slider semantics (spec §6): f₁ and f₂ log 1× to 10⁴× — slider `v ∈ [0,4]` maps to `10^v`. [T] scale log — `v ∈ [−1,1]` maps to `10^v`. Speed slider `v ∈ [0,4]` maps to slowdown `10^v` → `speedFactor = 1 / 10^v`.

- [ ] **Step 1: Create `src/dom-utils.mjs`**

```js
// dom-utils.mjs — safe DOM construction helpers.
// No innerHTML anywhere in this project; these helpers are the only DOM builders.

export function clearNode(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (k === 'textContent') node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) {
    if (c == null) continue;
    node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

export function svgEl(tag, attrs = {}, children = []) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'textContent') node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) {
    if (c == null) continue;
    node.appendChild(c);
  }
  return node;
}
```

- [ ] **Step 2: Create `src/controls.mjs`**

```js
// controls.mjs — read DOM inputs, push config to Sim.

export function wireControls(sim, { onRunBatch, onRunSanity, onClearPareto }) {
  const byId = (id) => document.getElementById(id);
  const on = (id, ev, fn) => byId(id).addEventListener(ev, fn);

  function pushConfig() {
    const f1 = Math.pow(10, +byId('f1').value);
    const f2 = Math.pow(10, +byId('f2').value);
    const Tscale = Math.pow(10, +byId('Tscale').value);
    const antibiotic = byId('antibiotic').value || null;
    const ablate_checkpoint_2 = byId('ablate').checked;
    sim.setConfig({ f1, f2, T_scale: Tscale, antibiotic, ablate_checkpoint_2 });
    byId('f1-val').textContent = `${f1.toFixed(f1 < 10 ? 1 : 0)}×`;
    byId('f2-val').textContent = `${f2.toFixed(f2 < 10 ? 1 : 0)}×`;
    byId('Tscale-val').textContent = `${Tscale.toFixed(2)}×`;
  }

  function pushSpeed() {
    const v = +byId('speed').value;
    const slow = Math.pow(10, v);
    sim.setSpeedFactor(1 / slow);
    byId('speed-val').textContent = `${slow.toFixed(0)}× slow`;
  }

  for (const id of ['f1', 'f2', 'Tscale', 'antibiotic', 'ablate']) on(id, 'input', pushConfig);
  on('speed', 'input', pushSpeed);

  on('mode', 'change', () => {
    const mode = byId('mode').value;
    if (mode === 'stream') sim.startStream({});
    else sim.pauseStream();
  });

  on('preset', 'change', () => {
    applyPreset(byId('preset').value);
    pushConfig();
  });

  function applyPreset(name) {
    const set = (id, v) => { byId(id).value = v; };
    const cb = (id, v) => { byId(id).checked = v; };
    switch (name) {
      case 'wildtype':
        set('f1', 0); set('f2', 0); set('Tscale', 0);
        set('antibiotic', ''); cb('ablate', false); break;
      case 'noproof':
        set('f1', 0); set('f2', 0); cb('ablate', true);
        set('antibiotic', ''); break;
      case 'strep':
        set('f1', 0); set('f2', 0); set('antibiotic', 'streptomycin');
        cb('ablate', false); break;
      case 'kirro':
        set('f1', 0); set('f2', 0); set('antibiotic', 'kirromycin');
        cb('ablate', false); break;
      case 'hopfield':
        set('f1', 4); set('f2', 4); set('antibiotic', '');
        cb('ablate', false); break;
    }
  }

  on('run-batch', 'click', onRunBatch);
  on('run-sanity', 'click', onRunSanity);
  on('clear-pareto', 'click', onClearPareto);

  pushConfig();
  pushSpeed();
}
```

- [ ] **Step 3: Create minimal `src/main.mjs`**

```js
// main.mjs — app entry. Wires sim + renderers + controls.

import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';

const sim = new Sim();

wireControls(sim, {
  onRunBatch:    () => sim.runBatch({ n: 10000, seed: Date.now() }),
  onRunSanity:   () => {},   // Task 16
  onClearPareto: () => {},   // Task 11
});

window.__sim = sim;
```

- [ ] **Step 4: Serve and verify slider interaction**

Run: `npm run serve`. Move the f₁ slider. In console: `__sim.config.f1` should update. Subscribe: `__sim.on('batchComplete', r => console.log(r))`; click "Run batch". Confirm `batchComplete` fires with a summary object.

- [ ] **Step 5: Commit**

```bash
git add src/dom-utils.mjs src/controls.mjs src/main.mjs
git commit -m "feat: DOM utils + controls wiring (no innerHTML anywhere)"
```

---

## Task 11: Observables — error counter, GTP tax, histogram, pie, Pareto scatter

**Files:**
- Create: `src/observables.mjs`
- Modify: `src/main.mjs`

All DOM construction uses `clearNode` + `svgEl` from `dom-utils.mjs`. No `innerHTML`.

- [ ] **Step 1: Implement `src/observables.mjs`**

```js
// observables.mjs — bottom-row displays. Subscribes to sim events.

import { clearNode, svgEl } from './dom-utils.mjs';

const PARETO_KEY = 'ribosome-proofreading.pareto.v1';

export function wireObservables(sim) {
  const errEl = document.getElementById('error-counter');
  const gtpEl = document.getElementById('gtp-tax');
  const pieSvg = document.getElementById('pie-svg');
  const histSvg = document.getElementById('hist-svg');
  const paretoSvg = document.getElementById('pareto-svg');
  const sanityEl = document.getElementById('sanity-report');

  const paretoDots = loadPareto();
  renderPareto();

  sim.on('batchComplete', (summary) => {
    errEl.textContent = `error rate: ${summary.errorRate.toExponential(2)}`;
    gtpEl.textContent = `GTP/aa: ${summary.gtpTax.toFixed(2)}`;
    renderPie(summary.eventCounts);
    renderHistogram(summary.decodingTimes);
    addParetoDot(summary);
  });

  let running = { accepted: 0, miss: 0, gtp: 0 };
  sim.on('codonAccepted', ({ result }) => {
    running.accepted++;
    if (result.acceptedClass === 'near') running.miss++;
    running.gtp += result.gtpCount;
    if (running.accepted % 10 === 0) {
      errEl.textContent = `error rate (live): ${(running.miss/running.accepted).toExponential(2)}`;
      gtpEl.textContent = `GTP/aa (live): ${(running.gtp/running.accepted).toFixed(2)}`;
    }
  });
  sim.on('configChanged', () => { running = { accepted: 0, miss: 0, gtp: 0 }; });

  function renderPie(counts) {
    clearNode(pieSvg);
    const total = counts.accept + counts.reject_1 + counts.reject_2;
    if (total === 0) return;
    const slices = [
      { v: counts.accept,   color: 'var(--accent-cognate)' },
      { v: counts.reject_1, color: 'var(--accent-near)' },
      { v: counts.reject_2, color: 'var(--accent-non)' },
    ];
    let angle = -Math.PI / 2;
    const cx = 60, cy = 60, r = 50;
    for (const s of slices) {
      const sweep = (s.v / total) * Math.PI * 2;
      const x1 = cx + r * Math.cos(angle);
      const y1 = cy + r * Math.sin(angle);
      angle += sweep;
      const x2 = cx + r * Math.cos(angle);
      const y2 = cy + r * Math.sin(angle);
      const large = sweep > Math.PI ? 1 : 0;
      const d = `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large},1 ${x2},${y2} Z`;
      pieSvg.appendChild(svgEl('path', { d, fill: s.color }));
    }
  }

  function renderHistogram(decodingTimes) {
    clearNode(histSvg);
    const bins = 20;
    const all = [...decodingTimes.cognate, ...decodingTimes.near];
    if (all.length === 0) return;
    const lo = Math.log10(Math.max(1e-6, Math.min(...all)));
    const hi = Math.log10(Math.max(...all, lo * 1.001 + 0.001));
    const binFor = (t) => Math.min(bins - 1, Math.max(0, Math.floor((Math.log10(t) - lo) / (hi - lo) * bins)));
    const counts = { cognate: new Array(bins).fill(0), near: new Array(bins).fill(0) };
    for (const t of decodingTimes.cognate) counts.cognate[binFor(t)]++;
    for (const t of decodingTimes.near)    counts.near[binFor(t)]++;
    const maxC = Math.max(1, ...counts.cognate, ...counts.near);
    const W = 260, H = 110;
    const drawSeries = (series, color) => {
      for (let i = 0; i < bins; i++) {
        if (!series[i]) continue;
        const x = (i / bins) * W;
        const bh = (series[i] / maxC) * (H - 20);
        histSvg.appendChild(svgEl('rect', {
          x, y: H - bh - 10, width: W / bins - 1, height: bh,
          fill: color, opacity: '0.7',
        }));
      }
    };
    drawSeries(counts.cognate, 'var(--accent-cognate)');
    drawSeries(counts.near,    'var(--accent-near)');
  }

  function renderPareto() {
    clearNode(paretoSvg);
    const W = 360, H = 180, pad = 24;
    if (paretoDots.length === 0) return;
    const xs = paretoDots.map(d => d.speed);
    const ys = paretoDots.map(d => d.error);
    const xmax = Math.max(...xs), xmin = 0;
    const ymin = Math.max(Math.min(...ys) * 0.5, 1e-6);
    const ymax = Math.max(...ys, 1e-2);
    const lx = (v) => pad + (v - xmin) / (xmax - xmin + 1e-9) * (W - 2*pad);
    const ly = (v) => H - pad - (Math.log10(v) - Math.log10(ymin)) / (Math.log10(ymax) - Math.log10(ymin) + 1e-9) * (H - 2*pad);
    for (const d of paretoDots) {
      paretoSvg.appendChild(svgEl('circle', {
        cx: lx(d.speed), cy: ly(d.error), r: 3, fill: styleFor(d),
      }));
    }
  }

  function styleFor(d) {
    if (d.tag === 'antibiotic') return 'var(--accent-non)';
    if (d.tag === 'ablated')    return 'var(--muted)';
    return 'var(--accent-cognate)';
  }

  function addParetoDot(summary) {
    const c = summary.configSnapshot;
    const tag = c.antibiotic ? 'antibiotic' : c.ablate_checkpoint_2 ? 'ablated' : 'f-slider';
    paretoDots.push({
      speed: summary.speed,
      error: Math.max(summary.errorRate, 1e-6),
      tag,
      config: c,
    });
    if (paretoDots.length > 200) paretoDots.shift();
    savePareto();
    renderPareto();
  }

  function loadPareto() {
    try {
      const raw = localStorage.getItem(PARETO_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }
  function savePareto() {
    try { localStorage.setItem(PARETO_KEY, JSON.stringify(paretoDots)); }
    catch {}
  }

  function renderSanity(report) {
    clearNode(sanityEl);
    const header = document.createElement('h4');
    header.textContent = 'Sanity checks';
    sanityEl.appendChild(header);
    for (const [name, r] of Object.entries(report)) {
      const line = document.createElement('div');
      line.textContent = `${r.passed ? '✅' : '❌'} ${name}: ${r.message}`;
      sanityEl.appendChild(line);
    }
  }

  return {
    clearPareto() {
      paretoDots.length = 0;
      savePareto();
      renderPareto();
    },
    renderSanity,
  };
}
```

- [ ] **Step 2: Wire in `main.mjs`**

Replace `src/main.mjs`:

```js
import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';
import { wireObservables } from './observables.mjs';

const sim = new Sim();
const observables = wireObservables(sim);

wireControls(sim, {
  onRunBatch:    () => sim.runBatch({ n: 10000, seed: Date.now() }),
  onRunSanity:   () => {}, // Task 16
  onClearPareto: () => observables.clearPareto(),
});

window.__sim = sim;
```

- [ ] **Step 3: Serve and verify**

Run: `npm run serve`. Click "Run batch (10,000)". Expect: error rate + GTP/aa populate; pie chart appears; histogram appears; Pareto scatter drops a dot. Change f₁ to ~100× (slider value 2), run again; dot lands lower-left. Refresh — dots persist.

- [ ] **Step 4: Commit**

```bash
git add src/observables.mjs src/main.mjs
git commit -m "feat: observables (error, GTP tax, pie, histogram, Pareto scatter + localStorage)"
```

---

## Task 12: Assembly-line renderer — SVG ribosome + polypeptide chain

**Files:**
- Create: `src/assembly-line.mjs`
- Modify: `src/main.mjs`

- [ ] **Step 1: Implement `src/assembly-line.mjs`**

```js
// assembly-line.mjs — top-band SVG: ribosome on mRNA + growing chain.

import { clearNode, svgEl } from './dom-utils.mjs';
import { codonAt, countCodons } from './mrna.mjs';
import { CODON_TABLE } from './trna-data.mjs';

const CODON_W = 18;
const CODON_H = 22;
const CHAIN_Y = 60;
const RIBOSOME_X = 300;

export function wireAssemblyLine(sim) {
  const svg = document.getElementById('assembly-svg');
  let mrna = sim.mrna;
  let codonIndex = 0;
  let chain = [];

  draw();

  sim.on('codonAccepted', ({ codonIndex: ci, result }) => {
    codonIndex = ci + 1;
    const codon = codonAt(mrna, ci);
    const aa = CODON_TABLE[codon]?.aa ?? '?';
    chain.push({ aa, klass: result.acceptedClass });
    if (chain.length > 60) chain.shift();
    draw();
  });

  sim.on('mrnaChanged', (seq) => { mrna = seq; codonIndex = 0; chain = []; draw(); });

  function draw() {
    clearNode(svg);
    const N = countCodons(mrna);
    const start = Math.max(0, codonIndex - 5);
    for (let i = 0; i < 16 && start + i < N; i++) {
      const ci = start + i;
      const codon = codonAt(mrna, ci);
      const g = svgEl('g', { transform: `translate(${RIBOSOME_X - 5*CODON_W + i*CODON_W}, 20)` });
      g.appendChild(svgEl('rect', {
        width: CODON_W - 2, height: CODON_H, rx: 3,
        fill: ci < codonIndex ? 'var(--muted)' : 'var(--panel)',
        stroke: ci === codonIndex ? 'var(--accent)' : 'transparent',
        'stroke-width': 2,
      }));
      const txt = svgEl('text', {
        x: (CODON_W - 2) / 2, y: 15, 'text-anchor': 'middle',
        'font-size': '10', fill: 'var(--fg)',
      });
      txt.textContent = codon;
      g.appendChild(txt);
      svg.appendChild(g);
    }
    svg.appendChild(svgEl('circle', {
      cx: RIBOSOME_X + CODON_W/2, cy: 30, r: 18,
      fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2,
    }));
    for (let i = 0; i < chain.length; i++) {
      const { aa, klass } = chain[i];
      const x = RIBOSOME_X + CODON_W/2 + (i - chain.length + 1) * 14;
      svg.appendChild(svgEl('circle', {
        cx: x, cy: CHAIN_Y, r: 6,
        fill: klass === 'near' ? 'var(--accent-near)' : 'var(--accent-cognate)',
      }));
      const t = svgEl('text', {
        x, y: CHAIN_Y + 3, 'text-anchor': 'middle',
        'font-size': '9', fill: 'var(--bg)',
      });
      t.textContent = aa;
      svg.appendChild(t);
    }
  }
}
```

- [ ] **Step 2: Wire in `main.mjs`**

Add to `src/main.mjs`:

```js
import { wireAssemblyLine } from './assembly-line.mjs';
// ...after wireObservables:
wireAssemblyLine(sim);
```

- [ ] **Step 3: Serve and verify**

Run: `npm run serve`. In console: `__sim.startStream()`. Expect the ribosome ring centered while codons scroll past; polypeptide chain beads grow to the left of the ribosome with aa letters. Near-cognate accepts appear as amber beads.

- [ ] **Step 4: Commit**

```bash
git add src/assembly-line.mjs src/main.mjs
git commit -m "feat: assembly-line SVG renderer (ribosome + growing chain)"
```

---

## Task 13: State-machine renderer — Canvas nodes, edges, animated particles

**Files:**
- Create: `src/state-machine.mjs`
- Modify: `src/main.mjs`

Visual spec: Draw the five-state graph (C0, C1, C2, Accepted, Rejected) once as nodes + edges. Particles = ternary complexes. Visual traversal between nodes = fixed ~200 ms × slowdown (per spec §4.4); Gillespie τ governs dwell time, not traversal duration.

- [ ] **Step 1: Implement `src/state-machine.mjs`**

```js
// state-machine.mjs — Canvas renderer for the proofreading state graph.

const NODES = {
  C0:       { x: 0.10, y: 0.50, label: 'C0\nempty' },
  C1:       { x: 0.35, y: 0.50, label: 'C1\ninit. binding' },
  C2:       { x: 0.60, y: 0.50, label: 'C2\npost-GTP' },
  Accepted: { x: 0.85, y: 0.30, label: 'Accepted' },
  Rejected: { x: 0.85, y: 0.70, label: 'Rejected' },
};
const CLASS_COLORS = { cognate: '#4ade80', near: '#f59e0b', non: '#f87171' };
const EDGES = [
  ['C0','C1'], ['C1','C2'], ['C1','Rejected'],
  ['C2','Accepted'], ['C2','Rejected'],
];

export function wireStateMachine(sim) {
  const canvas = document.getElementById('state-canvas');
  const ctx = canvas.getContext('2d');
  const particles = [];
  let speedFactor = sim.speedFactor;

  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    canvas.width = r.width * dpr;
    canvas.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function nodePos(name) {
    const n = NODES[name];
    const r = canvas.getBoundingClientRect();
    return { x: n.x * r.width, y: n.y * r.height };
  }

  function drawFrame() {
    const r = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, r.width, r.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    for (const [a,b] of EDGES) {
      const pa = nodePos(a), pb = nodePos(b);
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    }
    for (const [name, n] of Object.entries(NODES)) {
      const p = nodePos(name);
      ctx.beginPath(); ctx.arc(p.x, p.y, 28, 0, Math.PI*2);
      ctx.fillStyle = '#15151d'; ctx.fill();
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#e8e8ec';
      ctx.font = '11px ui-sans-serif';
      ctx.textAlign = 'center';
      const lines = n.label.split('\n');
      lines.forEach((line, i) => ctx.fillText(line, p.x, p.y + 4 + i*12));
    }
    const now = performance.now();
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      const t = Math.min(1, (now - p.startAt) / p.durationMs);
      const from = nodePos(p.from), to = nodePos(p.to);
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI*2);
      ctx.fillStyle = CLASS_COLORS[p.klass] || '#fff';
      ctx.fill();
      if (t >= 1) particles.splice(i, 1);
    }
    requestAnimationFrame(drawFrame);
  }
  requestAnimationFrame(drawFrame);

  sim.on('decodingEvent', ({ result }) => {
    const klass = result.acceptedClass ??
      (result.events[0]?.startsWith('bind_') ? result.events[0].slice(5) : 'cognate');
    const hops = translateEvents(result.events);
    const travel = 200 / Math.max(speedFactor * 40, 0.05); // ms per hop
    let delay = 0;
    for (const hop of hops) {
      setTimeout(() => {
        particles.push({
          from: hop.from, to: hop.to, klass,
          startAt: performance.now(), durationMs: travel,
        });
      }, delay);
      delay += travel;
    }
  });

  sim.on('speedChanged', (v) => { speedFactor = v; });
}

function translateEvents(events) {
  const hops = [];
  for (const ev of events) {
    if (ev.startsWith('bind_')) hops.push({ from: 'C0', to: 'C1' });
    else if (ev === 'forward_1') hops.push({ from: 'C1', to: 'C2' });
    else if (ev === 'reject_1')  hops.push({ from: 'C1', to: 'Rejected' }, { from: 'Rejected', to: 'C0' });
    else if (ev === 'accept')    hops.push({ from: 'C2', to: 'Accepted' });
    else if (ev === 'reject_2')  hops.push({ from: 'C2', to: 'Rejected' }, { from: 'Rejected', to: 'C0' });
  }
  return hops;
}
```

- [ ] **Step 2: Wire in `main.mjs`**

Add:

```js
import { wireStateMachine } from './state-machine.mjs';
// after wireAssemblyLine:
wireStateMachine(sim);
```

- [ ] **Step 3: Serve and verify**

Run: `npm run serve`. In console: `__sim.startStream()`. Particles appear at C0, hop to C1, then to C2 or Rejected, then to Accepted or Rejected. Color matches class (green/amber/red).

- [ ] **Step 4: Commit**

```bash
git add src/state-machine.mjs src/main.mjs
git commit -m "feat: state-machine Canvas renderer with per-event particle hops"
```

---

## Task 14: End-to-end integration — start in stream mode on load

**Files:**
- Modify: `src/main.mjs`

- [ ] **Step 1: Update `src/main.mjs`**

```js
import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';
import { wireObservables } from './observables.mjs';
import { wireAssemblyLine } from './assembly-line.mjs';
import { wireStateMachine } from './state-machine.mjs';

const sim = new Sim();
const observables = wireObservables(sim);
wireAssemblyLine(sim);
wireStateMachine(sim);

wireControls(sim, {
  onRunBatch:    () => sim.runBatch({ n: 10000, seed: Date.now() }),
  onRunSanity:   () => {}, // Task 16
  onClearPareto: () => observables.clearPareto(),
});

sim.startStream({});
window.__sim = sim;
```

- [ ] **Step 2: End-to-end smoke**

Run: `npm run serve`. Expect on page load:

1. Three regions visible (ribbon top, canvas middle, controls+observables bottom).
2. State-machine particles flow immediately.
3. Assembly-line ribbon scrolling; polypeptide chain growing.
4. Live error-rate readout updates every 10 codons.
5. "Run batch (10,000)" dispatches a batch run; Pareto scatter accumulates a dot; pie + histogram populate.
6. Move f₁ slider to max (4 → 10⁴×); re-run batch; dot lands lower-left of the Pareto.

If any step fails, debug before continuing.

- [ ] **Step 3: Commit**

```bash
git add src/main.mjs
git commit -m "feat: default to stream mode on app load; integration wiring complete"
```

---

## Task 15: Verify Pareto persistence + clear behavior

No implementation change — verify only.

- [ ] **Step 1: Manual verification**

Run: `npm run serve`. Click "Run batch" three times; expect three dots in Pareto. Refresh page; dots persist. Click "Clear Pareto"; expect dots to clear. In console: `localStorage.getItem('ribosome-proofreading.pareto.v1')` should return `"[]"`.

- [ ] **Step 2: No commit** — nothing changed.

---

## Task 16: UI sanity-check button

**Files:**
- Modify: `src/main.mjs`

`renderSanity` was added to observables in Task 11. Only wiring remains.

- [ ] **Step 1: Wire the button**

Update `src/main.mjs`:

```js
import { runAllSanityChecks } from './sanity-checks.mjs';

// Replace the wireControls call with:
wireControls(sim, {
  onRunBatch: () => sim.runBatch({ n: 10000, seed: Date.now() }),
  onRunSanity: () => {
    const report = runAllSanityChecks();
    observables.renderSanity(report);
  },
  onClearPareto: () => observables.clearPareto(),
});
```

- [ ] **Step 2: Verify**

Run: `npm run serve`. Click "Run sanity checks". Expect four ✅/❌ lines in the observables column with messages. All four should ✅ under default config.

- [ ] **Step 3: Commit**

```bash
git add src/main.mjs
git commit -m "feat: in-UI sanity-check button surfaces assertion results"
```

---

## Task 17: Run sanity checks automatically on page load

**Files:**
- Modify: `src/main.mjs`

- [ ] **Step 1: Invoke on load**

Append to `src/main.mjs`:

```js
const loadReport = runAllSanityChecks();
observables.renderSanity(loadReport);
console.log('Sanity on load:', loadReport);
if (!Object.values(loadReport).every(r => r.passed)) {
  console.warn('⚠️ Some sanity checks failed on load — see UI panel.');
}
```

- [ ] **Step 2: Verify**

Reload the page. Sanity report populates without any button click. Console shows the full report object.

- [ ] **Step 3: Commit**

```bash
git add src/main.mjs
git commit -m "feat: run sanity checks on page load; surface results immediately"
```

---

## Task 18: Final polish — header copy, README update

**Files:**
- Modify: `index.html` (add header)
- Modify: `style.css` (header styling + grid update)
- Modify: `README.md`

- [ ] **Step 1: Add header to `index.html`**

Insert at the top of `<main id="app">` (before `<section id="assembly-line">`):

```html
<header id="page-header">
  <h1>Kinetic Proofreading at the Bacterial Ribosome</h1>
  <p>Single decoding event = particle hop through a 5-state graph.
     Tune f<sub>1</sub>, f<sub>2</sub>, antibiotics, or ablate checkpoint 2
     to see the speed-vs-fidelity Pareto frontier emerge.</p>
</header>
```

- [ ] **Step 2: Update `style.css`**

Append:

```css
#page-header { padding: 10px 16px; border-bottom: 1px solid var(--muted); }
#page-header h1 { margin: 0; font-size: 18px; }
#page-header p  { margin: 4px 0 0; font-size: 12px; color: #aaa; }
```

Change `#app` grid to allow header row:

```css
#app {
  display: grid;
  grid-template-rows: auto 12vh 55vh 1fr;
  height: 100vh;
}
```

- [ ] **Step 3: Expand `README.md`**

Replace `README.md`:

```markdown
# ribosome-proofreading

Interactive explorer of kinetic proofreading at the bacterial ribosome. A
Gillespie simulator runs a 5-state decoding scheme in real time; the UI
visualizes the resulting particle flow through the state machine (primary)
plus a ribbon showing the ribosome translating along a real E. coli mRNA.

## Run

```
npm run serve
# open http://localhost:8000
```

## Test (pure-logic core)

```
npm test
```

## What to do

1. Let the stream run. Watch particles enter C0 (colored by cognate / near /
   non-cognate class), hop to C1, then either to C2 (GTP hydrolyzed) or
   Rejected, then to Accepted or Rejected.
2. Adjust the **f₁** and **f₂** sliders. Click **Run batch (10,000)**. The
   Pareto scatter accumulates — you're tracing the speed-fidelity frontier.
3. Switch antibiotic to **streptomycin** and run a batch; error rate jumps
   because near-cognate k_reject_1 drops.
4. Toggle **Ablate checkpoint 2** and run a batch; error rate jumps again —
   the cleanest demonstration of why the second checkpoint exists.
5. Click **Run sanity checks** — the four invariants from spec §8 run live
   against the current kinetics code.

## Layout

- **Top ribbon** — ribosome translating along the mRNA, polypeptide chain
  growing to the left.
- **Middle stage** — the kinetic-proofreading state machine. Particles =
  ternary complexes. Color by tRNA class.
- **Bottom** — controls (sliders, antibiotic, presets, mode) and observables
  (error rate, GTP/aa tax, event pie, decoding-time histogram, Pareto scatter).

## Design

Full spec at `docs/superpowers/specs/2026-04-16-ribosome-proofreading-design.md`.
Implementation plan at `docs/superpowers/plans/2026-04-16-ribosome-proofreading.md`.

## References

- Gromadski & Rodnina 2004, *Mol. Cell* 13:191 — rate constants.
- Johansson, Lovmar, Ehrenberg 2008, *PNAS* 105:13159 — in vivo speed/error.
- Hopfield 1974, *PNAS* 71:4135 — kinetic proofreading foundations.
- dos Reis, Savva, Wernisch 2004, *NAR* 32:5036 — tRNA abundances.
```

- [ ] **Step 4: Commit**

```bash
git add index.html style.css README.md
git commit -m "chore: header, README expansion, final layout polish"
```

---

## Post-implementation verification checklist

Before calling V1 done, confirm all of these manually in a fresh browser session:

- [ ] Page loads with no console errors.
- [ ] Sanity report shows all ✅ on load.
- [ ] Stream mode: particles flow, ribbon scrolls, chain grows, error-rate live-updates.
- [ ] f₁ 1× → 10⁴× drops error ≥ 2 orders of magnitude in subsequent batch.
- [ ] Ablate checkpoint 2 → error rises ≥ 10×.
- [ ] Streptomycin preset → error rises ≥ 3×.
- [ ] Kirromycin preset → stream barely advances.
- [ ] Pareto scatter persists across refresh via `localStorage`.
- [ ] Clear-Pareto button empties the scatter.
- [ ] `npm test` passes with no skipped or failing tests.
- [ ] No `innerHTML` anywhere in `src/` (grep check: `grep -rn innerHTML src/` returns zero results).
