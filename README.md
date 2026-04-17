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
