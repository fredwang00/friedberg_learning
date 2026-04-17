# Friedberg × Modern Wisdom — Learning Playgrounds

Three interactive single-file HTML visualizers exploring ideas from David
Friedberg's April 2026 appearance on *Modern Wisdom* with Chris Williamson.
Each app zooms in at a different scale of the same thread — selection on
biology:

| Scale | App | Pitch |
|---|---|---|
| Molecular (~10⁻⁹ m, ~10⁻³ s) | [`ribosome-proofreading`](./ribosome-proofreading/) | Kinetic proofreading at the bacterial ribosome. Gillespie simulator of Rodnina's two-checkpoint scheme. Tune f₁/f₂, apply streptomycin/kirromycin, ablate checkpoint 2, watch the speed-vs-fidelity Pareto frontier emerge. Six sanity invariants. |
| Clinical (~1 embryo, ~1 decision) | [`embryo-picker`](./embryo-picker/) | Polygenic embryo selection with pleiotropy you can't opt out of. 300-SNP synthetic genome, 15-embryo Mendelian cohort, weight sliders across IQ / height / schizophrenia / depression / CHD / Alzheimer. Watch the winner flip and see the surprise callouts. |
| Civilizational (~10⁴ individuals, ~10¹ generations) | [`longevity-arms-race`](./longevity-arms-race/) | Williamson's competitive-dynamics argument, operationalized. Two populations, 7 real longevity alleles (FOXO3, APOE ε2/ε4, klotho, CETP, TP53, IGF1R), 50 Wright-Fisher generations. Drag the α switching rate and watch Pop B defect. |

## Run all three

```bash
cd ~/code/active/friedberg_learning   # or wherever you cloned this
python3 -m http.server 8000
# open http://localhost:8000/
```

The landing page (`index.html`) links into each app. Relative paths work
because each sub-project is self-contained.

## Tests

Each sub-project ships pure-logic tests runnable via Node's built-in test
runner:

```bash
cd ribosome-proofreading && npm test
cd embryo-picker && npm test
cd longevity-arms-race && npm test
```

~80 unit tests across the three projects, all green.

## Design choices shared across all three

- **Single `index.html` + ES modules.** No build step, no bundler. Static
  files served over HTTP.
- **Node's built-in test runner** for the pure-logic core. No Jest/Vitest.
- **No `innerHTML`.** All DOM construction via `dom-utils.mjs` helpers
  (`clearNode`, `el`, `svgEl`) to keep XSS-shaped patterns out by default.
- **Sanity-invariant panel** in each app — a small set of physically/
  mathematically motivated checks that run on page load and print a ✅/❌
  report. Catches rate-constant typos, algebraic errors, parameter drift.
- **Real published numbers** where available. Rate constants (Gromadski &
  Rodnina 2004), trait heritabilities (Polderman et al. 2015), longevity
  hazard ratios (Willcox/Deelen/Barzilai), LDSC genetic correlations
  (Bulik-Sullivan et al. 2015). Citations inline in the data modules.
- **Dark theme, biology-green accent** across all three.

## Repository layout

```
friedberg_learning/
├── index.html                    # Landing page linking to the three apps
├── README.md                     # this file
├── ribosome-proofreading/        # each app is a self-contained sub-project
├── embryo-picker/                # with its own README, spec, plan,
├── longevity-arms-race/          # src/, tests/, package.json
└── screenshots/                  # rendered-output snapshots for reference
```

The three sub-projects were developed as independent git repositories and
imported here via `git subtree`, so each sub-project's commit history is
preserved as ancestors of this repo's `main`.

## Per-project specs & plans

Each sub-project contains its own design spec and implementation plan under
`docs/superpowers/`. These document the scope, sanity invariants, and the
bugs caught during review passes.

- `ribosome-proofreading/docs/superpowers/specs/2026-04-16-ribosome-proofreading-design.md`
- `embryo-picker/docs/superpowers/specs/2026-04-16-embryo-picker-design.md`
- `longevity-arms-race/docs/superpowers/specs/2026-04-17-longevity-arms-race-design.md`

## Source material

David Friedberg on *Modern Wisdom* with Chris Williamson, April 2026.
The episode touches on epigenetic reprogramming, polyploidy and seed
economics, brain-machine interfaces, polygenic embryo selection, and
germline editing — this repo picks three threads that decompose into
interactive, testable simulations.
