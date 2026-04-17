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

Modules load via `<script type="module">`, which requires serving over
http (not `file://`). Any static server works — the npm script uses the
Python one for zero setup.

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

## Simplifications

- tRNA anticodons are encoded with inosine-wobble support (`I` at anticodon
  position 34 pairs with codon-position-3 A/C/U). Ile2 is faked with anticodon
  `TAT` since our model doesn't encode lysidine modification. Net effect:
  cognate coverage for all 61 sense codons without modeling the full panoply
  of tRNA modifications.
- Rate constants are representative values from Gromadski & Rodnina 2004 and
  Johansson et al. 2008, not copied verbatim from a single table — they
  reproduce the qualitative speed-fidelity trade-off but numbers should not
  be taken as gospel.
- Non-cognate tRNAs use the same kinetic parameters as near-cognate at C1/C2
  (they're typically rejected at C1 so the C2 parameters rarely matter).

## References

- Gromadski & Rodnina 2004, *Mol. Cell* 13:191 — rate constants.
- Johansson, Lovmar, Ehrenberg 2008, *PNAS* 105:13159 — in vivo speed/error.
- Hopfield 1974, *PNAS* 71:4135 — kinetic proofreading foundations.
- Ninio 1975, *Biochimie* 57:587 — independent kinetic amplification.
- dos Reis, Savva, Wernisch 2004, *NAR* 32:5036 — tRNA abundances.
