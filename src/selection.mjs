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
