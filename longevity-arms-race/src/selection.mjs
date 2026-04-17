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

/** Pick an embryo by index under a Bernoulli-mixture selection model.
 *  selectionStrength ∈ [0,1] is the probability that this mating event uses
 *  best-PGS selection; otherwise we pick a uniformly random embryo.
 *    strength = 1  → always pick best
 *    strength = 0  → always uniform random
 *    strength = s  → s·(pick best) + (1−s)·(pick random)
 *  This gives smooth, interpretable behavior as the slider moves. Earlier
 *  implementation scaled PGS by strength, which left ordering unchanged and
 *  made the slider effectively binary (0 vs >0). */
export function pickBestEmbryo(embryos, alleles, selectionStrength, rng) {
  // rng() ∈ [0, 1). At strength=0, rng() >= 0 is always true → always random.
  // At strength=1, rng() >= 1 is never true → always best.
  if (rng() >= selectionStrength) {
    return Math.floor(rng() * embryos.length);
  }
  let bestIdx = 0, bestPgs = Infinity;
  for (let i = 0; i < embryos.length; i++) {
    const pgs = computePgs(embryos[i], alleles);
    if (pgs < bestPgs) { bestPgs = pgs; bestIdx = i; }
  }
  return bestIdx;
}

export function pickRandomEmbryo(embryos, rng) {
  return Math.floor(rng() * embryos.length);
}
