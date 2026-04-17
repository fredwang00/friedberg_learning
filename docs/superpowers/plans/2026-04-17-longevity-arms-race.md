# longevity-arms-race Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-file HTML population-level simulator showing how polygenic selection for longevity creates divergent lifespan trajectories between two populations, with tunable adoption dynamics operationalizing Williamson's "competitive-dynamics" argument.

**Architecture:** Same ES-module pattern as `ribosome-proofreading` and `embryo-picker`: pure-logic core in `src/*.mjs` unit-tested via `node --test`; `index.html` imports via `<script type="module">`; static-served locally. Wright-Fisher reproduction with within-sibship IVF selection on real longevity alleles (FOXO3, APOE ε2/ε4, klotho, CETP, TP53, IGF1R).

**Tech Stack:** Vanilla JS, SVG, Node test runner. No runtime deps.

---

## File structure

```
longevity-arms-race/
├── index.html
├── style.css
├── package.json
├── .gitignore
├── README.md
├── src/
│   ├── alleles-data.mjs        # 7-allele table (effect allele, MAF, HR, source)
│   ├── rng.mjs                 # mulberry32 PRNG
│   ├── genome.mjs              # HW individual draw, Mendelian offspring transmission
│   ├── lifespan.mjs            # hazardMultiplier(), medianLifespan() (Gompertz closed-form)
│   ├── selection.mjs           # computePgs(), pickBestEmbryo(), pickRandomEmbryo()
│   ├── population.mjs          # stepGeneration(), alleleFrequencies()
│   ├── adoption.mjs            # Defector tracking; flipNonDefectors()
│   ├── sim.mjs                 # Orchestrator; owns both populations; runs gen loop
│   ├── sanity-checks.mjs       # 5 invariants callable from tests + UI
│   ├── dom-utils.mjs           # clearNode/el/svgEl (reused pattern)
│   ├── allele-bars.mjs         # Top-band stacked-bar renderer
│   ├── lifespan-plot.mjs       # Middle-stage two-line plot
│   ├── controls.mjs            # Sliders + Run/Reset/Sanity buttons
│   ├── observables.mjs         # Gap, allele table, adoption sparkline, sanity
│   └── main.mjs                # Entry
├── tests/
│   ├── alleles-data.test.mjs
│   ├── genome.test.mjs
│   ├── lifespan.test.mjs
│   ├── selection.test.mjs
│   ├── population.test.mjs
│   ├── adoption.test.mjs
│   ├── sim.test.mjs
│   └── sanity-checks.test.mjs
└── docs/superpowers/{specs,plans}/
```

**DOM safety rule:** No `innerHTML` anywhere in `src/`. `dom-utils.mjs` is the only DOM builder (helper functions `clearNode`, `el`, `svgEl`).

---

## Task 1: Scaffolding

**Files:** `package.json`, `.gitignore`, `README.md`, `index.html` stub, `style.css` stub.

- [ ] **Step 1: `package.json`**

```json
{
  "name": "longevity-arms-race",
  "version": "0.1.0",
  "description": "Population-level simulator of polygenic longevity selection and adoption dynamics",
  "type": "module",
  "scripts": {
    "test": "node --test 'tests/**/*.test.mjs'",
    "serve": "python3 -m http.server 8000"
  }
}
```

- [ ] **Step 2: `.gitignore`**

```
node_modules/
.DS_Store
```

- [ ] **Step 3: `README.md` stub**

```markdown
# longevity-arms-race

Two-population simulator of polygenic longevity selection. See
`docs/superpowers/specs/2026-04-17-longevity-arms-race-design.md`.

## Run

```
npm run serve
# open http://localhost:8000
```

## Test

```
npm test
```
```

- [ ] **Step 4: `index.html` stub**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>longevity-arms-race</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main id="app">
    <header id="page-header">
      <h1>Longevity-Allele Arms Race</h1>
      <p>Williamson's argument made mechanical: once one population selects on longevity, how fast does the gap open — and how long until the other side defects?</p>
    </header>
    <section id="allele-bars"></section>
    <section id="lifespan-plot"></section>
    <section id="bottom">
      <div id="controls"></div>
      <div id="observables"></div>
    </section>
  </main>
  <script type="module" src="./src/main.mjs"></script>
</body>
</html>
```

- [ ] **Step 5: `style.css` stub**

```css
:root {
  --bg: #0a0a0f;
  --fg: #e8e8ec;
  --accent: #4ade80;
  --accent-pop-a: #4ade80;
  --accent-pop-b: #94a3b8;
  --accent-warn: #f59e0b;
  --accent-bad:  #f87171;
  --muted: #444;
  --panel: #15151d;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--fg); font-family: ui-sans-serif, system-ui, sans-serif; }
h1, h2, h3 { font-family: ui-serif, Georgia, serif; font-weight: 500; }
#app {
  display: grid;
  grid-template-rows: auto 20vh 42vh 1fr;
  min-height: 100vh;
}
#page-header { padding: 10px 16px; border-bottom: 1px solid var(--muted); }
#page-header h1 { margin: 0; font-size: 18px; }
#page-header p  { margin: 4px 0 0; font-size: 12px; color: #aaa; }
#allele-bars, #lifespan-plot, #bottom { border-bottom: 1px solid var(--muted); padding: 12px 16px; overflow: auto; }
#bottom { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
#controls, #observables {
  background: var(--panel); border-radius: 8px; padding: 12px;
  display: grid; gap: 8px; align-content: start;
}
#controls label { display: grid; grid-template-columns: 180px 1fr 70px; gap: 8px; align-items: center; font-size: 13px; }
button {
  background: var(--accent); color: var(--bg); border: 0; padding: 6px 12px;
  border-radius: 4px; font-family: inherit; cursor: pointer;
}
button:hover { filter: brightness(0.9); }
```

- [ ] **Step 6: Verify + commit**

```bash
mkdir -p tests && printf 'import { test } from "node:test";\nimport assert from "node:assert";\ntest("sanity", () => assert.equal(1+1, 2));\n' > tests/probe.test.mjs && npm test 2>&1 | tail -5
```

Expected: `pass 1`. Then:

```bash
rm tests/probe.test.mjs
git add .
git commit -m "chore: scaffold longevity-arms-race project"
```

---

## Task 2: Static allele data

**Files:** `src/alleles-data.mjs` + `tests/alleles-data.test.mjs`.

- [ ] **Step 1: Failing test**

`tests/alleles-data.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALLELES } from '../src/alleles-data.mjs';

test('ALLELES has 7 entries with required fields', () => {
  assert.equal(ALLELES.length, 7);
  for (const a of ALLELES) {
    assert.ok(typeof a.locus === 'string');
    assert.ok(typeof a.variant === 'string');
    assert.ok(a.freq > 0 && a.freq < 1);
    assert.ok(a.hr > 0);
    assert.ok(typeof a.protective === 'boolean');
  }
});

test('protective flag matches hr direction', () => {
  for (const a of ALLELES) {
    if (a.protective) assert.ok(a.hr <= 1.0, `${a.locus} marked protective but hr=${a.hr}`);
    else                assert.ok(a.hr >= 1.0, `${a.locus} non-protective but hr=${a.hr}`);
  }
});
```

- [ ] **Step 2: Run; FAIL** → `npm test`

- [ ] **Step 3: Implement `src/alleles-data.mjs`**

```js
// alleles-data.mjs — 7 real human longevity-associated variants with published HRs.
// HRs are per-copy (additive model). Sources cited inline.

export const ALLELES = [
  {
    locus: 'FOXO3',  variant: 'rs2802292 G',  freq: 0.30, hr: 0.85, protective: true,
    source: 'Willcox et al. 2008, PNAS 105:13987',
  },
  {
    locus: 'APOE',   variant: 'ε2 (vs ε3)',   freq: 0.08, hr: 0.85, protective: true,
    source: 'Deelen et al. 2014, Hum Mol Genet 23:4420',
  },
  {
    locus: 'APOE',   variant: 'ε4 (vs ε3)',   freq: 0.14, hr: 1.40, protective: false,
    source: 'Deelen et al. 2014, Hum Mol Genet 23:4420',
  },
  {
    locus: 'KL',     variant: 'KL-VS (F352V)', freq: 0.20, hr: 0.90, protective: true,
    source: 'Arking et al. 2002, PNAS 99:856; Dubal et al. 2014, Cell Rep 7:1065',
  },
  {
    locus: 'CETP',   variant: 'I405V rs5882', freq: 0.35, hr: 0.92, protective: true,
    source: 'Barzilai et al. 2003, JAMA 290:2030',
  },
  {
    locus: 'TP53',   variant: 'P72R rs1042522', freq: 0.50, hr: 1.00, protective: false,
    source: 'Van Heemst et al. 2005 — context-dependent; kept as null-effect anchor',
  },
  {
    locus: 'IGF1R',  variant: 'rs2229765 A',  freq: 0.45, hr: 0.95, protective: true,
    source: 'Suh et al. 2008, PNAS 105:3438',
  },
];
```

- [ ] **Step 4: Run; PASS**

- [ ] **Step 5: Commit**

```bash
mkdir -p src
git add src/alleles-data.mjs tests/alleles-data.test.mjs
git commit -m "feat: static allele table — 7 longevity variants with published HRs"
```

---

## Task 3: Genome — HW draw + Mendelian transmission

**Files:** `src/rng.mjs`, `src/genome.mjs`, `tests/genome.test.mjs`.

- [ ] **Step 1: Failing test**

`tests/genome.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/rng.mjs';
import { makeIndividual, transmitOne, makeEmbryo } from '../src/genome.mjs';
import { ALLELES } from '../src/alleles-data.mjs';

test('makeIndividual returns 7-length genotype with values 0/1/2', () => {
  const rng = mulberry32(1);
  const g = makeIndividual(ALLELES, rng);
  assert.equal(g.length, 7);
  for (const v of g) assert.ok([0, 1, 2].includes(v));
});

test('transmitOne: g=0 → 0, g=2 → 1, g=1 → 0 or 1', () => {
  const rng = mulberry32(2);
  assert.equal(transmitOne(0, rng), 0);
  assert.equal(transmitOne(2, rng), 1);
  const v = transmitOne(1, rng);
  assert.ok(v === 0 || v === 1);
});

test('makeEmbryo Mendelian: every locus lies in parent genotype span', () => {
  const rng = mulberry32(3);
  const parentA = makeIndividual(ALLELES, mulberry32(4));
  const parentB = makeIndividual(ALLELES, mulberry32(5));
  for (let e = 0; e < 100; e++) {
    const embryo = makeEmbryo(parentA, parentB, rng);
    for (let i = 0; i < parentA.length; i++) {
      const aMin = Math.max(0, parentA[i] - 1), aMax = Math.min(1, parentA[i]);
      const bMin = Math.max(0, parentB[i] - 1), bMax = Math.min(1, parentB[i]);
      assert.ok(embryo[i] >= aMin + bMin && embryo[i] <= aMax + bMax,
        `locus ${i}: ${embryo[i]} outside [${aMin+bMin}, ${aMax+bMax}]`);
    }
  }
});

test('population MAF after many makeIndividual draws matches ALLELES.freq', () => {
  const rng = mulberry32(100);
  const N = 2000;
  const sums = new Array(ALLELES.length).fill(0);
  for (let i = 0; i < N; i++) {
    const g = makeIndividual(ALLELES, rng);
    for (let j = 0; j < g.length; j++) sums[j] += g[j];
  }
  for (let j = 0; j < ALLELES.length; j++) {
    const empFreq = sums[j] / (2 * N);
    assert.ok(Math.abs(empFreq - ALLELES[j].freq) < 0.03,
      `allele ${j}: emp ${empFreq} vs expected ${ALLELES[j].freq}`);
  }
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/rng.mjs`**

```js
// rng.mjs — deterministic PRNG (mulberry32).

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

- [ ] **Step 4: Implement `src/genome.mjs`**

```js
// genome.mjs — HW individual draw, Mendelian transmission for offspring.

export function makeIndividual(alleles, rng) {
  const g = new Array(alleles.length);
  for (let i = 0; i < alleles.length; i++) {
    const p = alleles[i].freq;
    const a1 = rng() < p ? 1 : 0;
    const a2 = rng() < p ? 1 : 0;
    g[i] = a1 + a2;
  }
  return g;
}

/** Transmit one of two alleles from a parent genotype g ∈ {0,1,2}.
 *  g=0 → always 0; g=2 → always 1; g=1 → 50/50. */
export function transmitOne(g, rng) {
  if (g === 0) return 0;
  if (g === 2) return 1;
  return rng() < 0.5 ? 0 : 1;
}

/** Mendelian offspring: embryo inherits one allele per parent per locus. */
export function makeEmbryo(parentA, parentB, rng) {
  const g = new Array(parentA.length);
  for (let i = 0; i < parentA.length; i++) {
    g[i] = transmitOne(parentA[i], rng) + transmitOne(parentB[i], rng);
  }
  return g;
}
```

- [ ] **Step 5: Run; PASS**

- [ ] **Step 6: Commit**

```bash
git add src/rng.mjs src/genome.mjs tests/genome.test.mjs
git commit -m "feat: PRNG + HW individual generation + Mendelian embryo transmission"
```

---

## Task 4: Lifespan — Gompertz closed-form

**Files:** `src/lifespan.mjs` + `tests/lifespan.test.mjs`.

- [ ] **Step 1: Failing test**

`tests/lifespan.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hazardMultiplier, medianLifespan, GOMPERTZ } from '../src/lifespan.mjs';
import { ALLELES } from '../src/alleles-data.mjs';

test('hazardMultiplier=1 for all-zero genotype', () => {
  const g = [0, 0, 0, 0, 0, 0, 0];
  assert.equal(hazardMultiplier(g, ALLELES), 1.0);
});

test('hazardMultiplier compounds HR^genotype across loci', () => {
  const g = [2, 1, 0, 0, 0, 0, 0]; // 2× FOXO3 + 1× APOE ε2
  const expected = Math.pow(ALLELES[0].hr, 2) * Math.pow(ALLELES[1].hr, 1);
  const actual = hazardMultiplier(g, ALLELES);
  assert.ok(Math.abs(actual - expected) < 1e-12);
});

test('medianLifespan(1.0) ≈ 79 years at default Gompertz', () => {
  const x = medianLifespan(1.0);
  assert.ok(Math.abs(x - 79) < 1.0, `baseline median ${x}`);
});

test('hazard doubling shifts median by ~ln(2)/γ years', () => {
  const baseline = medianLifespan(1.0);
  const doubled  = medianLifespan(2.0);
  const expectedShift = Math.log(2) / GOMPERTZ.gamma;
  const actualShift = baseline - doubled;
  assert.ok(Math.abs(actualShift - expectedShift) < 0.5,
    `Gompertz shift: expected ${expectedShift}, got ${actualShift}`);
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/lifespan.mjs`**

```js
// lifespan.mjs — Gompertz mortality closed-form.
// m(x) = m0 · exp(γ · x). Per-individual HR multiplier from genotype.

export const GOMPERTZ = {
  m0: 1e-4,      // baseline hazard at x=0
  gamma: 0.08,   // slope; calibrated so median lifespan at HR=1 ≈ 79 years
};

/** Product of HR^genotype across loci. */
export function hazardMultiplier(genotype, alleles) {
  let lambda = 1;
  for (let i = 0; i < alleles.length; i++) {
    const g = genotype[i];
    if (g === 0) continue;
    lambda *= Math.pow(alleles[i].hr, g);
  }
  return lambda;
}

/** Median lifespan under proportional-hazards Gompertz with multiplier λ.
 *  Derived from S(x) = 0.5 ⇒ x = (1/γ)·ln(1 + γ·ln(2)/(λ·m0)). */
export function medianLifespan(lambda) {
  const { m0, gamma } = GOMPERTZ;
  return (1 / gamma) * Math.log(1 + (gamma * Math.log(2)) / (lambda * m0));
}
```

- [ ] **Step 4: Run; PASS**

- [ ] **Step 5: Commit**

```bash
git add src/lifespan.mjs tests/lifespan.test.mjs
git commit -m "feat: Gompertz lifespan closed-form + genotype hazard multiplier"
```

---

## Task 5: Selection — PGS + embryo picker

**Files:** `src/selection.mjs` + `tests/selection.test.mjs`.

- [ ] **Step 1: Failing test**

`tests/selection.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePgs, pickBestEmbryo, pickRandomEmbryo } from '../src/selection.mjs';
import { ALLELES } from '../src/alleles-data.mjs';
import { mulberry32 } from '../src/rng.mjs';

test('computePgs: all-zero genotype → 0', () => {
  assert.equal(computePgs([0,0,0,0,0,0,0], ALLELES), 0);
});

test('computePgs: genotype with protective alleles → negative PGS', () => {
  const g = [2, 0, 0, 0, 0, 0, 0]; // 2× FOXO3 protective
  const pgs = computePgs(g, ALLELES);
  assert.ok(pgs < 0, `expected negative PGS, got ${pgs}`);
});

test('pickBestEmbryo picks lowest PGS (longest-lived)', () => {
  const embryos = [
    [0, 0, 2, 0, 0, 0, 0], // 2× ε4 (deleterious) → high PGS
    [2, 0, 0, 0, 0, 0, 0], // 2× FOXO3 protective → low PGS
    [1, 0, 0, 0, 0, 0, 0], // 1× FOXO3
  ];
  const idx = pickBestEmbryo(embryos, ALLELES, 1.0);
  assert.equal(idx, 1);
});

test('pickBestEmbryo with selectionStrength=0 picks embryo 0 (tie-broken by order)', () => {
  const embryos = [[0,0,2,0,0,0,0], [2,0,0,0,0,0,0]];
  // All scores are 0 under strength=0, so pickBestEmbryo returns first.
  assert.equal(pickBestEmbryo(embryos, ALLELES, 0), 0);
});

test('pickRandomEmbryo returns valid index', () => {
  const rng = mulberry32(7);
  const embryos = [[],[],[],[]];
  const idx = pickRandomEmbryo(embryos, rng);
  assert.ok(idx >= 0 && idx < 4);
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/selection.mjs`**

```js
// selection.mjs — PGS and embryo picker.

/** Longevity PGS = Σ_loci log(HR_locus) · genotype_locus.
 *  Lower PGS = lower expected log-hazard = longer expected life. */
export function computePgs(genotype, alleles) {
  let s = 0;
  for (let i = 0; i < alleles.length; i++) {
    const g = genotype[i];
    if (g === 0) continue;
    s += Math.log(alleles[i].hr) * g;
  }
  return s;
}

/** Pick the embryo (by index) with minimum PGS (best expected longevity).
 *  selectionStrength ∈ [0,1] scales log-HRs; at 0, all embryos score equally
 *  so we return index 0 (deterministic tie-breaker). */
export function pickBestEmbryo(embryos, alleles, selectionStrength = 1.0) {
  if (selectionStrength <= 0) return 0;
  let bestIdx = 0, bestPgs = Infinity;
  for (let i = 0; i < embryos.length; i++) {
    const pgs = computePgs(embryos[i], alleles) * selectionStrength;
    if (pgs < bestPgs) { bestPgs = pgs; bestIdx = i; }
  }
  return bestIdx;
}

export function pickRandomEmbryo(embryos, rng) {
  return Math.floor(rng() * embryos.length);
}
```

- [ ] **Step 4: Run; PASS**

- [ ] **Step 5: Commit**

```bash
git add src/selection.mjs tests/selection.test.mjs
git commit -m "feat: longevity PGS + best/random embryo pickers"
```

---

## Task 6: Population — generation step (Wright-Fisher)

**Files:** `src/population.mjs` + `tests/population.test.mjs`.

- [ ] **Step 1: Failing test**

`tests/population.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makePopulation, alleleFrequencies, stepGeneration } from '../src/population.mjs';
import { ALLELES } from '../src/alleles-data.mjs';
import { mulberry32 } from '../src/rng.mjs';

test('makePopulation returns array of N genotypes', () => {
  const pop = makePopulation(100, ALLELES, mulberry32(1));
  assert.equal(pop.length, 100);
  for (const g of pop) assert.equal(g.length, ALLELES.length);
});

test('alleleFrequencies returns per-locus allele freq', () => {
  const pop = makePopulation(1000, ALLELES, mulberry32(2));
  const fs = alleleFrequencies(pop, ALLELES);
  assert.equal(fs.length, ALLELES.length);
  for (let i = 0; i < ALLELES.length; i++) {
    assert.ok(Math.abs(fs[i] - ALLELES[i].freq) < 0.05);
  }
});

test('stepGeneration preserves population size', () => {
  const pop = makePopulation(500, ALLELES, mulberry32(3));
  const next = stepGeneration(pop, ALLELES, {
    strategy: () => 'select', // all pop-A
    numEmbryos: 15,
    selectionStrength: 1.0,
    rng: mulberry32(4),
  });
  assert.equal(next.length, 500);
});

test('stepGeneration under full selection shifts FOXO3 freq upward', () => {
  let pop = makePopulation(2000, ALLELES, mulberry32(10));
  const fBefore = alleleFrequencies(pop, ALLELES);
  for (let gen = 0; gen < 5; gen++) {
    pop = stepGeneration(pop, ALLELES, {
      strategy: () => 'select',
      numEmbryos: 15,
      selectionStrength: 1.0,
      rng: mulberry32(100 + gen),
    });
  }
  const fAfter = alleleFrequencies(pop, ALLELES);
  // FOXO3 is index 0 (protective, HR=0.85). Freq should rise.
  assert.ok(fAfter[0] > fBefore[0],
    `FOXO3 freq: before ${fBefore[0]}, after ${fAfter[0]}`);
  // APOE ε4 is index 2 (deleterious, HR=1.40). Freq should fall.
  assert.ok(fAfter[2] < fBefore[2],
    `APOE ε4 freq: before ${fBefore[2]}, after ${fAfter[2]}`);
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/population.mjs`**

```js
// population.mjs — Wright-Fisher generation step with within-sibship selection.

import { makeIndividual, makeEmbryo } from './genome.mjs';
import { pickBestEmbryo, pickRandomEmbryo } from './selection.mjs';

export function makePopulation(n, alleles, rng) {
  const pop = new Array(n);
  for (let i = 0; i < n; i++) pop[i] = makeIndividual(alleles, rng);
  return pop;
}

/** Per-locus allele frequency across the population. */
export function alleleFrequencies(pop, alleles) {
  const out = new Array(alleles.length).fill(0);
  for (const g of pop) for (let i = 0; i < g.length; i++) out[i] += g[i];
  const denom = 2 * pop.length;
  return out.map(v => v / denom);
}

/** Advance one generation via Wright-Fisher with embryo-level selection.
 *  strategy: function (individualIdx) → 'select' | 'random' — lets caller
 *            decide per parent pair whether to use Pop A vs Pop B strategy.
 *  numEmbryos: 15 by default.
 *  selectionStrength: scales selection score (0 = random). */
export function stepGeneration(pop, alleles, { strategy, numEmbryos = 15, selectionStrength = 1.0, rng }) {
  const N = pop.length;
  const next = new Array(N);
  for (let i = 0; i < N; i++) {
    const parentAIdx = Math.floor(rng() * N);
    const parentBIdx = Math.floor(rng() * N);
    const parentA = pop[parentAIdx];
    const parentB = pop[parentBIdx];
    const embryos = new Array(numEmbryos);
    for (let e = 0; e < numEmbryos; e++) {
      embryos[e] = makeEmbryo(parentA, parentB, rng);
    }
    const mode = strategy(parentAIdx, parentBIdx);
    const pick = mode === 'select'
      ? pickBestEmbryo(embryos, alleles, selectionStrength)
      : pickRandomEmbryo(embryos, rng);
    next[i] = embryos[pick];
  }
  return next;
}
```

- [ ] **Step 4: Run; PASS**

- [ ] **Step 5: Commit**

```bash
git add src/population.mjs tests/population.test.mjs
git commit -m "feat: Wright-Fisher generation step with within-sibship selection"
```

---

## Task 7: Adoption — defector tracking

**Files:** `src/adoption.mjs` + `tests/adoption.test.mjs`.

- [ ] **Step 1: Failing test**

`tests/adoption.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeDefectors, flipNonDefectors, defectorFraction } from '../src/adoption.mjs';
import { mulberry32 } from '../src/rng.mjs';

test('makeDefectors returns N-long array of false values', () => {
  const d = makeDefectors(100);
  assert.equal(d.length, 100);
  for (const v of d) assert.equal(v, false);
});

test('flipNonDefectors flips each non-defector with probability α', () => {
  const N = 10000;
  const d = makeDefectors(N);
  const alpha = 0.1;
  flipNonDefectors(d, alpha, mulberry32(1));
  const frac = defectorFraction(d);
  assert.ok(Math.abs(frac - alpha) < 0.02, `frac ${frac}, alpha ${alpha}`);
});

test('already-defected individuals stay defected', () => {
  const d = [true, false, true, false];
  flipNonDefectors(d, 1.0, mulberry32(2)); // flip ALL non-defectors
  assert.deepEqual(d, [true, true, true, true]);
});

test('defector share grows as 1 − (1−α)^t over repeated flips', () => {
  const N = 10000, alpha = 0.05, T = 10;
  const d = makeDefectors(N);
  for (let t = 0; t < T; t++) flipNonDefectors(d, alpha, mulberry32(100 + t));
  const expected = 1 - Math.pow(1 - alpha, T);
  const actual = defectorFraction(d);
  assert.ok(Math.abs(actual - expected) < 0.02, `actual ${actual} vs expected ${expected}`);
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/adoption.mjs`**

```js
// adoption.mjs — per-individual defector flags for Pop B switching dynamics.

export function makeDefectors(n) {
  return new Array(n).fill(false);
}

/** Each non-defector flips to true with probability α (independent Bernoulli). */
export function flipNonDefectors(defectors, alpha, rng) {
  for (let i = 0; i < defectors.length; i++) {
    if (!defectors[i] && rng() < alpha) defectors[i] = true;
  }
}

export function defectorFraction(defectors) {
  let n = 0;
  for (const v of defectors) if (v) n++;
  return n / defectors.length;
}
```

- [ ] **Step 4: Run; PASS**

- [ ] **Step 5: Commit**

```bash
git add src/adoption.mjs tests/adoption.test.mjs
git commit -m "feat: adoption dynamics — per-individual defector flags with per-generation flip"
```

---

## Task 8: Sim orchestrator

**Files:** `src/sim.mjs` + `tests/sim.test.mjs`.

- [ ] **Step 1: Failing test**

`tests/sim.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.mjs';

test('Sim runs 10 generations and records history per population', async () => {
  const sim = new Sim({ seed: 42, N: 500, generations: 10, selectionStrength: 1, alpha: 0 });
  await sim.run();
  assert.equal(sim.history.length, 11); // gen 0 through 10
  for (const h of sim.history) {
    assert.ok(h.freqA.length === 7 && h.freqB.length === 7);
    assert.ok(Number.isFinite(h.meanLifespanA) && Number.isFinite(h.meanLifespanB));
    assert.ok(Number.isFinite(h.defectorFrac));
  }
});

test('Sim.run emits generationAdvanced and simComplete', async () => {
  const sim = new Sim({ seed: 42, N: 300, generations: 5, selectionStrength: 1, alpha: 0 });
  let advances = 0, completes = 0;
  sim.on('generationAdvanced', () => advances++);
  sim.on('simComplete', () => completes++);
  await sim.run();
  assert.equal(advances, 5);
  assert.equal(completes, 1);
});

test('Pop A lifespan exceeds Pop B lifespan after 20 generations with full selection', async () => {
  const sim = new Sim({ seed: 42, N: 2000, generations: 20, selectionStrength: 1, alpha: 0 });
  await sim.run();
  const last = sim.history[sim.history.length - 1];
  assert.ok(last.meanLifespanA > last.meanLifespanB + 1,
    `lifespan A ${last.meanLifespanA} vs B ${last.meanLifespanB}`);
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/sim.mjs`**

```js
// sim.mjs — orchestrator. Owns both populations + defector tracking + history.

import { mulberry32 } from './rng.mjs';
import { ALLELES } from './alleles-data.mjs';
import { makePopulation, alleleFrequencies, stepGeneration } from './population.mjs';
import { makeDefectors, flipNonDefectors, defectorFraction } from './adoption.mjs';
import { hazardMultiplier, medianLifespan } from './lifespan.mjs';

export class Sim {
  constructor({ seed = Date.now(), N = 10000, generations = 50, selectionStrength = 1, alpha = 0 } = {}) {
    this.seed = seed;
    this.N = N;
    this.generations = generations;
    this.selectionStrength = selectionStrength;
    this.alpha = alpha;
    this.listeners = {};
    this.history = [];
  }

  on(event, fn) {
    (this.listeners[event] ??= new Set()).add(fn);
    return () => this.listeners[event].delete(fn);
  }

  emit(event, payload) {
    this.listeners[event]?.forEach(fn => fn(payload));
  }

  _meanLifespan(pop) {
    let total = 0;
    for (const g of pop) total += medianLifespan(hazardMultiplier(g, ALLELES));
    return total / pop.length;
  }

  _snapshot(popA, popB, defectors) {
    return {
      freqA: alleleFrequencies(popA, ALLELES),
      freqB: alleleFrequencies(popB, ALLELES),
      meanLifespanA: this._meanLifespan(popA),
      meanLifespanB: this._meanLifespan(popB),
      defectorFrac: defectorFraction(defectors),
    };
  }

  async run() {
    const initRng = mulberry32(this.seed);
    let popA = makePopulation(this.N, ALLELES, initRng);
    let popB = makePopulation(this.N, ALLELES, initRng);
    const defectors = makeDefectors(this.N);
    this.history = [this._snapshot(popA, popB, defectors)];

    for (let gen = 0; gen < this.generations; gen++) {
      // Advance Pop A (always select).
      popA = stepGeneration(popA, ALLELES, {
        strategy: () => 'select',
        selectionStrength: this.selectionStrength,
        rng: mulberry32(this.seed + 1000 + gen * 3),
      });
      // Advance Pop B (per-parent strategy depends on defector flags).
      popB = stepGeneration(popB, ALLELES, {
        strategy: (aIdx, bIdx) =>
          (defectors[aIdx] || defectors[bIdx]) ? 'select' : 'random',
        selectionStrength: this.selectionStrength,
        rng: mulberry32(this.seed + 1000 + gen * 3 + 1),
      });
      // Flip some non-defectors.
      flipNonDefectors(defectors, this.alpha, mulberry32(this.seed + 1000 + gen * 3 + 2));
      const snap = this._snapshot(popA, popB, defectors);
      this.history.push(snap);
      this.emit('generationAdvanced', { gen: gen + 1, snapshot: snap });
      // Yield so browser can breathe.
      if (gen % 5 === 4) await new Promise(r => setTimeout(r, 0));
    }
    this.emit('simComplete', this.history);
  }
}

export { ALLELES };
```

- [ ] **Step 4: Run; PASS**

- [ ] **Step 5: Commit**

```bash
git add src/sim.mjs tests/sim.test.mjs
git commit -m "feat: Sim orchestrator — two populations, adoption dynamics, history tracking"
```

---

## Task 9: Sanity checks

**Files:** `src/sanity-checks.mjs` + `tests/sanity-checks.test.mjs`.

- [ ] **Step 1: Failing test**

`tests/sanity-checks.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkNullSelection, checkRatchet, checkMortalityMath,
  checkFullAdoption, runAllSanityChecks,
} from '../src/sanity-checks.mjs';

test('null selection ⇒ Pop A ≈ Pop B', async () => {
  const r = await checkNullSelection({ seed: 1 });
  assert.ok(r.passed, r.message);
});

test('favorable alleles ratchet up in Pop A', async () => {
  const r = await checkRatchet({ seed: 2 });
  assert.ok(r.passed, r.message);
});

test('Gompertz mortality math is correct', () => {
  const r = checkMortalityMath();
  assert.ok(r.passed, r.message);
});

test('full adoption → Pop B catches up', async () => {
  const r = await checkFullAdoption({ seed: 3 });
  assert.ok(r.passed, r.message);
});

test('runAllSanityChecks all pass', async () => {
  const r = await runAllSanityChecks();
  for (const [name, v] of Object.entries(r)) assert.ok(v.passed, `${name}: ${v.message}`);
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/sanity-checks.mjs`**

```js
// sanity-checks.mjs — invariants from spec §9.

import { Sim, ALLELES } from './sim.mjs';
import { medianLifespan, GOMPERTZ } from './lifespan.mjs';

export async function checkNullSelection({ seed }) {
  const sim = new Sim({ seed, N: 2000, generations: 30, selectionStrength: 0, alpha: 0 });
  await sim.run();
  const last = sim.history[sim.history.length - 1];
  const gap = Math.abs(last.meanLifespanA - last.meanLifespanB);
  return {
    passed: gap < 0.3,
    message: `|A − B| lifespan gap under null selection = ${gap.toFixed(3)} (tol 0.3 yr)`,
  };
}

export async function checkRatchet({ seed }) {
  const sim = new Sim({ seed, N: 2000, generations: 15, selectionStrength: 1, alpha: 0 });
  await sim.run();
  // FOXO3 (idx 0, protective) should be higher at end than start.
  // APOE ε4 (idx 2, deleterious) should be lower.
  const foxoStart = sim.history[0].freqA[0];
  const foxoEnd   = sim.history[sim.history.length - 1].freqA[0];
  const apoeStart = sim.history[0].freqA[2];
  const apoeEnd   = sim.history[sim.history.length - 1].freqA[2];
  const passed = foxoEnd > foxoStart + 0.02 && apoeEnd < apoeStart - 0.02;
  return {
    passed,
    message: `FOXO3 ${foxoStart.toFixed(3)}→${foxoEnd.toFixed(3)}, APOE-ε4 ${apoeStart.toFixed(3)}→${apoeEnd.toFixed(3)}`,
  };
}

export function checkMortalityMath() {
  const baseline = medianLifespan(1.0);
  const doubled  = medianLifespan(2.0);
  const expectedShift = Math.log(2) / GOMPERTZ.gamma;
  const shiftErr = Math.abs((baseline - doubled) - expectedShift);
  const baselineErr = Math.abs(baseline - 79);
  const passed = shiftErr < 0.3 && baselineErr < 1.0;
  return {
    passed,
    message: `baseline ${baseline.toFixed(2)}y (exp 79), hazard×2 shift ${(baseline - doubled).toFixed(2)}y (exp ${expectedShift.toFixed(2)})`,
  };
}

export async function checkFullAdoption({ seed }) {
  const sim = new Sim({ seed, N: 1500, generations: 30, selectionStrength: 1, alpha: 1.0 });
  await sim.run();
  // With α=1 from start, everyone in Pop B defects at gen 1 and thereafter behaves like Pop A.
  const last = sim.history[sim.history.length - 1];
  const gap = Math.abs(last.meanLifespanA - last.meanLifespanB);
  return {
    passed: gap < 0.7,
    message: `α=1 adoption: final lifespan gap = ${gap.toFixed(3)} yr (tol 0.7)`,
  };
}

export async function runAllSanityChecks() {
  return {
    null_selection:   await checkNullSelection({ seed: 1 }),
    ratchet:          await checkRatchet({ seed: 2 }),
    mortality_math:   checkMortalityMath(),
    full_adoption:    await checkFullAdoption({ seed: 3 }),
  };
}
```

- [ ] **Step 4: Run; PASS**

- [ ] **Step 5: Commit**

```bash
git add src/sanity-checks.mjs tests/sanity-checks.test.mjs
git commit -m "feat: four sanity invariants (null selection, ratchet, Gompertz, full adoption)"
```

---

## Task 10: DOM utils + main skeleton

**Files:** `src/dom-utils.mjs`, `src/main.mjs`.

- [ ] **Step 1: `src/dom-utils.mjs`**

```js
// dom-utils.mjs — only DOM builder in this project. No innerHTML anywhere else.

export function clearNode(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (k === 'textContent') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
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

- [ ] **Step 2: `src/main.mjs` minimal**

```js
// main.mjs — app entry. Wires sim + renderers + controls.

import { Sim } from './sim.mjs';

const sim = new Sim({ seed: 42, N: 2000, generations: 50, selectionStrength: 1, alpha: 0.05 });

window.__sim = sim;
window.__run = () => sim.run();
```

- [ ] **Step 3: Commit**

```bash
git add src/dom-utils.mjs src/main.mjs
git commit -m "feat: DOM utils + main skeleton"
```

---

## Task 11: Controls

**Files:** `src/controls.mjs`, modify `index.html`, `src/main.mjs`.

- [ ] **Step 1: Expand `#controls` in `index.html`**

```html
<div id="controls">
  <h3>Controls</h3>
  <label>Population size N
    <input type="range" id="c-N" min="500" max="10000" step="500" value="2000">
    <output id="c-N-val">2000</output>
  </label>
  <label>Generations
    <input type="range" id="c-gens" min="10" max="100" step="5" value="50">
    <output id="c-gens-val">50</output>
  </label>
  <label>Selection strength
    <input type="range" id="c-strength" min="0" max="1" step="0.05" value="1">
    <output id="c-strength-val">1.00</output>
  </label>
  <label>Pop B switching rate α
    <input type="range" id="c-alpha" min="0" max="0.2" step="0.005" value="0">
    <output id="c-alpha-val">0.000</output>
  </label>
  <div style="display:flex; gap:8px;">
    <button id="btn-run">Run simulation</button>
    <button id="btn-sanity">Run sanity checks</button>
  </div>
</div>
```

- [ ] **Step 2: Implement `src/controls.mjs`**

```js
// controls.mjs — sliders + buttons.

export function wireControls({ onRun, onRunSanity }) {
  const byId = (id) => document.getElementById(id);
  const bind = (id, formatter) => {
    const inp = byId(id);
    const out = byId(`${id}-val`);
    const sync = () => { out.textContent = formatter(+inp.value); };
    inp.addEventListener('input', sync);
    sync();
  };
  bind('c-N',        v => `${v}`);
  bind('c-gens',     v => `${v}`);
  bind('c-strength', v => v.toFixed(2));
  bind('c-alpha',    v => v.toFixed(3));

  byId('btn-run').addEventListener('click', () => {
    onRun({
      N: +byId('c-N').value,
      generations: +byId('c-gens').value,
      selectionStrength: +byId('c-strength').value,
      alpha: +byId('c-alpha').value,
    });
  });

  byId('btn-sanity').addEventListener('click', onRunSanity);
}
```

- [ ] **Step 3: Update `src/main.mjs` to use controls**

```js
// main.mjs — app entry.

import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';

let sim = new Sim({ seed: 42, N: 2000, generations: 50, selectionStrength: 1, alpha: 0.05 });

wireControls({
  onRun: (cfg) => {
    sim = new Sim({ seed: Date.now(), ...cfg });
    window.__sim = sim;
    sim.run().then(() => console.log('sim done:', sim.history.length, 'generations'));
  },
  onRunSanity: () => {
    console.log('sanity button placeholder — real wiring arrives in Task 14');
  },
});

window.__sim = sim;
```

- [ ] **Step 4: Serve and smoke-test in browser**

Run: `npm run serve`. Click Run. Console should log "sim done: 51 generations".

- [ ] **Step 5: Commit**

```bash
git add src/controls.mjs src/main.mjs index.html
git commit -m "feat: controls with sliders + Run button wired to Sim"
```

---

## Task 12: Allele-bars renderer (top band)

**Files:** `src/allele-bars.mjs`, modify `src/main.mjs`.

Top band shows a grid: 7 loci × 2 populations. Each cell fills 0–100% with a horizontal bar showing the effect-allele frequency. Bars animate per generation during playback.

- [ ] **Step 1: Implement `src/allele-bars.mjs`**

```js
// allele-bars.mjs — top band renderer for per-locus allele frequencies.

import { clearNode, el, svgEl } from './dom-utils.mjs';
import { ALLELES } from './alleles-data.mjs';

export function wireAlleleBars(sim) {
  const host = document.getElementById('allele-bars');

  function draw(snap) {
    clearNode(host);
    const row = el('div', { className: 'allele-bars-row' });
    row.appendChild(renderPop('Pop A (selecting)', snap?.freqA, 'var(--accent-pop-a)'));
    row.appendChild(renderPop('Pop B', snap?.freqB, 'var(--accent-pop-b)'));
    host.appendChild(row);
  }

  function renderPop(title, freq, color) {
    const card = el('div', { className: 'allele-bars-card' });
    card.appendChild(el('h3', { textContent: title }));
    if (!freq) {
      card.appendChild(el('div', { textContent: '(run simulation to populate)' }));
      return card;
    }
    const svg = svgEl('svg', { width: 520, height: 140, viewBox: '0 0 520 140' });
    for (let i = 0; i < ALLELES.length; i++) {
      const y = 8 + i * 18;
      const label = svgEl('text', {
        x: 0, y: y + 12, 'font-size': '10', fill: 'var(--fg)',
      });
      label.textContent = `${ALLELES[i].locus} ${ALLELES[i].variant.slice(0, 12)}`;
      svg.appendChild(label);
      // Background bar
      svg.appendChild(svgEl('rect', {
        x: 160, y, width: 320, height: 12, fill: 'var(--muted)', opacity: '0.3', rx: 2,
      }));
      // Frequency fill
      svg.appendChild(svgEl('rect', {
        x: 160, y, width: 320 * freq[i], height: 12, fill: color, rx: 2,
      }));
      // Value
      const val = svgEl('text', {
        x: 490, y: y + 12, 'font-size': '10', fill: 'var(--fg)', 'text-anchor': 'end',
      });
      val.textContent = freq[i].toFixed(2);
      svg.appendChild(val);
    }
    card.appendChild(svg);
    return card;
  }

  sim.on('generationAdvanced', ({ snapshot }) => draw(snapshot));
  sim.on('simComplete', (history) => draw(history[history.length - 1]));
  draw(sim.history?.[sim.history.length - 1]);
}
```

- [ ] **Step 2: CSS**

Append to `style.css`:

```css
.allele-bars-row { display: flex; gap: 16px; flex-wrap: wrap; }
.allele-bars-card {
  background: var(--panel); border-radius: 8px; padding: 8px 12px;
  min-width: 520px;
}
.allele-bars-card h3 { margin: 0 0 4px 0; font-size: 13px; }
```

- [ ] **Step 3: Wire in `src/main.mjs`**

Add `import { wireAlleleBars } from './allele-bars.mjs';` and call `wireAlleleBars(sim);` after creating Sim.

Since Sim is rebuilt when user clicks Run, the wireAlleleBars listeners on the old Sim go stale. Simplest fix: expose a `wireAll` that takes a fresh sim and re-subscribes. For V1, recreate Sim is rare (user clicks Run), so we can just bind after each run by restructuring. Better: keep a persistent sim reference that replaces internals, or expose a reset() method.

Keep it simple: in main.mjs, keep the Sim instance; call sim.run() with new config instead of recreating.

Refactor: give Sim a `configure(cfg)` method that resets history and updates config in place.

Update `src/sim.mjs`: add

```js
  configure(cfg) {
    Object.assign(this, cfg);
    this.history = [];
  }
```

Update `src/main.mjs`:

```js
import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';
import { wireAlleleBars } from './allele-bars.mjs';

const sim = new Sim({ seed: 42, N: 2000, generations: 50, selectionStrength: 1, alpha: 0.05 });
wireAlleleBars(sim);

wireControls({
  onRun: (cfg) => {
    sim.configure({ seed: Date.now(), ...cfg });
    sim.run().then(() => console.log('sim done:', sim.history.length, 'generations'));
  },
  onRunSanity: () => console.log('sanity TBD'),
});

window.__sim = sim;
```

- [ ] **Step 4: Serve + verify** — after clicking Run, the two allele-bar cards populate and animate across 50 generations.

- [ ] **Step 5: Commit**

```bash
git add src/allele-bars.mjs src/main.mjs src/sim.mjs style.css
git commit -m "feat: allele-bars renderer (per-locus freq bars per population)"
```

---

## Task 13: Lifespan-plot renderer (middle stage)

**Files:** `src/lifespan-plot.mjs`, modify `src/main.mjs`.

- [ ] **Step 1: Implement `src/lifespan-plot.mjs`**

```js
// lifespan-plot.mjs — two-line trajectory of mean median lifespan per generation.

import { clearNode, svgEl } from './dom-utils.mjs';

export function wireLifespanPlot(sim) {
  const host = document.getElementById('lifespan-plot');

  function draw(history) {
    clearNode(host);
    if (!history || history.length < 2) return;
    const W = 880, H = 320, padL = 50, padR = 20, padT = 20, padB = 40;
    const svg = svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet' });
    const xs = history.map((_, i) => i);
    const ysA = history.map(h => h.meanLifespanA);
    const ysB = history.map(h => h.meanLifespanB);
    const yMin = Math.floor(Math.min(...ysA, ...ysB) - 1);
    const yMax = Math.ceil(Math.max(...ysA, ...ysB) + 1);
    const sx = (i) => padL + (i / (xs.length - 1)) * (W - padL - padR);
    const sy = (v) => H - padB - ((v - yMin) / (yMax - yMin)) * (H - padT - padB);

    // Axes
    svg.appendChild(svgEl('line', { x1: padL, y1: H - padB, x2: W - padR, y2: H - padB, stroke: 'var(--muted)' }));
    svg.appendChild(svgEl('line', { x1: padL, y1: padT, x2: padL, y2: H - padB, stroke: 'var(--muted)' }));
    // Y-axis ticks
    for (let v = yMin; v <= yMax; v += 2) {
      const y = sy(v);
      svg.appendChild(svgEl('line', { x1: padL - 4, y1: y, x2: padL, y2: y, stroke: 'var(--muted)' }));
      const t = svgEl('text', { x: padL - 8, y: y + 4, 'text-anchor': 'end', 'font-size': '10', fill: 'var(--fg)' });
      t.textContent = `${v}`;
      svg.appendChild(t);
    }
    // X-axis label
    const xLabel = svgEl('text', {
      x: (padL + W - padR) / 2, y: H - 8, 'text-anchor': 'middle',
      'font-size': '11', fill: 'var(--fg)',
    });
    xLabel.textContent = 'generation';
    svg.appendChild(xLabel);
    // Y-axis label
    const yLabel = svgEl('text', {
      x: -H / 2, y: 12, 'text-anchor': 'middle', transform: 'rotate(-90)',
      'font-size': '11', fill: 'var(--fg)',
    });
    yLabel.textContent = 'mean median lifespan (yr)';
    svg.appendChild(yLabel);

    // Gap shading (between A and B)
    const gapPts = xs.map(i => `${sx(i)},${sy(ysA[i])}`).join(' ') + ' ' +
                   xs.slice().reverse().map(i => `${sx(i)},${sy(ysB[i])}`).join(' ');
    svg.appendChild(svgEl('polygon', {
      points: gapPts, fill: 'var(--accent-pop-a)', opacity: '0.12',
    }));

    // Lines
    const pathA = xs.map((i, idx) => `${idx === 0 ? 'M' : 'L'}${sx(i)},${sy(ysA[i])}`).join(' ');
    svg.appendChild(svgEl('path', { d: pathA, stroke: 'var(--accent-pop-a)', fill: 'none', 'stroke-width': 2 }));
    const pathB = xs.map((i, idx) => `${idx === 0 ? 'M' : 'L'}${sx(i)},${sy(ysB[i])}`).join(' ');
    svg.appendChild(svgEl('path', { d: pathB, stroke: 'var(--accent-pop-b)', fill: 'none', 'stroke-width': 2 }));

    // Legend
    const legendA = svgEl('text', { x: W - padR - 120, y: padT + 12, 'font-size': '11', fill: 'var(--accent-pop-a)' });
    legendA.textContent = '● Pop A (selecting)';
    const legendB = svgEl('text', { x: W - padR - 120, y: padT + 28, 'font-size': '11', fill: 'var(--accent-pop-b)' });
    legendB.textContent = '● Pop B';
    svg.appendChild(legendA);
    svg.appendChild(legendB);

    host.appendChild(svg);
  }

  sim.on('simComplete', draw);
  sim.on('generationAdvanced', () => draw(sim.history));
  draw(sim.history);
}
```

- [ ] **Step 2: Wire in `src/main.mjs`**

Add `import { wireLifespanPlot } from './lifespan-plot.mjs';` and call `wireLifespanPlot(sim);`.

- [ ] **Step 3: Serve + verify** — click Run, watch the two lines grow side by side with the gap shading widening over generations.

- [ ] **Step 4: Commit**

```bash
git add src/lifespan-plot.mjs src/main.mjs
git commit -m "feat: lifespan trajectory plot with gap shading and legend"
```

---

## Task 14: Observables

**Files:** `src/observables.mjs`, modify `index.html`, `src/main.mjs`.

- [ ] **Step 1: Expand `#observables` in `index.html`**

```html
<div id="observables">
  <h3>Observables</h3>
  <div id="final-gap"></div>
  <div id="allele-table"></div>
  <div id="adoption-sparkline"></div>
  <div id="sanity-report"></div>
</div>
```

- [ ] **Step 2: Implement `src/observables.mjs`**

```js
// observables.mjs — gap, per-allele table, adoption sparkline, sanity report.

import { clearNode, el, svgEl } from './dom-utils.mjs';
import { ALLELES } from './alleles-data.mjs';

export function wireObservables(sim) {
  const gapHost     = document.getElementById('final-gap');
  const tableHost   = document.getElementById('allele-table');
  const sparkHost   = document.getElementById('adoption-sparkline');
  const sanityHost  = document.getElementById('sanity-report');

  function drawGap(history) {
    clearNode(gapHost);
    gapHost.appendChild(el('h4', { textContent: 'Final lifespan gap' }));
    if (!history || history.length < 2) {
      gapHost.appendChild(el('div', { textContent: '(run sim to populate)' }));
      return;
    }
    const last = history[history.length - 1];
    const delta = last.meanLifespanA - last.meanLifespanB;
    gapHost.appendChild(el('div', {
      textContent: `gen ${history.length - 1}: A = ${last.meanLifespanA.toFixed(2)}y, B = ${last.meanLifespanB.toFixed(2)}y, Δ = ${delta >= 0 ? '+' : ''}${delta.toFixed(2)}y`,
    }));
  }

  function drawTable(history) {
    clearNode(tableHost);
    tableHost.appendChild(el('h4', { textContent: 'Per-allele frequency' }));
    if (!history || history.length < 2) return;
    const first = history[0], last = history[history.length - 1];
    const tbl = el('table', { className: 'allele-tbl' });
    const hdr = el('tr', {}, [
      el('th', { textContent: 'locus' }),
      el('th', { textContent: 'init' }),
      el('th', { textContent: 'A end' }),
      el('th', { textContent: 'B end' }),
      el('th', { textContent: 'Δ (A)' }),
    ]);
    tbl.appendChild(hdr);
    for (let i = 0; i < ALLELES.length; i++) {
      const deltaA = last.freqA[i] - first.freqA[i];
      const row = el('tr', {}, [
        el('td', { textContent: ALLELES[i].locus }),
        el('td', { textContent: first.freqA[i].toFixed(3) }),
        el('td', { textContent: last.freqA[i].toFixed(3) }),
        el('td', { textContent: last.freqB[i].toFixed(3) }),
        el('td', { textContent: (deltaA >= 0 ? '+' : '') + deltaA.toFixed(3) }),
      ]);
      tbl.appendChild(row);
    }
    tableHost.appendChild(tbl);
  }

  function drawSparkline(history) {
    clearNode(sparkHost);
    sparkHost.appendChild(el('h4', { textContent: 'Pop B defector fraction' }));
    if (!history || history.length < 2) return;
    const W = 320, H = 40;
    const svg = svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
    const pts = history.map((h, i) => `${(i / (history.length - 1)) * W},${H - h.defectorFrac * H}`).join(' ');
    svg.appendChild(svgEl('polyline', { points: pts, fill: 'none', stroke: 'var(--accent-warn)', 'stroke-width': 2 }));
    sparkHost.appendChild(svg);
    sparkHost.appendChild(el('div', {
      textContent: `final ${(history[history.length - 1].defectorFrac * 100).toFixed(1)}% defected`,
      className: 'caption',
    }));
  }

  function renderSanity(report) {
    clearNode(sanityHost);
    sanityHost.appendChild(el('h4', { textContent: 'Sanity checks' }));
    for (const [name, r] of Object.entries(report)) {
      sanityHost.appendChild(el('div', { textContent: `${r.passed ? '✅' : '❌'} ${name}: ${r.message}` }));
    }
  }

  function drawAll(history) {
    drawGap(history);
    drawTable(history);
    drawSparkline(history);
  }

  sim.on('generationAdvanced', () => drawAll(sim.history));
  sim.on('simComplete', drawAll);
  drawAll(sim.history);

  return { renderSanity };
}
```

- [ ] **Step 3: CSS**

Append to `style.css`:

```css
.allele-tbl { font-size: 11px; border-collapse: collapse; }
.allele-tbl th, .allele-tbl td { padding: 2px 8px; text-align: left; }
.allele-tbl th { color: #aaa; font-weight: normal; border-bottom: 1px solid var(--muted); }
.caption { font-size: 11px; color: #888; margin-top: 4px; }
#observables h4 { margin: 6px 0 2px; font-size: 13px; }
```

- [ ] **Step 4: Wire in `src/main.mjs`**

```js
import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';
import { wireAlleleBars } from './allele-bars.mjs';
import { wireLifespanPlot } from './lifespan-plot.mjs';
import { wireObservables } from './observables.mjs';
import { runAllSanityChecks } from './sanity-checks.mjs';

const sim = new Sim({ seed: 42, N: 2000, generations: 50, selectionStrength: 1, alpha: 0.05 });
wireAlleleBars(sim);
wireLifespanPlot(sim);
const obs = wireObservables(sim);

wireControls({
  onRun: (cfg) => {
    sim.configure({ seed: Date.now(), ...cfg });
    sim.run();
  },
  onRunSanity: async () => {
    obs.renderSanity({ _status: { passed: true, message: 'running…' } });
    const report = await runAllSanityChecks();
    obs.renderSanity(report);
  },
});

// Auto-run sanity on load.
runAllSanityChecks().then((r) => {
  obs.renderSanity(r);
  console.log('Sanity on load:', r);
});

window.__sim = sim;
```

- [ ] **Step 5: Serve and verify**

Run: `npm run serve`. Expect on load:
1. Allele-bars card shows "(run simulation to populate)".
2. Lifespan plot empty.
3. Final-gap: "(run sim to populate)".
4. Sanity panel: 4 ✅ rows appear after the async check finishes.

Then click Run: allele-bars fill, lifespan plot draws, gap + table + sparkline populate.

- [ ] **Step 6: Commit**

```bash
git add src/observables.mjs src/main.mjs index.html style.css
git commit -m "feat: observables (final gap, allele table, adoption sparkline, sanity report)"
```

---

## Task 15: Final polish — README + auto-run on load

**Files:** `src/main.mjs`, `README.md`.

- [ ] **Step 1: Kick off an initial run on page load** — modify `src/main.mjs`:

Add after wiring:

```js
// Auto-run one sim on load so the app isn't blank.
sim.run();
```

- [ ] **Step 2: Expand `README.md`**

```markdown
# longevity-arms-race

Population-level simulator showing how polygenic selection for longevity
alleles creates divergent lifespan trajectories between two populations,
and how adoption dynamics produce the "arms race" Williamson describes in
the Friedberg × Modern Wisdom episode.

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

1. On load the app auto-runs a 50-generation simulation with N=2000,
   selection strength 1, Pop B switching rate α=0.05 per generation.
2. Watch the lifespan plot: Pop A (green) pulls ahead of Pop B (muted).
   The shaded region is the year-gap.
3. The allele-bars show which variants fix fastest. FOXO3 protective
   alleles drift up in Pop A; APOE-ε4 drifts down. Pop B stays near
   initial frequencies (until it starts defecting).
4. The adoption sparkline traces the fraction of Pop B who have defected
   (per-generation cumulative).
5. Drag **α** to 0 for a pure two-population contrast. Drag to 0.1 and
   watch Pop B catch up within ~15 generations.
6. Drag **Selection strength** to 0. Re-run. Pop A should track Pop B —
   this is the null-selection sanity check.
7. **Run sanity checks** — four invariants from spec §9 (null selection,
   ratchet, Gompertz math, full adoption convergence).

## Layout

- **Top band** — per-allele frequency bars, one card per population.
- **Middle stage** — two-line lifespan trajectory with gap shading.
- **Bottom** — controls (N, generations, selection strength, α, Run,
  sanity) and observables (final gap, per-allele table, adoption
  sparkline, sanity report).

## Design

- Spec: `docs/superpowers/specs/2026-04-17-longevity-arms-race-design.md`
- Plan: `docs/superpowers/plans/2026-04-17-longevity-arms-race.md`

## Simplifications (V1)

- **7 alleles** — real human longevity variants. Production PGS use ~100+.
- **No LD** — loci treated as independent.
- **Wright-Fisher** reproduction — random parent pairs per offspring, no
  pair-bonds, no age structure.
- **Gompertz closed-form median** — no per-individual Monte-Carlo life
  simulation; mean-of-medians across population per generation.
- **Uniform access within Pop A** — no inequality modeling within a
  selecting population. Future work.
- **No gene editing, no ancestry portability, no political feedback.**
- **Desktop-only** layout (1280px+ recommended).

## References

- Willcox et al. 2008, *PNAS* 105:13987 — FOXO3.
- Deelen et al. 2014, *Hum Mol Genet* 23:4420 — APOE longevity meta.
- Arking et al. 2002 + Dubal et al. 2014 — klotho.
- Barzilai et al. 2003, *JAMA* 290:2030 — CETP.
- Suh et al. 2008, *PNAS* 105:3438 — IGF1R.
- Gompertz 1825 — mortality law.
- Friedberg × Modern Wisdom (Apr 2026) — Williamson's competitive-dynamics thesis.
```

- [ ] **Step 3: Commit**

```bash
git add src/main.mjs README.md
git commit -m "chore: auto-run on load + README walkthrough"
```

---

## Post-implementation checklist

Before V1 done:

- [ ] Page loads; auto-run simulation completes in < 2 seconds.
- [ ] Sanity panel shows 4 ✅ rows.
- [ ] Lifespan plot shows Pop A clearly pulling ahead of Pop B (~5+ year gap) under default settings.
- [ ] Dragging α to 0.1 and re-running visibly accelerates Pop B catch-up.
- [ ] Selection strength = 0 → populations overlap.
- [ ] `npm test` all green.
- [ ] `grep -rn innerHTML src/` returns zero.
