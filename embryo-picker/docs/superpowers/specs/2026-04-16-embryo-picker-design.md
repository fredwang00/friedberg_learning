# embryo-picker — Design Spec

**Date:** 2026-04-16
**Status:** Draft

## 1. Goal

Interactive polygenic embryo-selection simulator (Rung-2 on the Friedberg/Williamson selection spectrum). The single insight: **pleiotropy is not a bug you can opt out of.** When a user re-weights selection toward one trait, embryos shift on other traits — because the underlying SNPs overlap. The app makes this emergence visible rather than asserted, by scoring each embryo from an explicit SNP-level genotype.

Secondary payoffs: the **heritability ceiling** (realized phenotype = sqrt(h²)·PGS + sqrt(1−h²)·noise; even perfect selection on genetics leaves a residual gap) and the **sibling-variance ceiling** (best of 15 is not that much better than the mean).

## 2. Non-goals (V1)

- **Ancestry / PGS portability.** Single population.
- **Winner's curse.** β values assumed known exactly — no GWAS estimation noise.
- **Linkage disequilibrium.** SNPs treated as independent.
- **Monogenic screening (PGT-M).** Additive polygenic only.
- **Gene editing (Rungs 3+).** Selection only.
- **Population-level arms-race dynamics.** That is project H1, separate.
- **Mobile / small screens.** Desktop 1280px+.

## 3. Tech stack

Same pattern as `ribosome-proofreading`:

- Single `index.html`, no build step.
- Vanilla JS as ES modules (`src/*.mjs`), imported via `<script type="module">`.
- Node built-in test runner (`node --test 'tests/**/*.test.mjs'`) for pure-logic TDD.
- SVG for heatmap grid, bar/radar profiles, variance plot.
- Static server via `python3 -m http.server` (required for ES module CORS).
- Dark mode. Biology green accent (`#4ade80`), amber for caution (`#f59e0b`), red for risk (`#f87171`).
- No `innerHTML` — all DOM via `dom-utils.mjs` helpers.

## 4. Traits

Six traits. Directions encoded in config.

| Trait              | Mean  | SD    | h²   | Direction                 |
|--------------------|-------|-------|------|---------------------------|
| IQ                 | 100   | 15    | 0.50 | higher better             |
| Height (cm)        | 170   | 10    | 0.80 | higher usually preferred  |
| Schizophrenia risk | 1%    | log   | 0.80 | lower better              |
| Depression risk    | 15%   | log   | 0.35 | lower better              |
| CHD risk (lifetime)| 35%   | log   | 0.40 | lower better              |
| Alzheimer risk     | 15%   | log   | 0.60 | lower better              |

Risk traits are log-normally distributed (liability-threshold conversion) but displayed on probability scale. PGS operates on z-scored liability; UI converts to risk percentages for display.

Realized trait (phenotype) = sqrt(h²) · z_PGS + sqrt(1−h²) · N(0,1). This is the model behind "show phenotype noise" — the gap between ranking by PGS and ranking by realized trait.

## 5. Genetic architecture

300 SNPs in a shared pool. Each SNP has:

- **MAF** (minor allele frequency) drawn from a U-shape ∝ 1/(p(1−p)) truncated to [0.05, 0.5]. Approximates the neutral Wright-Fisher site-frequency spectrum.
- **β vector** of length 6 (one per trait). Most entries zero. Per SNP, `numNonZero ~ Poisson(λ=1.5)` capped to 1–4 traits. Non-zero entries drawn from N(0, σ_β), with σ_β tuned so that Σ β² × 2·p·(1−p) across all SNPs ≈ h² for each trait (fixes total heritable variance to the configured h²).
- **Pleiotropic structure emerges** from shared non-zero entries across traits in the β matrix — it is not imposed by a correlation matrix. Calibrate by choosing which trait-pairs get preferential co-occurrence: e.g., schizophrenia–bipolar-proxy share more, IQ–educational-attainment-proxy share more, CHD–depression mildly share. Verified post-hoc against LDSC-published genetic correlations (schizo–depression ~0.4, IQ–schizo ~−0.2, etc.) — tolerance ±0.15.

SNPs are independent (no LD). Genotypes are 0/1/2 under an additive model.

### Parent genome
Each parent is a length-300 genotype vector, each SNP drawn independently from Binomial(2, MAF) — mimics drawing a random adult from the population.

### Embryo generation
For each SNP, the embryo receives one allele from each parent. With genotype g ∈ {0,1,2}, the parent transmits:
- g=0 → allele 0 with probability 1
- g=1 → allele 0 or 1 each with probability 0.5
- g=2 → allele 1 with probability 1

Sum of two transmitted alleles = embryo genotype at that SNP (0/1/2). No recombination / linkage modeling — sampling is independent per SNP.

### PGS
For each trait t, z_PGS_t(embryo) = (Σ β_{i,t} · genotype_i − μ_t) / σ_t, where μ_t and σ_t are the population mean and SD of the raw PGS, computed analytically from MAF: μ = Σ β · 2p, σ² = Σ β² · 2p(1−p).

## 6. Layout (three regions + header)

```
┌────────────────────────────────────────────────────────────────────────┐
│ HEADER                                                                 │
│ Polygenic Embryo Selection — pleiotropy you can't opt out of           │
├────────────────────────────────────────────────────────────────────────┤
│ TOP BAND (parents + harvest)                                           │
│ [ Parent A profile ] [ Parent B profile ] [Resample] [Harvest 15]      │
├────────────────────────────────────────────────────────────────────────┤
│ MIDDLE STAGE (embryo grid)                                             │
│   IQ  Ht  Sz  Dp  CHD Alz                                              │
│ 1 ███ ░░░ ▓▓▓ ...     ← rows = embryos, columns = traits               │
│ 2 ...                                                                   │
│ ...                                                                     │
│ 15                                                                      │
│              (selected embryo's row glows accent)                       │
├────────────────────────────────────────────────────────────────────────┤
│ BOTTOM: controls (weights, toggles, buttons)  |  observables           │
└────────────────────────────────────────────────────────────────────────┘
```

### Controls
- **6 weight sliders**, one per trait. Range −3 to +3 (linear). Zero = ignore. The selection score for an embryo is `Σ w_i · sign(direction_i) · z_i`, so "lower better" traits have their z-score negated before weighting. User-visible sliders therefore always map positive-right = "prefer favorable outcome," regardless of trait direction. Weights are linear coefficients; no sum-to-one normalization.
- **Toggle: show phenotype noise.** When on, the grid displays realized-phenotype z-scores (PGS·sqrt(h²) + noise·sqrt(1−h²)) instead of raw PGS z-scores. The winner may change, exposing the heritability ceiling.
- **Toggle: ablate pleiotropy.** Re-runs with a β matrix where each SNP keeps only its largest-magnitude non-zero entry (forces one SNP → one trait). Correlation structure collapses. Counterfactual demo.
- **Buttons:** Harvest 15 (resample embryos from the same parents, new seed). Resample parents (new parental genomes). Run sanity checks.

### Observables
- **Selected embryo detail.** Six traits with z-score, realized phenotype (if noise toggle on), and percentile-in-population (computed against the 10k-individual simulated reference cohort, cached on session start).
- **Pleiotropy surprise callouts.** Fires after any weight change: "Raising IQ weight by +2 shifted selected embryo's schizophrenia z from −0.4 to +0.1. Three SNPs carry effects on both (SNP 47, SNP 112, SNP 203)." Clickable to highlight those SNPs in an expanded view.
- **Sibling-vs-population variance plot.** For the currently selected trait (or aggregate score), shows: population SD (from a 10k-individual simulated reference), sibling SD (empirical, from repeated 15-embryo harvests from these parents). Ratio typically ~1/√2 — the Galton ceiling.
- **Live ranking.** Top-3 embryos under current weights, shown as compact cards.

## 7. Module boundaries (all in `src/`)

1. **`trait-config.mjs`** — static trait definitions (means, SDs, h², direction). No logic.
2. **`genome.mjs`** — SNP pool generation (MAF, β matrix), parent generation, embryo segregation, PGS computation. Pure, fully unit-tested.
3. **`traits.mjs`** — z-score ↔ phenotype conversion, risk-scale display.
4. **`pleiotropy.mjs`** — genetic correlation matrix from β·MAF; detect "surprise" shifts; find shared SNPs between a trait pair.
5. **`sanity-checks.mjs`** — five invariants below, callable from Node tests and UI.
6. **`sim.mjs`** — orchestrator; owns parents, current embryo cohort, weights; emits events. No DOM.
7. **`dom-utils.mjs`** — `clearNode`, `el`, `svgEl` (same as ribosome repo).
8. **`parents.mjs`** — top-band renderer (two parent profile cards + action buttons).
9. **`grid.mjs`** — middle-stage heatmap grid renderer.
10. **`controls.mjs`** — bottom controls: weight sliders + toggles + buttons.
11. **`observables.mjs`** — bottom observables: detail panel, surprise callouts, variance plot, ranking.
12. **`main.mjs`** — entry. Wires everything.

## 8. Data flow

```
controls / parents / grid actions → sim.setWeights / sim.harvest / sim.resample
   → genome module recomputes
   → sim emits events:
      • cohortChanged      → grid, observables (ranking, variance)
      • weightsChanged     → grid (selection highlight), observables (surprise callout)
      • parentsChanged     → parents renderer, and implicitly triggers new harvest
      • configChanged      → observables (noise toggle, ablation toggle)
```

Shared PRNG seed per "session"; seed is user-visible (small text) so results can be reproduced. Re-harvests advance the seed deterministically.

## 9. Testing / invariants (sanity checks)

Both as Node test-runner tests and as a "Run sanity checks" button in the UI (same pattern as ribosome).

1. **Mendelian segregation.** For 1000 simulated embryos from a fixed parental pair, every embryo genotype g at every SNP satisfies `g = a_A + a_B` where a_A ∈ {allele from parent A} and a_B ∈ {allele from parent B}; equivalently, g must lie in the set of possible Mendelian outcomes given the two parent genotypes.
2. **PGS arithmetic.** For a freshly generated embryo, the stored PGS vector equals β·genotype recomputed independently.
3. **Heritability ceiling.** Population-level PGS variance after z-scoring equals 1.0 within CI over 10k simulated individuals. Realized-trait variance with phenotype noise toggled on equals 1.0 within CI (not more).
4. **Pleiotropic correlation matches theory.** For any two traits (A,B), Pearson correlation of PGS_A and PGS_B across 10k simulated individuals equals Σ 2·p·(1−p)·β_{A}·β_{B} / (σ_A·σ_B) within ±0.02.
5. **Pleiotropy ablation collapses correlations.** After the ablation toggle, all pairwise correlations are ≤ 0.05 in magnitude.
6. **Sibling variance ≈ half population variance.** Within a sibship of 15, the empirical variance of each trait's PGS averaged over 1000 sibships equals ~0.5 of population PGS variance (basic quantitative-genetics: σ²_sibling = ½·σ²_parental_transmission).

## 10. References

- Mak, Groot-Kormelink, Jostins et al. 2017. "Polygenic scores via penalized regression on summary statistics." *Genet Epidemiol* 41:469.
- Bulik-Sullivan et al. 2015. "LD Score regression distinguishes confounding from polygenicity in genome-wide association studies." *Nat Genet* 47:291 — source of published genetic correlations used for calibration.
- Turley et al. 2018. "Multi-trait analysis of genome-wide association summary statistics using MTAG." *Nat Genet* 50:229 — trait-pair sharing patterns.
- Karavani, Zuk, Zeevi et al. 2019. "Screening human embryos for polygenic traits has limited utility." *Cell* 179:1424 — the sibling-variance ceiling argument, empirical bounds.
- Polderman et al. 2015. "Meta-analysis of the heritability of human traits based on fifty years of twin studies." *Nat Genet* 47:702 — h² values.

## 11. Items to pin at implementation time

- **σ_β calibration.** Solve σ_β numerically so Σ β² · 2p(1−p) matches the configured h² for each trait. Pin the numerical method.
- **Trait-pair co-occurrence matrix for SNP β generation.** Choose explicit per-trait-pair "sharing boost" multipliers so calibrated genetic correlations fall in target ranges: schizo–depression +0.4, IQ–schizo −0.2, height–CHD −0.15, IQ–height near 0, Alz–depression +0.15, CHD–Alz +0.2. Tunable parameters during implementation.
- **Population reference simulation size.** 10k individuals for variance/correlation estimates; confirm this doesn't blow the browser's memory or slow sanity checks past ~2s.
- **Z→risk display formula** for the three disease traits. Standard liability-threshold model: P(case) = Φ(z − threshold) where threshold is set so that baseline probability equals the population prevalence.
