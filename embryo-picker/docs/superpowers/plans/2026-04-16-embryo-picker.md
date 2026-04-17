# embryo-picker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-file HTML interactive simulator of polygenic embryo selection that makes pleiotropy visibly emergent from a SNP-level genotype model — not asserted from a correlation matrix.

**Architecture:** Same pattern as `ribosome-proofreading`: ES modules in `src/*.mjs` imported by `index.html` via `<script type="module">`, Node built-in test runner for pure-logic TDD, SVG for all visualizations, `localStorage` optional. No build step. Static-served via `python3 -m http.server`.

**Tech Stack:** Vanilla JS (ES modules), SVG, Node test runner. No runtime dependencies.

---

## File structure

```
embryo-picker/
├── index.html                   # Shipped artifact
├── style.css                    # Dark theme, 4-region grid
├── package.json                 # Scripts only
├── .gitignore
├── README.md
├── src/
│   ├── trait-config.mjs        # Static trait defs (means, SDs, h², direction)
│   ├── genome.mjs              # SNP pool, parent + embryo, PGS
│   ├── traits.mjs              # z↔risk display conversion, phenotype realization
│   ├── pleiotropy.mjs          # Genetic correlation matrix, surprise detection
│   ├── sanity-checks.mjs       # 6 invariants from spec §9
│   ├── sim.mjs                 # Orchestrator; owns state; event emitter
│   ├── dom-utils.mjs           # clearNode, el, svgEl (copy from ribosome)
│   ├── parents.mjs             # Top-band renderer
│   ├── grid.mjs                # Heatmap grid renderer (middle)
│   ├── controls.mjs            # Bottom-left sliders + toggles + buttons
│   ├── observables.mjs         # Bottom-right detail + variance + surprise
│   └── main.mjs                # Entry; wires modules + runs sanity on load
├── tests/
│   ├── genome.test.mjs
│   ├── traits.test.mjs
│   ├── pleiotropy.test.mjs
│   ├── sanity-checks.test.mjs
│   └── sim.test.mjs
└── docs/superpowers/{specs,plans}/  ← already populated
```

**File ownership (single-responsibility):**

- `trait-config.mjs` — a single exported constant. No logic.
- `genome.mjs` — all genetic machinery. Pure, heavily tested.
- `traits.mjs` — pure statistical conversions.
- `pleiotropy.mjs` — one function per capability.
- `sanity-checks.mjs` — six callable assertion functions.
- `sim.mjs` — state + events; no DOM.
- `dom-utils.mjs` — only DOM builder. No `innerHTML` anywhere else in the project.
- Four renderers (parents, grid, controls, observables) — each owns one DOM region.

---

## Task 1: Scaffolding

**Files:** `package.json`, `.gitignore`, `README.md`, `index.html`, `style.css` stubs.

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "embryo-picker",
  "version": "0.1.0",
  "description": "Polygenic embryo selection simulator — pleiotropy you can't opt out of",
  "type": "module",
  "scripts": {
    "test": "node --test 'tests/**/*.test.mjs'",
    "serve": "python3 -m http.server 8000"
  }
}
```

- [ ] **Step 2: Write `.gitignore`**

```
node_modules/
.DS_Store
```

- [ ] **Step 3: Write `README.md` stub**

```markdown
# embryo-picker

Polygenic embryo selection simulator. See
`docs/superpowers/specs/2026-04-16-embryo-picker-design.md` for design.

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

- [ ] **Step 4: Write `index.html` skeleton**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>embryo-picker</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main id="app">
    <header id="page-header">
      <h1>Polygenic Embryo Selection</h1>
      <p>Pleiotropy is not a bug you can opt out of. Every SNP affects many traits; selecting on one reshapes the others.</p>
    </header>
    <section id="parents"></section>
    <section id="grid"></section>
    <section id="bottom">
      <div id="controls"></div>
      <div id="observables"></div>
    </section>
  </main>
  <script type="module" src="./src/main.mjs"></script>
</body>
</html>
```

- [ ] **Step 5: Write `style.css` skeleton**

```css
:root {
  --bg: #0a0a0f;
  --fg: #e8e8ec;
  --accent: #4ade80;
  --accent-good: #4ade80;
  --accent-mid:  #f59e0b;
  --accent-bad:  #f87171;
  --muted: #444;
  --panel: #15151d;
}
* { box-sizing: border-box; }
body {
  margin: 0; background: var(--bg); color: var(--fg);
  font-family: ui-sans-serif, system-ui, sans-serif;
}
h1, h2, h3 { font-family: ui-serif, Georgia, serif; font-weight: 500; }
#app {
  display: grid;
  grid-template-rows: auto 22vh 48vh 30vh;
  min-height: 100vh;
}
#page-header { padding: 10px 16px; border-bottom: 1px solid var(--muted); }
#page-header h1 { margin: 0; font-size: 18px; }
#page-header p  { margin: 4px 0 0; font-size: 12px; color: #aaa; }
#parents, #grid, #bottom { border-bottom: 1px solid var(--muted); padding: 12px 16px; overflow: auto; }
#bottom { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
#controls, #observables {
  background: var(--panel); border-radius: 8px; padding: 12px;
  display: grid; gap: 8px; align-content: start;
}
#controls label { display: grid; grid-template-columns: 140px 1fr 60px; gap: 8px; align-items: center; font-size: 13px; }
button {
  background: var(--accent); color: var(--bg); border: 0; padding: 6px 12px;
  border-radius: 4px; font-family: inherit; cursor: pointer;
}
button:hover { filter: brightness(0.9); }
```

- [ ] **Step 6: Verify test runner + commit**

Run: `mkdir tests && printf 'import { test } from "node:test";\nimport assert from "node:assert";\ntest("sanity", () => assert.equal(1+1, 2));\n' > tests/probe.test.mjs && npm test`

Expected: `pass 1`. Then:

```bash
rm tests/probe.test.mjs
git add .
git commit -m "chore: scaffold embryo-picker project"
```

---

## Task 2: Trait config

**Files:** `src/trait-config.mjs`

No dedicated test — covered indirectly by other tests.

- [ ] **Step 1: Write `src/trait-config.mjs`**

```js
// trait-config.mjs — six traits with published heritabilities.
// h² values: Polderman et al. 2015 meta-analysis of twin studies.

export const TRAITS = [
  { key: 'iq',        label: 'IQ',                 mean: 100,  sd: 15,   h2: 0.50, direction: 'higher', scale: 'continuous' },
  { key: 'height',    label: 'Height (cm)',        mean: 170,  sd: 10,   h2: 0.80, direction: 'higher', scale: 'continuous' },
  { key: 'schizo',    label: 'Schizophrenia risk', mean: 0.01, sd: null, h2: 0.80, direction: 'lower',  scale: 'risk', baselineRisk: 0.01 },
  { key: 'depr',      label: 'Depression risk',    mean: 0.15, sd: null, h2: 0.35, direction: 'lower',  scale: 'risk', baselineRisk: 0.15 },
  { key: 'chd',       label: 'CHD risk',           mean: 0.35, sd: null, h2: 0.40, direction: 'lower',  scale: 'risk', baselineRisk: 0.35 },
  { key: 'alz',       label: 'Alzheimer risk',     mean: 0.15, sd: null, h2: 0.60, direction: 'lower',  scale: 'risk', baselineRisk: 0.15 },
];

/** Trait-pair sharing "boost" used when assigning non-zero β entries per SNP.
 *  Higher values → more shared SNPs → higher genetic correlation.
 *  Calibrated to roughly match LDSC published correlations:
 *    schizo–depression ~+0.4, IQ–schizo ~-0.2, CHD–Alzheimer ~+0.2,
 *    height–CHD ~-0.15, Alzheimer–depression ~+0.15, IQ–height near 0. */
export const SHARING_BOOST = {
  iq_height:  1.0,
  iq_schizo:  2.0,  // shared SNPs with opposite-sign effects
  iq_depr:    1.2,
  iq_chd:     1.0,
  iq_alz:     1.0,
  height_schizo: 1.0,
  height_depr:   1.0,
  height_chd:    1.3,  // height–CHD share SNPs
  height_alz:    1.0,
  schizo_depr:   2.5,
  schizo_chd:    1.0,
  schizo_alz:    1.0,
  depr_chd:      1.2,
  depr_alz:      1.5,
  chd_alz:       1.8,
};

/** Sign alignment: when two traits share a SNP, which traits tend to have
 *  correlated (same-sign) vs anti-correlated (opposite-sign) effects.
 *  +1 = co-occurring non-zero entries tend to have same sign (positive genetic correlation).
 *  -1 = tend to have opposite sign (negative genetic correlation). */
export const SIGN_ALIGNMENT = {
  iq_height:    0,
  iq_schizo:   -1,
  iq_depr:     -1,
  iq_chd:      -1,
  iq_alz:      -1,
  height_schizo:  0,
  height_depr:    0,
  height_chd:    -1,
  height_alz:     0,
  schizo_depr:   +1,
  schizo_chd:     0,
  schizo_alz:     0,
  depr_chd:      +1,
  depr_alz:      +1,
  chd_alz:       +1,
};

export function pairKey(a, b) {
  const order = TRAITS.map(t => t.key);
  const ia = order.indexOf(a), ib = order.indexOf(b);
  const [lo, hi] = ia < ib ? [a, b] : [b, a];
  return `${lo}_${hi}`;
}
```

- [ ] **Step 2: Commit**

```bash
mkdir -p src
git add src/trait-config.mjs
git commit -m "feat: trait config with h² and pleiotropic sharing matrix"
```

---

## Task 3: Genome — SNP pool generation

**Files:** `src/genome.mjs` (new), `tests/genome.test.mjs` (new).

- [ ] **Step 1: Write failing tests**

`tests/genome.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, generateSnpPool, populationStats } from '../src/genome.mjs';
import { TRAITS } from '../src/trait-config.mjs';

test('generateSnpPool produces 300 SNPs with MAF in [0.05, 0.5]', () => {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(1) });
  assert.equal(pool.length, 300);
  for (const snp of pool) {
    assert.ok(snp.maf >= 0.05 && snp.maf <= 0.5, `bad MAF ${snp.maf}`);
    assert.equal(snp.beta.length, TRAITS.length);
  }
});

test('each SNP has between 1 and 4 non-zero beta entries', () => {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(2) });
  for (const snp of pool) {
    const nonZero = snp.beta.filter(b => b !== 0).length;
    assert.ok(nonZero >= 1 && nonZero <= 4, `SNP non-zero count ${nonZero}`);
  }
});

test('populationStats returns per-trait mean and sd > 0', () => {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(3) });
  const stats = populationStats(pool);
  assert.equal(stats.length, TRAITS.length);
  for (const s of stats) {
    assert.ok(Number.isFinite(s.mean));
    assert.ok(s.sd > 0, `sd ${s.sd}`);
  }
});
```

- [ ] **Step 2: Run; expect FAIL**

Run: `npm test`. Missing-module error.

- [ ] **Step 3: Implement `src/genome.mjs`** (SNP pool only — parent/embryo/PGS in Task 4)

```js
// genome.mjs — SNP pool, parent genome, Mendelian embryo segregation, PGS.

import { TRAITS, SHARING_BOOST, SIGN_ALIGNMENT, pairKey } from './trait-config.mjs';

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

/** Normal draw via Box-Muller. */
function gauss(rng) {
  const u = Math.max(rng(), 1e-12);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** MAF drawn ∝ 1/(p(1−p)) truncated to [0.05, 0.5] via rejection sampling. */
function drawMaf(rng) {
  for (let i = 0; i < 100; i++) {
    const p = 0.05 + rng() * 0.45;
    const w = 1 / (p * (1 - p)); // density
    const wMax = 1 / (0.05 * 0.95); // max density at edge
    if (rng() < w / wMax) return p;
  }
  return 0.25;
}

/** Pick K distinct traits for a SNP, with sampling biased by sharing-boost.
 *  Returns array of indices into TRAITS. */
function pickTraits(rng, K) {
  const n = TRAITS.length;
  const keys = TRAITS.map(t => t.key);
  const first = Math.floor(rng() * n);
  const chosen = [first];
  while (chosen.length < K) {
    const weights = new Array(n).fill(0);
    let total = 0;
    for (let i = 0; i < n; i++) {
      if (chosen.includes(i)) continue;
      // weight = max across already-chosen partners of sharing boost
      let w = 1;
      for (const c of chosen) {
        const b = SHARING_BOOST[pairKey(keys[c], keys[i])] ?? 1;
        if (b > w) w = b;
      }
      weights[i] = w;
      total += w;
    }
    let u = rng() * total;
    let pick = -1;
    for (let i = 0; i < n; i++) {
      if (weights[i] === 0) continue;
      u -= weights[i];
      if (u <= 0) { pick = i; break; }
    }
    chosen.push(pick);
  }
  return chosen;
}

/** Generate a pool of SNPs with MAF + β matrix. */
export function generateSnpPool({ numSnps = 300, rng }) {
  const keys = TRAITS.map(t => t.key);
  const pool = new Array(numSnps);

  for (let i = 0; i < numSnps; i++) {
    const maf = drawMaf(rng);
    // number of traits affected: Poisson-ish, capped to [1, 4]
    let K = 1;
    while (K < 4 && rng() < 0.55) K++;
    const traitIdx = pickTraits(rng, K);
    const beta = new Array(TRAITS.length).fill(0);
    // Pick signs: first trait gets random sign; later traits use SIGN_ALIGNMENT
    // with the first chosen trait as anchor.
    const anchor = traitIdx[0];
    const anchorSign = rng() < 0.5 ? -1 : 1;
    beta[anchor] = anchorSign * Math.abs(gauss(rng));
    for (let k = 1; k < traitIdx.length; k++) {
      const t = traitIdx[k];
      const align = SIGN_ALIGNMENT[pairKey(keys[anchor], keys[t])] ?? 0;
      let sign;
      if (align === 1)       sign = anchorSign;
      else if (align === -1) sign = -anchorSign;
      else                   sign = rng() < 0.5 ? -1 : 1;
      beta[t] = sign * Math.abs(gauss(rng));
    }
    pool[i] = { maf, beta };
  }
  return pool;
}

/** Per-trait PGS population mean and SD, analytic from MAF.
 *  E[PGS]  = Σ β · 2p
 *  Var[PGS]= Σ β² · 2p(1−p)        (Hardy-Weinberg, additive, no LD) */
export function populationStats(pool) {
  return TRAITS.map((_, t) => {
    let mean = 0, variance = 0;
    for (const snp of pool) {
      mean     += snp.beta[t] * 2 * snp.maf;
      variance += snp.beta[t] * snp.beta[t] * 2 * snp.maf * (1 - snp.maf);
    }
    return { mean, sd: Math.sqrt(variance) };
  });
}
```

- [ ] **Step 4: Run; expect PASS**

Run: `npm test`. 3 new tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/genome.mjs tests/genome.test.mjs
git commit -m "feat: SNP pool generation with pleiotropic β matrix"
```

---

## Task 4: Genome — parents, embryos, PGS

**Files:** Modify `src/genome.mjs` + `tests/genome.test.mjs`.

- [ ] **Step 1: Append failing tests**

Append to `tests/genome.test.mjs`:

```js
import { generateParent, generateEmbryo, computePgs, zScorePgs } from '../src/genome.mjs';

test('generateParent produces 0/1/2 genotypes consistent with MAF', () => {
  const rng = mulberry32(10);
  const pool = generateSnpPool({ numSnps: 300, rng });
  // Use a fresh seed for the parent so it's independent.
  const parent = generateParent(pool, mulberry32(11));
  assert.equal(parent.length, 300);
  for (const g of parent) assert.ok([0, 1, 2].includes(g));
});

test('generateEmbryo: every allele derived from a parent (Mendelian)', () => {
  const rng = mulberry32(20);
  const pool = generateSnpPool({ numSnps: 300, rng });
  const parentA = generateParent(pool, mulberry32(21));
  const parentB = generateParent(pool, mulberry32(22));
  const embryo = generateEmbryo(parentA, parentB, mulberry32(23));
  assert.equal(embryo.length, 300);
  // For each SNP, embryo genotype must equal (allele from A) + (allele from B).
  for (let i = 0; i < 300; i++) {
    const aMin = Math.max(0, parentA[i] - 1); // min allele parent A can transmit
    const aMax = Math.min(1, parentA[i]);     // max allele parent A can transmit
    const bMin = Math.max(0, parentB[i] - 1);
    const bMax = Math.min(1, parentB[i]);
    const minG = aMin + bMin, maxG = aMax + bMax;
    assert.ok(embryo[i] >= minG && embryo[i] <= maxG,
      `SNP ${i}: genotype ${embryo[i]} outside Mendelian range [${minG},${maxG}] for parents ${parentA[i]},${parentB[i]}`);
  }
});

test('computePgs returns per-trait raw PGS; zScorePgs normalizes', () => {
  const rng = mulberry32(30);
  const pool = generateSnpPool({ numSnps: 300, rng });
  const stats = populationStats(pool);
  const parent = generateParent(pool, mulberry32(31));
  const raw = computePgs(pool, parent);
  const z = zScorePgs(raw, stats);
  assert.equal(raw.length, 6);
  assert.equal(z.length, 6);
  for (const v of z) assert.ok(Number.isFinite(v));
});

test('population mean/SD match analytic formula within CI', () => {
  const rng = mulberry32(40);
  const pool = generateSnpPool({ numSnps: 300, rng });
  const stats = populationStats(pool);
  const N = 2000;
  const acc = stats.map(() => ({ sum: 0, sumSq: 0 }));
  for (let i = 0; i < N; i++) {
    const indiv = generateParent(pool, mulberry32(1000 + i));
    const raw = computePgs(pool, indiv);
    for (let t = 0; t < raw.length; t++) {
      acc[t].sum += raw[t];
      acc[t].sumSq += raw[t] * raw[t];
    }
  }
  for (let t = 0; t < 6; t++) {
    const empMean = acc[t].sum / N;
    const empVar = acc[t].sumSq / N - empMean * empMean;
    const empSd = Math.sqrt(empVar);
    // Allow ±10% on SD, ±0.1·SD on mean (Monte Carlo noise).
    assert.ok(Math.abs(empMean - stats[t].mean) < stats[t].sd * 0.15,
      `trait ${t}: emp mean ${empMean} vs analytic ${stats[t].mean}`);
    assert.ok(Math.abs(empSd / stats[t].sd - 1) < 0.15,
      `trait ${t}: emp sd ${empSd} vs analytic ${stats[t].sd}`);
  }
});
```

- [ ] **Step 2: Run; expect FAIL**

- [ ] **Step 3: Append to `src/genome.mjs`**

```js
/** Draw an individual's genotype vector under Hardy-Weinberg. */
export function generateParent(pool, rng) {
  const g = new Array(pool.length);
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i].maf;
    // Binomial(2, p): allele1 + allele2 each ~ Bernoulli(p)
    const a1 = rng() < p ? 1 : 0;
    const a2 = rng() < p ? 1 : 0;
    g[i] = a1 + a2;
  }
  return g;
}

/** Transmit one allele from a parent genotype g ∈ {0,1,2}. */
function transmitAllele(g, rng) {
  if (g === 0) return 0;
  if (g === 2) return 1;
  return rng() < 0.5 ? 0 : 1;
}

/** Mendelian segregation: embryo receives one allele per SNP from each parent. */
export function generateEmbryo(parentA, parentB, rng) {
  const g = new Array(parentA.length);
  for (let i = 0; i < parentA.length; i++) {
    g[i] = transmitAllele(parentA[i], rng) + transmitAllele(parentB[i], rng);
  }
  return g;
}

/** Raw per-trait PGS: Σ β_{i,t} · genotype_i */
export function computePgs(pool, genotype) {
  const out = new Array(TRAITS.length).fill(0);
  for (let i = 0; i < pool.length; i++) {
    const g = genotype[i];
    if (g === 0) continue;
    const beta = pool[i].beta;
    for (let t = 0; t < out.length; t++) {
      out[t] += beta[t] * g;
    }
  }
  return out;
}

export function zScorePgs(rawPgs, stats) {
  return rawPgs.map((v, t) => (v - stats[t].mean) / stats[t].sd);
}

/** Helper: generate a single random parent for use in tests/UI. */
export { TRAITS };
```

- [ ] **Step 4: Run; expect PASS**

All 7 genome tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/genome.mjs tests/genome.test.mjs
git commit -m "feat: parent + Mendelian embryo + PGS with z-scoring"
```

---

## Task 5: Traits — phenotype realization, risk display

**Files:** `src/traits.mjs` (new), `tests/traits.test.mjs` (new).

- [ ] **Step 1: Failing tests**

`tests/traits.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { realizedPhenotypeZ, zToRisk, zToContinuous, computePercentile } from '../src/traits.mjs';
import { TRAITS } from '../src/trait-config.mjs';

test('realizedPhenotypeZ mixes z-PGS and noise by heritability', () => {
  const zPgs = 2;
  const noise = -1;
  const h2 = 0.5;
  const r = realizedPhenotypeZ(zPgs, noise, h2);
  const expected = Math.sqrt(h2) * zPgs + Math.sqrt(1 - h2) * noise;
  assert.equal(r, expected);
});

test('zToRisk: z=0 returns baseline risk; negative z reduces risk', () => {
  const schizo = TRAITS.find(t => t.key === 'schizo');
  const baseline = zToRisk(0, schizo);
  assert.ok(Math.abs(baseline - 0.01) < 0.002, `baseline ${baseline}`);
  const lowRisk = zToRisk(-2, schizo);
  assert.ok(lowRisk < baseline, 'z=-2 should reduce schizophrenia risk');
});

test('zToContinuous: z=1 returns mean + sd for IQ', () => {
  const iq = TRAITS.find(t => t.key === 'iq');
  assert.equal(zToContinuous(0, iq), 100);
  assert.equal(zToContinuous(1, iq), 115);
  assert.equal(zToContinuous(-1, iq), 85);
});

test('computePercentile: z=0 → 50; positive z → >50', () => {
  assert.ok(Math.abs(computePercentile(0) - 0.5) < 0.01);
  assert.ok(computePercentile(1) > 0.8);
  assert.ok(computePercentile(-1) < 0.2);
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/traits.mjs`**

```js
// traits.mjs — phenotype conversion helpers. Pure functions.

/** Realized phenotype z-score = sqrt(h²)·z_PGS + sqrt(1-h²)·noise. */
export function realizedPhenotypeZ(zPgs, noise, h2) {
  return Math.sqrt(h2) * zPgs + Math.sqrt(1 - h2) * noise;
}

/** Approximation of standard normal CDF (Abramowitz & Stegun 7.1.26). */
function normCdf(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp(-z * z / 2);
  const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}

/** Invert normal CDF (rational approximation, Beasley-Springer-Moro). Good to ~4 sigfigs. */
function normInv(q) {
  if (q <= 0) return -6;
  if (q >= 1) return 6;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425, ph = 1 - pl;
  let z;
  if (q < pl) {
    const u = Math.sqrt(-2 * Math.log(q));
    z = (((((c[0]*u+c[1])*u+c[2])*u+c[3])*u+c[4])*u+c[5]) / ((((d[0]*u+d[1])*u+d[2])*u+d[3])*u+1);
  } else if (q <= ph) {
    const u = q - 0.5;
    const r = u * u;
    z = (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5]) * u / (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
  } else {
    const u = Math.sqrt(-2 * Math.log(1 - q));
    z = -(((((c[0]*u+c[1])*u+c[2])*u+c[3])*u+c[4])*u+c[5]) / ((((d[0]*u+d[1])*u+d[2])*u+d[3])*u+1);
  }
  return z;
}

/** Liability-threshold: P(disease) = Φ(z_liability − threshold).
 *  Threshold set so baseline (z=0) yields baselineRisk. */
export function zToRisk(z, trait) {
  const threshold = normInv(1 - trait.baselineRisk);
  return 1 - normCdf(threshold - z);
}

/** Continuous traits: phenotype value = mean + z·sd. */
export function zToContinuous(z, trait) {
  return trait.mean + z * trait.sd;
}

/** Percentile of a z-score (cumulative distribution, 0 to 1). */
export function computePercentile(z) {
  return normCdf(z);
}
```

- [ ] **Step 4: Run; PASS**

- [ ] **Step 5: Commit**

```bash
git add src/traits.mjs tests/traits.test.mjs
git commit -m "feat: trait conversions (realized phenotype, z↔risk, percentile)"
```

---

## Task 6: Pleiotropy — correlation matrix + surprise detection

**Files:** `src/pleiotropy.mjs`, `tests/pleiotropy.test.mjs`.

- [ ] **Step 1: Failing tests**

`tests/pleiotropy.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { geneticCorrelation, sharedSnps, detectSurprise } from '../src/pleiotropy.mjs';
import { mulberry32, generateSnpPool } from '../src/genome.mjs';

test('geneticCorrelation returns 6x6 matrix with diagonal 1', () => {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(50) });
  const M = geneticCorrelation(pool);
  assert.equal(M.length, 6);
  assert.equal(M[0].length, 6);
  for (let i = 0; i < 6; i++) {
    assert.ok(Math.abs(M[i][i] - 1) < 1e-9, `diagonal ${M[i][i]}`);
  }
  // Symmetric
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++)
      assert.ok(Math.abs(M[i][j] - M[j][i]) < 1e-9);
});

test('sharedSnps returns indices of SNPs with non-zero effect on both traits', () => {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(60) });
  const idxs = sharedSnps(pool, 0, 2); // iq + schizo
  for (const i of idxs) {
    assert.ok(pool[i].beta[0] !== 0);
    assert.ok(pool[i].beta[2] !== 0);
  }
});

test('detectSurprise: large z-shift on unweighted trait flags it', () => {
  const before = [1.0, 0.5, -0.3, 0.0, 0.1, -0.2];
  const after  = [1.5, 0.5, +0.3, 0.0, 0.1, -0.2]; // iq went up; schizo drifted
  const weightsChanged = { iq: +1 };
  const out = detectSurprise(before, after, weightsChanged);
  // Expect 'schizo' flagged (big shift, not the target of weight change).
  assert.ok(out.some(s => s.key === 'schizo'),
    `expected schizo in surprise list, got ${JSON.stringify(out)}`);
  assert.ok(!out.some(s => s.key === 'iq'),
    'iq should NOT be surprise — user deliberately changed it');
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/pleiotropy.mjs`**

```js
// pleiotropy.mjs — genetic correlation from β matrix; shared SNPs; surprise detection.

import { TRAITS } from './trait-config.mjs';

/** Pearson genetic correlation between PGS_a and PGS_b across the population,
 *  computed analytically from β·MAF:
 *    cov(a,b) = Σ 2p(1−p) · β_{i,a} · β_{i,b}
 *    var(t)   = Σ 2p(1−p) · β_{i,t}²
 *  This exactly matches the Monte-Carlo correlation of PGS under the
 *  independent-SNPs additive model. */
export function geneticCorrelation(pool) {
  const T = TRAITS.length;
  const cov = Array.from({ length: T }, () => new Array(T).fill(0));
  for (const snp of pool) {
    const w = 2 * snp.maf * (1 - snp.maf);
    for (let a = 0; a < T; a++) {
      if (snp.beta[a] === 0) continue;
      for (let b = 0; b < T; b++) {
        if (snp.beta[b] === 0) continue;
        cov[a][b] += w * snp.beta[a] * snp.beta[b];
      }
    }
  }
  const sds = new Array(T);
  for (let t = 0; t < T; t++) sds[t] = Math.sqrt(cov[t][t]);
  const corr = Array.from({ length: T }, () => new Array(T).fill(0));
  for (let a = 0; a < T; a++) {
    for (let b = 0; b < T; b++) {
      corr[a][b] = cov[a][b] / (sds[a] * sds[b]);
    }
  }
  return corr;
}

/** SNP indices with non-zero β for BOTH traits. */
export function sharedSnps(pool, traitIdxA, traitIdxB) {
  const idxs = [];
  for (let i = 0; i < pool.length; i++) {
    if (pool[i].beta[traitIdxA] !== 0 && pool[i].beta[traitIdxB] !== 0) idxs.push(i);
  }
  return idxs;
}

/** Flag traits whose z-score changed substantially after a selection-weight change,
 *  excluding traits whose weight was the deliberate lever. */
export function detectSurprise(beforeZ, afterZ, weightsChanged, threshold = 0.25) {
  const changedKeys = Object.keys(weightsChanged);
  const surprises = [];
  for (let i = 0; i < TRAITS.length; i++) {
    const delta = afterZ[i] - beforeZ[i];
    if (changedKeys.includes(TRAITS[i].key)) continue;
    if (Math.abs(delta) < threshold) continue;
    surprises.push({
      key: TRAITS[i].key,
      label: TRAITS[i].label,
      before: beforeZ[i],
      after: afterZ[i],
      delta,
    });
  }
  return surprises.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
}
```

- [ ] **Step 4: Run; PASS**

- [ ] **Step 5: Commit**

```bash
git add src/pleiotropy.mjs tests/pleiotropy.test.mjs
git commit -m "feat: pleiotropy — correlation matrix, shared SNPs, surprise detection"
```

---

## Task 7: Sanity checks from spec §9

**Files:** `src/sanity-checks.mjs`, `tests/sanity-checks.test.mjs`.

- [ ] **Step 1: Failing tests**

`tests/sanity-checks.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkMendelian,
  checkPgsArithmetic,
  checkPopulationVariance,
  checkPleiotropyTheory,
  checkPleiotropyAblation,
  checkSiblingVariance,
  runAllSanityChecks,
} from '../src/sanity-checks.mjs';

test('Mendelian segregation: every embryo allele traces to a parent', () => {
  const r = checkMendelian({ seed: 1, numEmbryos: 500 });
  assert.ok(r.passed, r.message);
});

test('PGS arithmetic: stored PGS matches recomputed', () => {
  const r = checkPgsArithmetic({ seed: 2 });
  assert.ok(r.passed, r.message);
});

test('population PGS variance matches analytic formula', () => {
  const r = checkPopulationVariance({ seed: 3, N: 2000 });
  assert.ok(r.passed, r.message);
});

test('pleiotropic correlation matches β·MAF theory within CI', () => {
  const r = checkPleiotropyTheory({ seed: 4, N: 2000 });
  assert.ok(r.passed, r.message);
});

test('ablating pleiotropy collapses correlations', () => {
  const r = checkPleiotropyAblation({ seed: 5 });
  assert.ok(r.passed, r.message);
});

test('sibling variance ≈ 0.5 × population variance', () => {
  const r = checkSiblingVariance({ seed: 6, numFamilies: 200 });
  assert.ok(r.passed, r.message);
});

test('runAllSanityChecks returns all-pass under defaults', () => {
  const report = runAllSanityChecks();
  for (const [name, r] of Object.entries(report)) {
    assert.ok(r.passed, `${name}: ${r.message}`);
  }
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/sanity-checks.mjs`**

```js
// sanity-checks.mjs — six invariants from spec §9. Run from Node test runner or UI.

import {
  mulberry32, generateSnpPool, generateParent, generateEmbryo,
  computePgs, zScorePgs, populationStats, TRAITS,
} from './genome.mjs';
import { geneticCorrelation } from './pleiotropy.mjs';

export function checkMendelian({ seed, numEmbryos }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const parentA = generateParent(pool, mulberry32(seed + 1));
  const parentB = generateParent(pool, mulberry32(seed + 2));
  let bad = 0;
  for (let e = 0; e < numEmbryos; e++) {
    const embryo = generateEmbryo(parentA, parentB, mulberry32(seed + 1000 + e));
    for (let i = 0; i < pool.length; i++) {
      const aMin = Math.max(0, parentA[i] - 1), aMax = Math.min(1, parentA[i]);
      const bMin = Math.max(0, parentB[i] - 1), bMax = Math.min(1, parentB[i]);
      if (embryo[i] < aMin + bMin || embryo[i] > aMax + bMax) bad++;
    }
  }
  return {
    passed: bad === 0,
    message: bad === 0
      ? `all ${numEmbryos} embryos × 300 SNPs Mendelian-valid`
      : `${bad} non-Mendelian allele outcomes detected`,
  };
}

export function checkPgsArithmetic({ seed }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const g = generateParent(pool, mulberry32(seed + 1));
  const stored = computePgs(pool, g);
  // Recompute independently.
  const recomputed = new Array(TRAITS.length).fill(0);
  for (let i = 0; i < pool.length; i++) {
    if (g[i] === 0) continue;
    for (let t = 0; t < recomputed.length; t++) {
      recomputed[t] += pool[i].beta[t] * g[i];
    }
  }
  let maxDelta = 0;
  for (let t = 0; t < TRAITS.length; t++) {
    maxDelta = Math.max(maxDelta, Math.abs(stored[t] - recomputed[t]));
  }
  return {
    passed: maxDelta < 1e-9,
    message: `max Δ between stored and recomputed PGS = ${maxDelta.toExponential(2)}`,
  };
}

export function checkPopulationVariance({ seed, N }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const stats = populationStats(pool);
  const acc = stats.map(() => ({ sum: 0, sumSq: 0 }));
  for (let i = 0; i < N; i++) {
    const indiv = generateParent(pool, mulberry32(seed + 1000 + i));
    const raw = computePgs(pool, indiv);
    for (let t = 0; t < raw.length; t++) {
      acc[t].sum += raw[t];
      acc[t].sumSq += raw[t] * raw[t];
    }
  }
  let maxRatioDelta = 0;
  for (let t = 0; t < TRAITS.length; t++) {
    const empMean = acc[t].sum / N;
    const empVar = acc[t].sumSq / N - empMean * empMean;
    const empSd = Math.sqrt(Math.max(0, empVar));
    const ratio = empSd / stats[t].sd;
    if (Math.abs(ratio - 1) > maxRatioDelta) maxRatioDelta = Math.abs(ratio - 1);
  }
  return {
    passed: maxRatioDelta < 0.15,
    message: `max |empSD/analyticSD − 1| = ${(maxRatioDelta * 100).toFixed(1)}% (tol 15%)`,
  };
}

export function checkPleiotropyTheory({ seed, N }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const stats = populationStats(pool);
  const theoretical = geneticCorrelation(pool);
  // Empirical Pearson on N simulated individuals.
  const zs = []; // zs[t] = array of z-scored PGS
  for (let t = 0; t < TRAITS.length; t++) zs.push([]);
  for (let i = 0; i < N; i++) {
    const indiv = generateParent(pool, mulberry32(seed + 1000 + i));
    const z = zScorePgs(computePgs(pool, indiv), stats);
    for (let t = 0; t < TRAITS.length; t++) zs[t].push(z[t]);
  }
  let maxDelta = 0;
  for (let a = 0; a < TRAITS.length; a++) {
    for (let b = a + 1; b < TRAITS.length; b++) {
      const emp = pearson(zs[a], zs[b]);
      const delta = Math.abs(emp - theoretical[a][b]);
      if (delta > maxDelta) maxDelta = delta;
    }
  }
  return {
    passed: maxDelta < 0.10,
    message: `max |empCorr − analyticCorr| = ${maxDelta.toFixed(3)} (tol 0.10)`,
  };
}

function pearson(xs, ys) {
  const n = xs.length;
  let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxy += xs[i]*ys[i]; sxx += xs[i]*xs[i]; syy += ys[i]*ys[i]; }
  const num = n*sxy - sx*sy;
  const den = Math.sqrt((n*sxx - sx*sx)*(n*syy - sy*sy));
  return den === 0 ? 0 : num / den;
}

export function checkPleiotropyAblation({ seed }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  // Ablate: keep only the largest-magnitude β per SNP.
  const ablated = pool.map(snp => {
    const beta = new Array(snp.beta.length).fill(0);
    let bestIdx = 0, bestAbs = 0;
    for (let t = 0; t < snp.beta.length; t++) {
      if (Math.abs(snp.beta[t]) > bestAbs) { bestAbs = Math.abs(snp.beta[t]); bestIdx = t; }
    }
    beta[bestIdx] = snp.beta[bestIdx];
    return { maf: snp.maf, beta };
  });
  const corr = geneticCorrelation(ablated);
  let maxOff = 0;
  for (let a = 0; a < TRAITS.length; a++) {
    for (let b = 0; b < TRAITS.length; b++) {
      if (a === b) continue;
      if (Math.abs(corr[a][b]) > maxOff) maxOff = Math.abs(corr[a][b]);
    }
  }
  return {
    passed: maxOff < 0.05,
    message: `max |off-diagonal correlation| after ablation = ${maxOff.toFixed(3)} (tol 0.05)`,
  };
}

export function checkSiblingVariance({ seed, numFamilies }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const stats = populationStats(pool);
  // For each family, draw parents and 15 siblings; compute within-sibship var per trait.
  const siblingVars = TRAITS.map(() => []);
  for (let f = 0; f < numFamilies; f++) {
    const parentA = generateParent(pool, mulberry32(seed + 10 + f * 3));
    const parentB = generateParent(pool, mulberry32(seed + 11 + f * 3));
    const sibZs = TRAITS.map(() => []);
    for (let s = 0; s < 15; s++) {
      const emb = generateEmbryo(parentA, parentB, mulberry32(seed + 100 + f * 100 + s));
      const z = zScorePgs(computePgs(pool, emb), stats);
      for (let t = 0; t < TRAITS.length; t++) sibZs[t].push(z[t]);
    }
    for (let t = 0; t < TRAITS.length; t++) {
      const m = sibZs[t].reduce((a, b) => a + b, 0) / 15;
      const v = sibZs[t].reduce((a, b) => a + (b - m) * (b - m), 0) / 15;
      siblingVars[t].push(v);
    }
  }
  let maxDelta = 0;
  const rows = [];
  for (let t = 0; t < TRAITS.length; t++) {
    const avgVar = siblingVars[t].reduce((a, b) => a + b, 0) / siblingVars[t].length;
    // Population z-var is 1 by construction; expected sibling var = 0.5.
    const delta = Math.abs(avgVar - 0.5);
    rows.push(`${TRAITS[t].key}:${avgVar.toFixed(2)}`);
    if (delta > maxDelta) maxDelta = delta;
  }
  return {
    passed: maxDelta < 0.12,
    message: `sib var per trait = {${rows.join(', ')}} (target 0.5, tol 0.12)`,
  };
}

export function runAllSanityChecks() {
  return {
    mendelian:           checkMendelian({ seed: 1, numEmbryos: 500 }),
    pgs_arithmetic:      checkPgsArithmetic({ seed: 2 }),
    population_variance: checkPopulationVariance({ seed: 3, N: 2000 }),
    pleiotropy_theory:   checkPleiotropyTheory({ seed: 4, N: 2000 }),
    pleiotropy_ablation: checkPleiotropyAblation({ seed: 5 }),
    sibling_variance:    checkSiblingVariance({ seed: 6, numFamilies: 100 }),
  };
}
```

- [ ] **Step 4: Run; PASS**

If a check fails, tune the β-generation parameters (sharing rates, Gaussian scale) rather than the tolerance. Common adjustment points: `numSnps`, probability that K>1 in `generateSnpPool`, the `drawMaf` distribution.

- [ ] **Step 5: Commit**

```bash
git add src/sanity-checks.mjs tests/sanity-checks.test.mjs
git commit -m "feat: six invariant sanity checks (Mendelian, PGS, variance, pleiotropy, ablation, siblings)"
```

---

## Task 8: Sim orchestrator

**Files:** `src/sim.mjs`, `tests/sim.test.mjs`.

- [ ] **Step 1: Failing tests**

`tests/sim.test.mjs`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.mjs';

test('Sim.harvest generates 15 embryos with z-scored PGS', () => {
  const sim = new Sim({ seed: 42 });
  sim.resampleParents();
  sim.harvest();
  assert.equal(sim.embryos.length, 15);
  for (const e of sim.embryos) {
    assert.equal(e.zPgs.length, 6);
    for (const v of e.zPgs) assert.ok(Number.isFinite(v));
  }
});

test('Sim.selectedIndex respects weights', () => {
  const sim = new Sim({ seed: 42 });
  sim.resampleParents();
  sim.harvest();
  sim.setWeights({ iq: 3, height: 0, schizo: 0, depr: 0, chd: 0, alz: 0 });
  const idx = sim.selectedIndex();
  // The selected embryo should have the highest IQ z-score.
  const iqZs = sim.embryos.map(e => e.zPgs[0]);
  const maxIdx = iqZs.indexOf(Math.max(...iqZs));
  assert.equal(idx, maxIdx);
});

test('Sim emits cohortChanged on harvest', () => {
  const sim = new Sim({ seed: 42 });
  let fired = 0;
  sim.on('cohortChanged', () => fired++);
  sim.resampleParents();
  sim.harvest();
  assert.ok(fired >= 1);
});
```

- [ ] **Step 2: Run; FAIL**

- [ ] **Step 3: Implement `src/sim.mjs`**

```js
// sim.mjs — orchestrator. Owns parents, SNP pool, embryo cohort, weights.

import {
  mulberry32, generateSnpPool, generateParent, generateEmbryo,
  computePgs, zScorePgs, populationStats,
} from './genome.mjs';
import { TRAITS } from './trait-config.mjs';

function zeroWeights() {
  return Object.fromEntries(TRAITS.map(t => [t.key, 0]));
}

export class Sim {
  constructor({ seed = Date.now(), numSnps = 300 } = {}) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.pool = generateSnpPool({ numSnps, rng: this.rng });
    this.stats = populationStats(this.pool);
    this.parents = null;           // { A: genotype[], B: genotype[] }
    this.embryos = [];             // array of { genotype, rawPgs, zPgs, realizedZ? }
    this.weights = zeroWeights();
    this.showPhenotypeNoise = false;
    this.ablated = false;
    this.listeners = {};
    this.harvestCounter = 0;
  }

  on(event, fn) {
    (this.listeners[event] ??= new Set()).add(fn);
    return () => this.listeners[event].delete(fn);
  }
  emit(event, payload) {
    this.listeners[event]?.forEach(fn => fn(payload));
  }

  resampleParents() {
    const rngA = mulberry32(this.seed + 10001);
    const rngB = mulberry32(this.seed + 10002);
    this.parents = {
      A: generateParent(this.pool, rngA),
      B: generateParent(this.pool, rngB),
    };
    this.parentsZ = {
      A: zScorePgs(computePgs(this.pool, this.parents.A), this.stats),
      B: zScorePgs(computePgs(this.pool, this.parents.B), this.stats),
    };
    this.embryos = [];
    this.seed += 1; // next rng stream
    this.emit('parentsChanged', this.parents);
  }

  harvest(count = 15) {
    if (!this.parents) throw new Error('call resampleParents() first');
    const embryos = [];
    for (let i = 0; i < count; i++) {
      const rng = mulberry32(this.seed + 100000 + this.harvestCounter * 1000 + i);
      const genotype = generateEmbryo(this.parents.A, this.parents.B, rng);
      const rawPgs = computePgs(this.pool, genotype);
      const zPgs = zScorePgs(rawPgs, this.stats);
      const noise = TRAITS.map((_, t) => this._gauss(rng));
      const realizedZ = TRAITS.map((tr, t) =>
        Math.sqrt(tr.h2) * zPgs[t] + Math.sqrt(1 - tr.h2) * noise[t]
      );
      embryos.push({ genotype, rawPgs, zPgs, realizedZ });
    }
    this.harvestCounter++;
    this.embryos = embryos;
    this.emit('cohortChanged', embryos);
  }

  _gauss(rng) {
    const u = Math.max(rng(), 1e-12), v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  setWeights(partial) {
    const prevSelectedZ = this.embryos.length ? this.embryos[this.selectedIndex()].zPgs.slice() : null;
    const changed = {};
    for (const k of Object.keys(partial)) {
      if (this.weights[k] !== partial[k]) changed[k] = partial[k];
    }
    this.weights = { ...this.weights, ...partial };
    const newSelectedZ = this.embryos.length ? this.embryos[this.selectedIndex()].zPgs.slice() : null;
    this.emit('weightsChanged', { weights: this.weights, changed, prevSelectedZ, newSelectedZ });
  }

  setShowPhenotypeNoise(v) {
    this.showPhenotypeNoise = !!v;
    this.emit('configChanged', { showPhenotypeNoise: this.showPhenotypeNoise });
  }

  setAblated(v) {
    this.ablated = !!v;
    // Re-harvest under ablated β.
    // Preserve original pool in _fullPool; swap for ablated.
    if (this.ablated && !this._fullPool) {
      this._fullPool = this.pool;
      this.pool = this.pool.map(snp => {
        const beta = new Array(snp.beta.length).fill(0);
        let bestIdx = 0, bestAbs = 0;
        for (let t = 0; t < snp.beta.length; t++) {
          if (Math.abs(snp.beta[t]) > bestAbs) { bestAbs = Math.abs(snp.beta[t]); bestIdx = t; }
        }
        beta[bestIdx] = snp.beta[bestIdx];
        return { maf: snp.maf, beta };
      });
      this.stats = populationStats(this.pool);
    } else if (!this.ablated && this._fullPool) {
      this.pool = this._fullPool;
      this._fullPool = null;
      this.stats = populationStats(this.pool);
    }
    if (this.parents) this.harvest();
    this.emit('configChanged', { ablated: this.ablated });
  }

  /** Index of the selected (highest-scored) embryo under current weights.
   *  Score = Σ w_i · sign(direction_i) · z_i.
   *  For "lower" direction traits, flip sign so positive weight = favorable. */
  selectedIndex() {
    if (!this.embryos.length) return -1;
    let bestIdx = 0, bestScore = -Infinity;
    for (let i = 0; i < this.embryos.length; i++) {
      const score = this._scoreEmbryo(this.embryos[i]);
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    }
    return bestIdx;
  }

  _scoreEmbryo(embryo) {
    let s = 0;
    for (let t = 0; t < TRAITS.length; t++) {
      const tr = TRAITS[t];
      const sign = tr.direction === 'lower' ? -1 : 1;
      s += (this.weights[tr.key] ?? 0) * sign * embryo.zPgs[t];
    }
    return s;
  }
}
```

- [ ] **Step 4: Run; PASS**

- [ ] **Step 5: Commit**

```bash
git add src/sim.mjs tests/sim.test.mjs
git commit -m "feat: Sim orchestrator (parents, cohort, weights, ablation, events)"
```

---

## Task 9: DOM utils + main.mjs skeleton

**Files:** `src/dom-utils.mjs`, `src/main.mjs`.

- [ ] **Step 1: Create `src/dom-utils.mjs`**

```js
// dom-utils.mjs — only DOM builder for this project. No innerHTML anywhere.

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

- [ ] **Step 2: Create minimal `src/main.mjs`**

```js
// main.mjs — app entry. Wires sim + renderers + controls.

import { Sim } from './sim.mjs';

const sim = new Sim({ seed: 42 });
sim.resampleParents();
sim.harvest();

window.__sim = sim;
```

- [ ] **Step 3: Serve-and-smoke**

Run: `npm run serve`. Open http://localhost:8000. In console: `__sim.embryos.length` should return 15. `__sim.selectedIndex()` returns a number 0–14.

- [ ] **Step 4: Commit**

```bash
git add src/dom-utils.mjs src/main.mjs
git commit -m "feat: DOM utils + main.mjs skeleton"
```

---

## Task 10: Parents renderer

**Files:** `src/parents.mjs`, modify `src/main.mjs`.

Top-band shows two parent cards each with a mini bar chart of trait z-scores + action buttons.

- [ ] **Step 1: Implement `src/parents.mjs`**

```js
// parents.mjs — top-band renderer: two parent cards + action buttons.

import { clearNode, el, svgEl } from './dom-utils.mjs';
import { TRAITS } from './trait-config.mjs';

export function wireParents(sim, { onHarvest, onResample }) {
  const host = document.getElementById('parents');

  function draw() {
    clearNode(host);
    const row = el('div', { className: 'parents-row' });
    row.appendChild(renderCard('Parent A', sim.parentsZ?.A));
    row.appendChild(renderCard('Parent B', sim.parentsZ?.B));
    const actions = el('div', { className: 'parents-actions' }, [
      el('button', { onclick: () => { onHarvest?.(); } }, ['Harvest 15 embryos']),
      el('button', { onclick: () => { onResample?.(); } }, ['Resample parents']),
    ]);
    row.appendChild(actions);
    host.appendChild(row);
  }

  function renderCard(title, zVec) {
    const card = el('div', { className: 'parent-card' });
    card.appendChild(el('h3', { textContent: title }));
    if (!zVec) {
      card.appendChild(el('div', { textContent: '—' }));
      return card;
    }
    const svg = svgEl('svg', { width: 280, height: 80, viewBox: '0 0 280 80' });
    for (let t = 0; t < TRAITS.length; t++) {
      const z = zVec[t];
      const x = 10 + t * 44;
      const mid = 40;
      const h = Math.min(30, Math.abs(z) * 15);
      const favorable = TRAITS[t].direction === 'lower' ? z < 0 : z > 0;
      const color = favorable ? 'var(--accent-good)' : 'var(--accent-bad)';
      const bar = svgEl('rect', {
        x, y: z > 0 ? mid - h : mid, width: 36, height: h, fill: color,
      });
      svg.appendChild(bar);
      const label = svgEl('text', {
        x: x + 18, y: 75, 'text-anchor': 'middle', 'font-size': '9', fill: 'var(--fg)',
      });
      label.textContent = TRAITS[t].key;
      svg.appendChild(label);
    }
    card.appendChild(svg);
    return card;
  }

  sim.on('parentsChanged', draw);
  sim.on('cohortChanged', draw);
  draw();
}
```

- [ ] **Step 2: Append to `style.css`**

```css
.parents-row { display: flex; gap: 16px; align-items: flex-start; }
.parent-card {
  background: var(--panel); border-radius: 8px; padding: 8px 12px;
  min-width: 300px;
}
.parent-card h3 { margin: 0 0 4px 0; font-size: 13px; }
.parents-actions { display: flex; flex-direction: column; gap: 8px; align-self: center; }
```

- [ ] **Step 3: Update `src/main.mjs`**

```js
import { Sim } from './sim.mjs';
import { wireParents } from './parents.mjs';

const sim = new Sim({ seed: 42 });
sim.resampleParents();
sim.harvest();

wireParents(sim, {
  onHarvest:   () => sim.harvest(),
  onResample:  () => { sim.resampleParents(); sim.harvest(); },
});

window.__sim = sim;
```

- [ ] **Step 4: Serve + visually verify two parent cards with bar charts**

- [ ] **Step 5: Commit**

```bash
git add src/parents.mjs src/main.mjs style.css
git commit -m "feat: top-band parents renderer with trait bar charts"
```

---

## Task 11: Grid renderer (heatmap middle)

**Files:** `src/grid.mjs`, modify `src/main.mjs`, append to `style.css`.

- [ ] **Step 1: Implement `src/grid.mjs`**

```js
// grid.mjs — middle-stage embryo × trait heatmap.

import { clearNode, el, svgEl } from './dom-utils.mjs';
import { TRAITS } from './trait-config.mjs';

const ROW_H = 22;
const COL_W = 90;
const LEFT_GUTTER = 40; // embryo index
const TOP_GUTTER = 24;  // trait header

/** Map z-score to a green (favorable) / red (unfavorable) color.
 *  Favorability depends on trait direction. */
function cellColor(z, direction) {
  const favorable = direction === 'lower' ? -z : z;
  const mag = Math.min(1, Math.abs(favorable) / 3);
  if (favorable >= 0) return `rgba(74, 222, 128, ${0.15 + 0.7 * mag})`;
  return `rgba(248, 113, 113, ${0.15 + 0.7 * mag})`;
}

export function wireGrid(sim) {
  const host = document.getElementById('grid');

  function draw() {
    clearNode(host);
    const embryos = sim.embryos;
    if (!embryos.length) return;
    const selIdx = sim.selectedIndex();
    const W = LEFT_GUTTER + COL_W * TRAITS.length;
    const H = TOP_GUTTER + ROW_H * embryos.length;
    const svg = svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` });

    // Trait headers
    for (let t = 0; t < TRAITS.length; t++) {
      const x = LEFT_GUTTER + t * COL_W + COL_W / 2;
      const tx = svgEl('text', {
        x, y: 16, 'text-anchor': 'middle', 'font-size': '11', fill: 'var(--fg)',
      });
      tx.textContent = TRAITS[t].label;
      svg.appendChild(tx);
    }

    // Rows
    for (let e = 0; e < embryos.length; e++) {
      const y = TOP_GUTTER + e * ROW_H;
      const isSel = e === selIdx;
      // Row highlight
      if (isSel) {
        svg.appendChild(svgEl('rect', {
          x: 0, y, width: W, height: ROW_H, fill: 'rgba(74,222,128,0.08)',
          stroke: 'var(--accent)', 'stroke-width': 1,
        }));
      }
      // Index
      const idx = svgEl('text', {
        x: LEFT_GUTTER - 6, y: y + 15, 'text-anchor': 'end',
        'font-size': '11', fill: 'var(--fg)',
      });
      idx.textContent = `#${e + 1}`;
      svg.appendChild(idx);
      // Cells
      const zVec = sim.showPhenotypeNoise ? embryos[e].realizedZ : embryos[e].zPgs;
      for (let t = 0; t < TRAITS.length; t++) {
        const z = zVec[t];
        const x = LEFT_GUTTER + t * COL_W + 2;
        svg.appendChild(svgEl('rect', {
          x, y: y + 2, width: COL_W - 4, height: ROW_H - 4,
          fill: cellColor(z, TRAITS[t].direction), rx: 3,
        }));
        const zTxt = svgEl('text', {
          x: x + (COL_W - 4) / 2, y: y + 16, 'text-anchor': 'middle',
          'font-size': '10', fill: 'var(--fg)',
        });
        zTxt.textContent = z.toFixed(2);
        svg.appendChild(zTxt);
      }
    }
    host.appendChild(svg);
  }

  sim.on('cohortChanged', draw);
  sim.on('weightsChanged', draw);
  sim.on('configChanged', draw);
  draw();
}
```

- [ ] **Step 2: Update `src/main.mjs`**

Add `import { wireGrid } from './grid.mjs';` and `wireGrid(sim);` call after `wireParents`.

- [ ] **Step 3: Serve + visually verify 15-row × 6-column heatmap**

- [ ] **Step 4: Commit**

```bash
git add src/grid.mjs src/main.mjs
git commit -m "feat: grid heatmap renderer with per-cell z-scores"
```

---

## Task 12: Controls

**Files:** `src/controls.mjs`, modify `src/main.mjs`, `index.html`, `style.css`.

Controls panel: 6 weight sliders + 2 toggles + 2 buttons (run sanity, clear).

- [ ] **Step 1: Expand controls HTML in `index.html`**

Replace the `<div id="controls"></div>` block with:

```html
<div id="controls">
  <h3>Controls</h3>
  <div id="weight-sliders"></div>
  <label><input type="checkbox" id="toggle-noise"> Show phenotype (PGS + h² noise)</label>
  <label><input type="checkbox" id="toggle-ablate"> Ablate pleiotropy</label>
  <div style="display:flex; gap:8px;">
    <button id="btn-sanity">Run sanity checks</button>
  </div>
</div>
```

- [ ] **Step 2: Implement `src/controls.mjs`**

```js
// controls.mjs — weight sliders, toggles, buttons.

import { clearNode, el } from './dom-utils.mjs';
import { TRAITS } from './trait-config.mjs';

export function wireControls(sim, { onRunSanity }) {
  const sliderHost = document.getElementById('weight-sliders');
  clearNode(sliderHost);
  const outputs = {};
  for (const tr of TRAITS) {
    const input = el('input', {
      type: 'range', min: '-3', max: '3', step: '0.1', value: '0',
      id: `w-${tr.key}`,
    });
    const out = el('output', { id: `w-${tr.key}-val`, textContent: '0.0' });
    outputs[tr.key] = out;
    input.addEventListener('input', () => {
      out.textContent = (+input.value).toFixed(1);
      pushWeights();
    });
    const label = el('label', {}, [
      document.createTextNode(tr.label), input, out,
    ]);
    sliderHost.appendChild(label);
  }

  function pushWeights() {
    const w = {};
    for (const tr of TRAITS) w[tr.key] = +document.getElementById(`w-${tr.key}`).value;
    sim.setWeights(w);
  }

  document.getElementById('toggle-noise').addEventListener('change', (e) => {
    sim.setShowPhenotypeNoise(e.target.checked);
  });
  document.getElementById('toggle-ablate').addEventListener('change', (e) => {
    sim.setAblated(e.target.checked);
  });
  document.getElementById('btn-sanity').addEventListener('click', onRunSanity);
}
```

- [ ] **Step 3: Update `src/main.mjs`**

```js
import { Sim } from './sim.mjs';
import { wireParents } from './parents.mjs';
import { wireGrid } from './grid.mjs';
import { wireControls } from './controls.mjs';
import { runAllSanityChecks } from './sanity-checks.mjs';

const sim = new Sim({ seed: 42 });
sim.resampleParents();
sim.harvest();

wireParents(sim, {
  onHarvest:  () => sim.harvest(),
  onResample: () => { sim.resampleParents(); sim.harvest(); },
});
wireGrid(sim);
wireControls(sim, {
  onRunSanity: () => {
    const r = runAllSanityChecks();
    console.log('sanity:', r);
    window.__sanity = r;
  },
});

window.__sim = sim;
```

- [ ] **Step 4: Serve + verify**

Move weight sliders and watch row highlight shift in the grid. Toggle noise — z-scores in the grid change to reflect realized phenotypes.

- [ ] **Step 5: Commit**

```bash
git add src/controls.mjs src/main.mjs index.html
git commit -m "feat: controls (weight sliders, phenotype-noise toggle, ablation toggle)"
```

---

## Task 13: Observables

**Files:** `src/observables.mjs`, modify `src/main.mjs`, `index.html`.

Observables: (1) selected-embryo detail panel, (2) pleiotropy surprise callouts, (3) sibling-vs-population variance plot, (4) sanity-report slot.

- [ ] **Step 1: Expand `#observables` in `index.html`**

```html
<div id="observables">
  <h3>Observables</h3>
  <div id="selected-detail"></div>
  <div id="surprise"></div>
  <div id="variance-plot"></div>
  <div id="sanity-report"></div>
</div>
```

- [ ] **Step 2: Implement `src/observables.mjs`**

```js
// observables.mjs — selected detail, surprise callouts, variance plot, sanity report.

import { clearNode, el, svgEl } from './dom-utils.mjs';
import { TRAITS } from './trait-config.mjs';
import { zToContinuous, zToRisk, computePercentile } from './traits.mjs';
import { detectSurprise, sharedSnps } from './pleiotropy.mjs';
import {
  mulberry32, generateParent, generateEmbryo, computePgs, zScorePgs,
} from './genome.mjs';

export function wireObservables(sim) {
  const detailHost = document.getElementById('selected-detail');
  const surpriseHost = document.getElementById('surprise');
  const varianceHost = document.getElementById('variance-plot');
  const sanityHost = document.getElementById('sanity-report');

  let lastSelectedZ = null;

  function drawDetail() {
    clearNode(detailHost);
    detailHost.appendChild(el('h4', { textContent: 'Selected embryo' }));
    if (!sim.embryos.length) return;
    const sel = sim.embryos[sim.selectedIndex()];
    const z = sim.showPhenotypeNoise ? sel.realizedZ : sel.zPgs;
    const tbl = el('table', { className: 'detail-tbl' });
    for (let t = 0; t < TRAITS.length; t++) {
      const tr = TRAITS[t];
      const row = el('tr', {}, [
        el('td', { textContent: tr.label }),
        el('td', { textContent: `z=${z[t].toFixed(2)}` }),
        el('td', { textContent: displayValue(tr, z[t]) }),
        el('td', { textContent: `${(computePercentile(tr.direction === 'lower' ? -z[t] : z[t]) * 100).toFixed(0)}%ile` }),
      ]);
      tbl.appendChild(row);
    }
    detailHost.appendChild(tbl);
  }

  function displayValue(trait, z) {
    if (trait.scale === 'risk') {
      return `${(zToRisk(z, trait) * 100).toFixed(1)}%`;
    }
    return zToContinuous(z, trait).toFixed(1);
  }

  function drawSurprise(prevZ, newZ, changed) {
    clearNode(surpriseHost);
    surpriseHost.appendChild(el('h4', { textContent: 'Pleiotropic shifts' }));
    if (!prevZ || !newZ) {
      surpriseHost.appendChild(el('div', { textContent: '(adjust a weight to see which other traits move)' }));
      return;
    }
    const surprises = detectSurprise(prevZ, newZ, changed);
    if (!surprises.length) {
      surpriseHost.appendChild(el('div', { textContent: 'No significant shifts.' }));
      return;
    }
    for (const s of surprises) {
      const changedKey = Object.keys(changed)[0];
      const changedIdx = TRAITS.findIndex(t => t.key === changedKey);
      const thisIdx = TRAITS.findIndex(t => t.key === s.key);
      const shared = sharedSnps(sim.pool, changedIdx, thisIdx);
      const line = el('div', { textContent:
        `${s.label}: z shifted ${s.delta >= 0 ? '+' : ''}${s.delta.toFixed(2)} (${shared.length} SNPs shared with ${TRAITS[changedIdx].label})` });
      surpriseHost.appendChild(line);
    }
  }

  function drawVariance() {
    clearNode(varianceHost);
    varianceHost.appendChild(el('h4', { textContent: 'Sibling vs population variance' }));
    // Empirical sibling SD in this cohort vs population SD (= 1 by z-scoring).
    const W = 360, H = 100;
    const svg = svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
    const barH = 12;
    for (let t = 0; t < TRAITS.length; t++) {
      const zs = sim.embryos.map(e => e.zPgs[t]);
      const m = zs.reduce((a, b) => a + b, 0) / zs.length;
      const v = zs.reduce((a, b) => a + (b - m) * (b - m), 0) / zs.length;
      const sibSd = Math.sqrt(v);
      const y = 8 + t * 14;
      // Population SD bar (gray, width proportional to 1)
      svg.appendChild(svgEl('rect', { x: 80, y, width: 200, height: barH, fill: 'var(--muted)', opacity: '0.4' }));
      // Sibling SD bar (accent)
      svg.appendChild(svgEl('rect', { x: 80, y, width: 200 * sibSd, height: barH, fill: 'var(--accent)' }));
      const label = svgEl('text', { x: 76, y: y + 10, 'text-anchor': 'end', 'font-size': '10', fill: 'var(--fg)' });
      label.textContent = TRAITS[t].key;
      svg.appendChild(label);
      const val = svgEl('text', { x: 290, y: y + 10, 'font-size': '10', fill: 'var(--fg)' });
      val.textContent = sibSd.toFixed(2);
      svg.appendChild(val);
    }
    const note = el('div', {
      textContent: 'Accent = sibling SD. Gray = population SD (=1). Expect sibling ≈ √0.5 ≈ 0.71.',
      className: 'caption',
    });
    varianceHost.appendChild(svg);
    varianceHost.appendChild(note);
  }

  function renderSanity(report) {
    clearNode(sanityHost);
    sanityHost.appendChild(el('h4', { textContent: 'Sanity checks' }));
    for (const [name, r] of Object.entries(report)) {
      sanityHost.appendChild(el('div', { textContent: `${r.passed ? '✅' : '❌'} ${name}: ${r.message}` }));
    }
  }

  sim.on('cohortChanged', () => {
    lastSelectedZ = sim.embryos[sim.selectedIndex()].zPgs.slice();
    drawDetail(); drawSurprise(null, null, {}); drawVariance();
  });
  sim.on('weightsChanged', ({ changed, prevSelectedZ, newSelectedZ }) => {
    drawSurprise(prevSelectedZ, newSelectedZ, changed);
    drawDetail();
    lastSelectedZ = newSelectedZ;
  });
  sim.on('configChanged', drawDetail);

  return { renderSanity };
}
```

- [ ] **Step 3: Style in `style.css`**

```css
.detail-tbl { font-size: 12px; border-collapse: collapse; }
.detail-tbl td { padding: 2px 8px; }
.caption { font-size: 11px; color: #888; margin-top: 4px; }
#observables h4 { margin: 6px 0 2px; font-size: 13px; }
```

- [ ] **Step 4: Update `src/main.mjs`**

Add `import { wireObservables } from './observables.mjs';`, wire it, pass its `renderSanity` to `onRunSanity`:

```js
import { Sim } from './sim.mjs';
import { wireParents } from './parents.mjs';
import { wireGrid } from './grid.mjs';
import { wireControls } from './controls.mjs';
import { wireObservables } from './observables.mjs';
import { runAllSanityChecks } from './sanity-checks.mjs';

const sim = new Sim({ seed: 42 });
sim.resampleParents();
sim.harvest();

wireParents(sim, {
  onHarvest:  () => sim.harvest(),
  onResample: () => { sim.resampleParents(); sim.harvest(); },
});
wireGrid(sim);
const obs = wireObservables(sim);
wireControls(sim, {
  onRunSanity: () => obs.renderSanity(runAllSanityChecks()),
});

// Run sanity on load.
const loadReport = runAllSanityChecks();
obs.renderSanity(loadReport);
console.log('Sanity on load:', loadReport);
if (!Object.values(loadReport).every(r => r.passed)) {
  console.warn('⚠️ some sanity checks failed — see UI panel');
}

window.__sim = sim;
```

- [ ] **Step 5: Serve + end-to-end verify**

1. Page loads. Detail panel shows currently-selected embryo with z-scores and phenotype values.
2. Variance plot shows 6 bars — sibling SDs typically around 0.6–0.8 (half-ish of population).
3. Sanity panel shows 6 ✅ lines.
4. Drag IQ weight from 0 to +3. Detail panel updates; surprise panel flags schizophrenia / depression shifts with shared-SNP counts.
5. Toggle "Ablate pleiotropy." Cohort re-harvests; surprise panel should quiet; ablation sanity check (if re-run) should pass.

- [ ] **Step 6: Commit**

```bash
git add src/observables.mjs src/main.mjs index.html style.css
git commit -m "feat: observables (detail, surprise, variance plot, sanity report)"
```

---

## Task 14: Final polish — README expansion

**Files:** `README.md`.

- [ ] **Step 1: Replace `README.md`**

```markdown
# embryo-picker

Interactive simulator of polygenic embryo selection (Rung-2 on Friedberg &
Williamson's genetic-intervention spectrum). Generates a 300-SNP synthetic
genome with a pleiotropic β matrix, simulates 15 Mendelian-segregated embryos
per "harvest," and lets you watch selection weights reshape the winner while
dragging other traits with them.

## Run

```
npm run serve
# open http://localhost:8000
```

Modules load via `<script type="module">`, so a static server is required
(no `file://`). Any will do; the npm script uses Python's for zero setup.

## Test (pure-logic core)

```
npm test
```

## What to do

1. The app loads with a random parental pair + 15 embryos harvested. Look at
   the heatmap: each row is an embryo, each column a trait, color = z-score
   (green favorable, red unfavorable per trait direction). Row 1 starts as
   the selection winner.
2. Drag the **IQ** weight toward +3. Watch the selected-row glow jump to
   whichever embryo has the highest IQ z. The **Pleiotropic shifts** panel
   flags other traits that moved with it and how many SNPs they share with
   IQ. This is *pleiotropy you can't opt out of*.
3. Click **Harvest 15 embryos**. Same parents, fresh 15-embryo sample.
   Watch the variance plot: sibling SDs (green) sit around 0.7, a big step
   below the population SD (gray, 1.0). That's the *sibling-variance ceiling*
   from Karavani et al. 2019 — best-of-15 is not that much better than mean.
4. Toggle **Show phenotype (PGS + h² noise)**. Grid updates to realized
   phenotype z-scores. The winner may change. The gap reveals the
   *heritability ceiling*: genetic selection can move the mean, but only
   sqrt(h²) of the way.
5. Toggle **Ablate pleiotropy**. Re-harvest under a β matrix where each SNP
   only affects its top trait. Correlations collapse; surprise callouts
   quiet; selection feels like a free lunch again. Counterfactual proof that
   pleiotropy was generating the constraints.
6. **Run sanity checks** — six invariants from spec §9 (Mendelian, PGS
   arithmetic, population variance, pleiotropy theory vs empirical
   correlation, ablation, sibling variance).

## Design

- Spec: `docs/superpowers/specs/2026-04-16-embryo-picker-design.md`
- Plan: `docs/superpowers/plans/2026-04-16-embryo-picker.md`

## Simplifications (V1)

- **300 SNPs** independent (no LD). Real PGS use ~1M SNPs in LD blocks.
- **β values known exactly** — no GWAS estimation noise; no winner's curse.
- **Single population** — no ancestry portability / cross-population PGS.
- **Continuous + log-risk traits only** — no monogenic screening (PGT-M).
- **No gene editing** — Rung 2 selection only.

## References

- Karavani, Zuk, Zeevi et al. 2019, *Cell* 179:1424 — sibling-variance ceiling.
- Bulik-Sullivan et al. 2015, *Nat Genet* 47:291 — LDSC genetic correlations.
- Polderman et al. 2015, *Nat Genet* 47:702 — trait heritabilities.
- Mak et al. 2017, *Genet Epidemiol* 41:469 — polygenic-score methodology.
- Anomaly 2020, *Creating Future People* — ethics surrounding Rungs 2–5.
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "chore: README expansion with walkthrough + references"
```

---

## Post-implementation checklist

Verify before V1 done:

- [ ] Page loads with no console errors (favicon 404 OK).
- [ ] Sanity panel shows 6 ✅ on load.
- [ ] Dragging IQ weight shifts selected row; surprise panel lists ≥1 trait.
- [ ] "Harvest 15" shuffles the cohort without changing parents.
- [ ] "Resample parents" changes the top-band bar charts and the cohort.
- [ ] "Show phenotype (PGS + h² noise)" changes grid z-scores; winner may flip.
- [ ] "Ablate pleiotropy" quiets surprise callouts and re-harvests.
- [ ] `npm test` all green.
- [ ] No `innerHTML` in `src/` (`grep -rn innerHTML src/` returns zero).
