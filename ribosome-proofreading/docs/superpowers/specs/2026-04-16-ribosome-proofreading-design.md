# ribosome-proofreading — Design Spec

**Date:** 2026-04-16
**Status:** Draft

## 1. Goal

A single-file HTML/JS interactive explorer of kinetic proofreading at the bacterial ribosome. The primary insight the app delivers: kinetic proofreading's two-checkpoint structure produces *multiplicative* discrimination (1/(f₁·f₂)), not additive, and that multiplicative gain is paid for in GTP hydrolysis — a cost that falls out of the physics rather than from any designer's intent.

A running assembly-line animation of a real E. coli mRNA being translated serves as the narrative spine; the kinetic state machine for each decoding event is the primary visual stage.

## 2. Non-goals (V1)

- Eukaryotic translation (eEF1A, Kozak, cap, NMD, uORFs).
- Polysomes.
- Cotranslational protein folding.
- Ribosome collisions / rescue pathways.
- PDB structural rendering.
- Mobile / small-screen layouts. Desktop 1280px+ only.
- Initiation, termination, release factors. Elongation only.

## 3. Technical stack

- Single `index.html`. No build step.
- Vanilla JS, no runtime dependencies.
- Canvas for the state-machine stage (high particle counts, smooth animation).
- SVG for the assembly-line band and the Pareto plot (easier text labels, codon grid).
- Dark mode: bg `#0a0a0f`, text primary `#e8e8ec`, biology accent `#4ade80`.

## 4. Kinetic model

### 4.1 State graph (simplified Rodnina scheme)

```
                    [C0: empty A-site]
                    /        |        \
   k_bind × [T_cog]/  k_bind × [T_near] \ k_bind × [T_non]
                  /          |           \
          [C1_cog]       [C1_near]      [C1_non]
              │               │              │
     k_reject_1 /              │ k_reject_1  │ k_reject_1
      k_forward_1              │ k_forward_1 │ (dominates;
              │               │              │  near-always rejects)
              ▼               ▼              ▼
          [C2_cog]       [C2_near]      [C2_non]
              │               │
     k_reject_2 /              │ k_reject_2
       k_accomm              │ k_accomm
              │               │
              ▼               ▼
          [Accepted]    [Accepted/misincorporation]
```

C0 has **three parallel outgoing Gillespie transitions** — one per tRNA class — with rates k_bind × [T_class]. The sampler picks which class arrived. Rejection at either checkpoint returns to C0, where the competition re-runs.

Three tRNA classes compete per codon:

- **Cognate** (Watson-Crick at positions 1,2 + wobble at 3): high k_forward, low k_reject at both checkpoints.
- **Near-cognate** (exactly one mismatch at position 1 or 2): intermediate rates; where discrimination actually lives.
- **Non-cognate** (≥2 mismatches, or a hard mismatch at position 3): k_reject_1 dominates; near-always rejected at first checkpoint.

### 4.2 Rate constants

Source: Gromadski & Rodnina 2004 (*Molecular Cell*); Johansson, Lovmar, Ehrenberg 2008 (*PNAS*).

| Transition     | Cognate (s⁻¹) | Near-cognate (s⁻¹) |
| -------------- | ------------- | ------------------ |
| k_forward_1    | ~260          | ~0.4               |
| k_reject_1     | ~0.2          | ~8                 |
| k_accommodate  | ~8            | ~0.1               |
| k_reject_2     | ~0.5          | ~60                |

Predicted f₁ ≈ 3000×, f₂ ≈ 100×, combined discrimination ~10⁵. Observed in vivo error rate ~10⁻³–10⁻⁴ (remainder lost to thermal noise and non-Watson-Crick effects not in the kinetic graph).

### 4.3 Data files (all inlined as JS constants)

- `RATE_CONSTANTS` — the table above, with paper citations in comments.
- `TRNA_ABUNDANCES` — 43 E. coli tRNAs, copies per cell, from dos Reis, Savva, Wernisch 2004 (NAR).
- `CODON_TABLE` — standard bacterial codon → amino acid + cognate tRNA assignment.
- `DEFAULT_MRNA` — first ~30 codons of E. coli *dhfr* (dihydrofolate reductase) ORF.
- `TRNA_CLASS_MATRIX` — precomputed 64×43 classification: for each (codon, tRNA) pair, one of {cognate, near-cognate, non-cognate} by the rule in §4.1. Per-codon effective concentrations [T_cognate], [T_near], [T_non] are then simply the abundance sums within each class. Simplification: we lump per-tRNA variation (e.g., canonical vs. G-U wobble pairs) into a class-averaged rate constant — intentional, called out here.
- `ANTIBIOTIC_EFFECTS` — streptomycin, kirromycin, hygromycin rate perturbations:
  - **Streptomycin:** lowers k_reject_1 for near-cognate by ~10×.
  - **Kirromycin:** drives k_accommodate → 0, traps in C2.
  - **Hygromycin:** blocks translocation post-accept (freezes ribosome after one successful decoding).

### 4.4 Gillespie sampler

Per step:

1. Compute total rate λ = Σ rates of transitions available from current state.
2. Draw τ ~ Exp(1/λ) as dwell time at the current state.
3. Advance sim-time by τ.
4. Pick next transition with probability rᵢ/λ.

In stream mode: τ controls how long the particle *sits stationary* at the current state. Visual traversal between states uses a fixed duration (~200 ms × speedFactor) — decoupled from τ so the animation never teleports (when τ is tiny) or crawls (when τ is huge). In batch mode: skip rendering entirely, accumulate statistics.

## 5. UI architecture

### 5.1 Layout — stacked, "B primary, A spine"

- **Top band, ~15% viewport height:** assembly-line SVG. Ribosome sprite on mRNA, ratcheting codon-by-codon. Growing polypeptide chain accumulates to the right. Acts as narrative context + shared clock display.
- **Middle, ~60% viewport height:** state-machine Canvas. The main visual stage. Node-and-edge graph with animated ternary-complex particles flowing through the two checkpoints. Current codon's cognate/near/non-cognate class color-codes the particles.
- **Bottom, ~25% viewport height:** controls row + observables row, always visible.

Both renderers interpolate against a shared simulation clock owned by `sim`.

### 5.2 Module boundaries

Single file, but mentally partitioned. Each unit has one job and clear inputs/outputs.

1. **`kinetics`** — pure core, no DOM.
   - API: `step(state) → {newState, dt, event}`; `runBatch(n, config) → {errors, gtpCount, totalTime, eventLog}`.
   - Unit-testable. Runs sanity checks on page load.

2. **`mrna`** — sequence + codon iterator.
   - API: `codonAt(i)`, `cognateTrna(codon)`, `parseFasta(text)`.

3. **`sim`** — orchestrator. Owns the shared monotonic sim-time clock.
   - Two modes: `stream` (real-time animation) and `batch` (fast statistics).
   - Event emitter: `onDecodingEvent`, `onCodonAccepted`, `onBatchComplete`.
   - API: `start()`, `pause()`, `setMode()`, `setConfig()`.

4. **`assembly-line`** — top-band SVG renderer. Subscribes to `onCodonAccepted`.

5. **`state-machine`** — middle-stage Canvas renderer. Subscribes to `onDecodingEvent`.

6. **`controls`** — DOM inputs row. Emits config changes to `sim`.

7. **`observables`** — bottom-row stats displays. Owns the `config → results` map that backs the Pareto scatter.

### 5.3 Data flow

```
controls → sim.setConfig() → kinetics samples → sim emits events
                                                    ├→ assembly-line
                                                    ├→ state-machine
                                                    └→ observables
```

Shared sim-time: `sim` owns a monotonic counter, incremented by τ per Gillespie step. In stream mode, `requestAnimationFrame` advances sim-time ∝ real time × `speedFactor`. In batch mode, sim-time advances as fast as the sampler runs, bounded by a ~5 ms per-frame budget for page responsiveness. Renderers interpolate against sim-time, so ribbon and state machine stay in sync automatically.

## 6. Controls

**Sliders:**

- f₁ discrimination factor — log scale, 1× to 10⁴×. Default = wild-type.
- f₂ discrimination factor — log scale, 1× to 10⁴×. Default = wild-type.
- [T] ternary-complex concentration — log scale, 0.1× to 10× of baseline ~70 μM.
- Temperature — absolute. Scales ΔG-based discrimination.
- Animation speed — log scale, 1× to 10,000× slowed. Default = 40× (one codon per ~2 s wall time).

**Dropdowns:**

- Antibiotic: none | streptomycin | kirromycin | hygromycin.
- mRNA: *dhfr* (default) | paste your own (textarea popup).
- Experiment preset: wild-type | no proofreading | streptomycin | kirromycin | Hopfield extreme | thermal limit.

**Toggles:**

- Ablate checkpoint 2 (k_reject_2 → 0 for all tRNA classes).
- Mode: stream vs batch.
- Run sanity checks (button; hard-fails with console log if invariants break).

## 7. Observables

Always visible at bottom.

- **Running error counter:** misincorporations per accepted codon, Wilson 95% CI. Resets on config change.
- **GTP tax:** mean GTPs hydrolyzed per accepted amino acid. Baseline ~1.0; proofreading rejections drive it up.
- **Decoding-time histogram:** log-scale, two overlaid distributions (cognate vs near-cognate residence times). Updates live.
- **Pareto scatter (centerpiece of batch mode):** x = mean speed (aa/s), y = error rate (log). Every batch run drops a persistent dot tagged with its config. Three visual styles distinguish f-slider exploration runs vs antibiotic runs vs ablation runs. Persists across page reloads via `localStorage`.
- **Event breakdown pie:** % rejected at checkpoint 1 / checkpoint 2 / accepted, for current config.

Batch size default: 10,000 codons per run (~1–2 s wall). Configurable 100 to 100,000.

## 8. Testing / sanity checks

Runs automatically on page load (console log; hard-fails in dev mode). Also user-runnable via "Run sanity check" button.

- **Checkpoint ablation.** With k_reject_2 → 0, observed error ≈ ([T_near]/[T_cog]) / f₁ within 95% CI over 50k codons.
- **Multiplicativity.** With both checkpoints, log(observed error) ≈ log([T_near]/[T_cog]) − log(f₁) − log(f₂) within CI. (Concentration ratio term is essential — see §4.1.)
- **Irreversibility of GTP hydrolysis.** Confirm the C1 → C2 transition is treated as one-way in the sampler (no reverse rate). Proofreading requires broken detailed balance at this step.
- **Proportional scaling of fidelity with concentration ratio.** At fixed f₁, f₂, observed error scales linearly with [T_near]/[T_cog] (doubling the ratio doubles the error).
- **Speed scales with total [T], fidelity does not.** Doubling all [T_class] uniformly doubles accepted-codon rate; error rate unchanged within CI.
- **GTP accounting.** Σ(GTPs hydrolyzed) = accepted-codon count + checkpoint-2 rejection count. Zero tolerance — no accounting leaks.

## 9. References

- Gromadski KB, Rodnina MV (2004). "Kinetic determinants of high-fidelity tRNA discrimination on the ribosome." *Molecular Cell* 13(2):191–200.
- Johansson M, Lovmar M, Ehrenberg M (2008). "Rate and accuracy of bacterial protein synthesis revisited." *PNAS* 105:13159–13164.
- Pape T, Wintermeyer W, Rodnina MV (1998). "Complete kinetic mechanism of elongation factor Tu-dependent binding of aa-tRNA to the A site of the E. coli ribosome." *EMBO J* 17:7490–7497.
- Hopfield JJ (1974). "Kinetic proofreading: a new mechanism for reducing errors in biosynthetic processes requiring high specificity." *PNAS* 71:4135–4139.
- Ninio J (1975). "Kinetic amplification of enzyme discrimination." *Biochimie* 57:587–595.
- dos Reis M, Savva R, Wernisch L (2004). "Solving the riddle of codon usage preferences: a test for translational selection." *Nucleic Acids Research* 32:5036–5044.

## 10. Items to pin at implementation time

- **Rate constants.** Values in §4.2 are representative / from memory. At implementation time, pull the exact numbers from Gromadski & Rodnina 2004 Table 1 and Johansson et al. 2008, verify f₁·f₂ reconstructs from them, and confirm predicted error rate falls in 10⁻³–10⁻⁴.
- **f₁, f₂ slider semantics.** The sliders scale the near-cognate k_reject_i **directly**, leaving both cognate rates and near-cognate forward rates fixed. No compensating change to forward rates — kinetic proofreading requires broken detailed balance across the GTP hydrolysis step, so there is nothing thermodynamic to "preserve" along the forward pathway. f_i is a pure kinetic ratio, not a ΔG.
- **Antibiotic rate perturbations.** Cite specific primary papers for streptomycin (likely Gromadski & Rodnina 2004 extension), kirromycin (Pape et al. 1998), hygromycin.
- **Temperature → rate mapping.** ΔG-to-rate conversion function (Eyring or empirical Arrhenius). Pin reference temperature and activation energies.
- **Cognate/near/non-cognate classification.** Precompute the 64 codons × 43 tRNAs = 2752-pair classification table (trivially small), rather than computing on the fly.
