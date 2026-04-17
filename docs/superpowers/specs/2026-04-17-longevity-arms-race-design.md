# longevity-arms-race — Design Spec

**Date:** 2026-04-17
**Status:** Draft

## 1. Goal

Population-level simulator that operationalizes Williamson's competitive-dynamics argument from the Friedberg × Modern Wisdom episode: *once one group adopts polygenic selection for longevity, how long before pressure forces adoption elsewhere, and what's the lifespan gap during the transition?*

Two populations evolve in parallel over ~50 generations. **Pop A** practices Rung-2 IVF selection on longevity alleles; **Pop B** reproduces randomly. The user watches allele frequencies diverge, mean lifespan pull apart, and (under an adoption-dynamics slider) Pop B defect as pressure mounts. The single insight: the "arms race" is a predictable consequence of kinetics, not a future ethical question.

This is the natural closer to the three-project arc: `ribosome-proofreading` (molecular mechanism) → `embryo-picker` (individual decision) → this (population consequences).

## 2. Non-goals (V1)

- **Access inequality within Pop A** (haves vs. have-nots). Future project.
- **Ancestry portability** — single population, uniform HRs.
- **Gene editing** (Rungs 3+). Selection only.
- **Political-feedback modeling** (policy responses, taxation, bans). Out.
- **Non-longevity traits** — other PGS dimensions handled in `embryo-picker`.
- **Winner's curse / GWAS estimation noise.**
- **Full life-table with age-specific mortality pattern** — use Gompertz one-shot.
- **Mobile / small screens.** Desktop-first.

## 3. Tech stack

Same pattern as `ribosome-proofreading` and `embryo-picker`:

- Single `index.html`, no build step.
- Vanilla JS ES modules (`src/*.mjs`).
- Node built-in test runner (`node --test 'tests/**/*.test.mjs'`).
- SVG for plots (frequency bars, lifespan trajectory).
- Dark theme with biology-green accent. No `innerHTML`.
- Static-served via `python3 -m http.server`.

## 4. Allele set (7 loci)

Each allele is a real human variant with published hazard-ratio (HR) evidence. The allele listed below is the "effect allele"; HR applies per copy under an additive model.

| Locus | Variant | Effect allele | Pop freq (EUR) | HR (per copy) | Source |
|---|---|---|---|---|---|
| FOXO3  | rs2802292 | G   | 0.30 | 0.85 | Willcox et al. 2008 (PNAS); replicated in Centenarian studies |
| APOE   | ε4 (vs ε3) | ε4 | 0.14 | 1.40 | Deelen et al. 2014 (Hum Mol Genet); large-scale meta |
| APOE   | ε2 (vs ε3) | ε2 | 0.08 | 0.85 | Deelen et al. 2014 |
| KL     | KL-VS (F352V) | V | 0.20 | 0.90 | Arking et al. 2002; Dubal et al. 2014 |
| CETP   | I405V rs5882 | V | 0.35 | 0.92 | Barzilai et al. 2003 (JAMA) |
| TP53   | P72R rs1042522 | R | 0.50 | 1.00 | Van Heemst et al. 2005 — context-dependent; keep HR=1.00 as educational placeholder showing "null effect" anchor |
| IGF1R  | rs2229765 | A | 0.45 | 0.95 | Suh et al. 2008 (PNAS) — weak but real |

HRs are representative; V1 uses these verbatim with in-code citations. Treat as illustrative, not epidemiological ground truth.

## 5. Population model

### 5.1 Genotype representation
Each individual has a length-7 genotype vector (one entry per locus, value ∈ {0, 1, 2} counting effect alleles). Genotypes at different loci assumed independent (no LD).

### 5.2 Population initialization
`N = 10,000` individuals per population. Each locus initialized from Hardy-Weinberg with the published population frequency (allele A draws = Binomial(2, p)). Both populations start with the same random seed for frequency, different seeds for individual genotypes.

### 5.3 Generation step (Wright-Fisher with IVF-selection)
To keep population size constant at N, we use a Wright-Fisher reproduction model with embryo-level selection:

Per generation, for each of N new-generation individuals:
1. Draw two parents uniformly at random (with replacement) from the current generation — this is standard WF mating and sidesteps the "N/2 couples → N/2 offspring" demographic shrinkage.
2. The two parents produce `NUM_EMBRYOS = 15` embryos via Mendelian segregation (each allele independently transmitted with prob 0.5 per allele copy, per locus).
3. **Pop A (selected):** compute per-embryo longevity PGS = `Σ_loci log(HR_locus) · genotype_locus`; keep the embryo with *lowest* PGS (lowest total log-HR = longest expected survival under a Cox proportional-hazards reading).
4. **Pop B (random):** pick one of the 15 embryos uniformly at random.
5. The picked embryo becomes a gen-(t+1) individual.

Repeat N times → full new generation.

Note: individuals may serve as parent in multiple matings each generation. This is WF-standard and doesn't require "pair bonds." Selection happens within-sibship at the embryo level, not via parental fitness weighting.

### 5.4 Adoption dynamics
Each Pop B individual carries a persistent `isDefector` flag. A defector's offspring (across all their WF mating events) use the Pop A strategy; non-defectors' offspring use random selection.

Per generation, each non-defector flips their flag to true with probability α (the switching rate). Once defected, stays defected. Defection propagates implicitly: when a defector is picked as a parent in a WF mating event, the selection strategy for that mating event is "Pop A" (pick best embryo); otherwise "Pop B" (random).

Fraction-of-Pop-B-defected grows from 0 at gen 0 toward 1 following `1 − (1−α)^t`. User can watch this curve on the observables sparkline.

Edge cases:
- `α = 0` — no defection ever; classic two-population experiment.
- `α = 1` — Pop B instantly becomes Pop A at gen 1.
- A mating event between a defector and non-defector uses Pop A strategy (defector's preference prevails — models the "one parent insists on IVF"). Simplification for V1.

## 6. Lifespan & mortality

### 6.1 Gompertz baseline
Population mortality m(x) = m₀ · exp(γ · x) where m₀ = 1e-4 (baseline hazard at birth), γ = 0.08 (Gompertz slope). Calibrated so population median lifespan ≈ 80 years, matching modern developed world.

### 6.2 Per-individual hazard multiplier
`HR_individual = ∏_loci HR_locus ^ genotype_locus` (additive in log-HR, product on HR).

### 6.3 Expected lifespan per individual
Under proportional-hazards Gompertz, expected remaining lifespan given multiplicative hazard adjustment λ is:
`E[X | λ] = (1/γ) · [ln(γ/(λ·m₀)) − Γ_euler]` where `Γ_euler ≈ 0.5772`.

For simplicity, V1 uses the closed-form **median** (derived from setting S(x)=½ in the Gompertz survival function):
`median_lifespan(λ) = (1/γ) · ln(1 + γ·ln(2) / (λ·m₀))`

At baseline λ=1 with γ=0.08 and m₀=1e-4: `median = 12.5 · ln(1 + 555) ≈ 79.0` years. ✓

For λ=2 (doubled hazard): `median = 12.5 · ln(1 + 277) ≈ 70.3` years. The ~8.7-year shift per hazard-doubling is a textbook Gompertz prediction (`ln(2)/γ = 8.66`).

This closed form is fast, deterministic, and conveys the lifespan differential without Monte-Carlo per-individual life simulation.

### 6.4 Population mean lifespan per generation
Average `median_lifespan(λ_i)` across all N individuals in each population. Plotted as a line over generations.

## 7. UI / layout

```
┌──────────────────────────────────────────────────────────────────────────┐
│ HEADER                                                                   │
│ Longevity-Allele Arms Race — Williamson's argument, operationalized      │
├──────────────────────────────────────────────────────────────────────────┤
│ TOP BAND (~18vh): allele frequency stacked bars                          │
│ Two sub-panels — Pop A | Pop B — each showing 7 loci with                │
│ favorable-allele frequency fill. Animated across generations.            │
├──────────────────────────────────────────────────────────────────────────┤
│ MIDDLE STAGE (~45vh): lifespan trajectory                                │
│ Two lines (Pop A green, Pop B muted). x=generation, y=mean median life.  │
│ Shaded gap. Tooltip on hover shows per-generation values.                │
├──────────────────────────────────────────────────────────────────────────┤
│ BOTTOM (~30vh): controls | observables                                   │
│   controls: initial adoption rate (Pop A seed fraction), α switching     │
│             rate, generations to simulate (20–100), run button,          │
│             reset button, run-sanity button                              │
│   observables: gap at generation t₅₀, adoption fraction of Pop B over    │
│                time (sparkline), per-allele frequency table (Pop A end / │
│                Pop B end), sanity report                                 │
└──────────────────────────────────────────────────────────────────────────┘
```

### 7.1 Controls
- **Selection strength multiplier** (0 to 1). Scales the log-HR weights *used in the selection-score comparison only* — it does not alter the actual lifespan calculation (realized lifespan always uses full HRs). At 0 all embryos score equally, so selection reduces to random draw (sanity-check 9.1 asserts Pop A ≡ Pop B in this limit). At 1, selection uses full published HRs.
- **α — Pop B switching rate per generation** (0 to 0.2). Fraction of Pop B couples per generation that defect to Pop A strategy.
- **Generations** (20–100). Default 50.
- **N (population size)** — fixed at 10,000 for V1 (performance); not exposed.
- Buttons: **Run**, **Reset**, **Run sanity checks**.

### 7.2 Observables
- **Final lifespan gap** at generation `t_max`: `mean_lifespan_A − mean_lifespan_B`, in years.
- **Per-allele frequency table** — row per locus, columns: initial / Pop A end / Pop B end / Δ. Color-coded by direction.
- **Adoption sparkline** — fraction of Pop B that has switched, cumulative over time.
- **Sanity report** panel.

### 7.3 Running the sim
"Run" executes the full generational loop (no animation during compute — simulation completes in < 1s for N=10k × 50 generations). Once complete, plots populate. Animation of the generational trajectory plays back at ~500ms per generation so user can watch the divergence emerge.

## 8. Module boundaries (all `src/`)

1. **`alleles-data.mjs`** — static allele table (variant, effect allele, pop freq, HR). Pure data.
2. **`genome.mjs`** — individual genotype generation (HW draw), Mendelian segregation for offspring. Shared PRNG.
3. **`selection.mjs`** — `pickBestEmbryo(embryos, alleles)` returns the embryo with min Σ log(HR)·genotype.
4. **`lifespan.mjs`** — `hazardMultiplier(genotype, alleles)` and `medianLifespan(λ)` (Gompertz closed-form).
5. **`population.mjs`** — owns a population array; `step(population, strategy, rng)` advances one generation; tracks allele-frequency history.
6. **`adoption.mjs`** — tracks per-couple defection state; `applyAdoption(populationB, α, rng)`.
7. **`sanity-checks.mjs`** — five invariants (see §9), callable from Node tests and UI.
8. **`sim.mjs`** — orchestrator. Owns both populations, runs generational loop, emits events (`generationAdvanced`, `simComplete`).
9. **`dom-utils.mjs`** — reused `clearNode` / `el` / `svgEl`.
10. **`allele-bars.mjs`** — top-band renderer.
11. **`lifespan-plot.mjs`** — middle-stage renderer.
12. **`controls.mjs`** — sliders + buttons.
13. **`observables.mjs`** — gap, allele table, adoption sparkline, sanity report.
14. **`main.mjs`** — entry.

## 9. Sanity checks (spec §9 of the pattern)

1. **Null selection = identical populations.** With `selectionStrength = 0`, after 50 generations Pop A's mean lifespan is within ±0.3 years of Pop B's (drift-only difference).
2. **Selection-response theory.** For each favorable allele, observed Δp per generation approximates `s · p · (1−p)` within the expected CI, where `s` = selection coefficient derived from the selection-through-15-embryos differential. Verify for at least 2 alleles over 10 generations.
3. **Ratchet of favorable alleles.** In Pop A with full selection, the frequency of each protective allele monotonically (within 1-generation noise) rises across generations; frequency of APOE-ε4 monotonically falls.
4. **Full-adoption convergence.** With `α = 1` from generation 0, Pop B's mean lifespan at t=50 equals Pop A's within ±0.5 years.
5. **Mortality math.** `medianLifespan(1.0) ≈ 79.0 ± 0.1` years (baseline calibration). `medianLifespan(2.0) ≈ 70.3 ± 0.1` (hazard doubling shifts median by ~ln(2)/γ = 8.66 years, matching Gompertz theory).

## 10. References

- Willcox et al. 2008, *PNAS* 105:13987 — FOXO3 longevity.
- Deelen et al. 2014, *Hum Mol Genet* 23:4420 — APOE longevity meta.
- Arking et al. 2002, *PNAS* 99:856; Dubal et al. 2014, *Cell Reports* 7:1065 — klotho.
- Barzilai et al. 2003, *JAMA* 290:2030 — CETP in Ashkenazi centenarians.
- Suh et al. 2008, *PNAS* 105:3438 — IGF1R.
- Gompertz 1825 — mortality law.
- Friedberg × Williamson 2026 episode — Williamson's "once one group does it…" thesis.

## 11. Items to pin at implementation time

- **Gompertz m₀ and γ** — use m₀=1e-4, γ=0.08 for V1 baseline ≈ 79 years. If empirical calibration drifts during build (e.g., median lifespan ends up 70 or 90), adjust m₀ to hit ~79. Document pinned values.
- **Mating strategy** — uniform random couples per generation. Not assortative. Note in code.
- **Adoption model granularity** — per-couple Bernoulli(α) each generation. Once defected, stays defected (modeled by flag on population-B individuals; their offspring also treated as "Pop A strategy").
- **Per-generation sampling** — fresh mulberry32 rng derived from `seed + generation * 1e6` to avoid collision.
