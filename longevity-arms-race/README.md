# longevity-arms-race

Population-level simulator showing how polygenic selection for longevity
alleles creates divergent lifespan trajectories between two populations,
and how adoption dynamics produce the "arms race" Williamson describes in
the Friedberg × Modern Wisdom episode.

Natural closer to a three-project arc: [ribosome-proofreading](../ribosome-proofreading)
(molecular mechanism) → [embryo-picker](../embryo-picker) (individual decision)
→ this (population consequences).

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
   (cumulative over generations).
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
