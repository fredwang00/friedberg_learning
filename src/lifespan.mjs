// lifespan.mjs — Gompertz mortality closed-form.
// m(x) = m0 · exp(γ · x). Per-individual HR multiplier from genotype.

export const GOMPERTZ = {
  m0: 1e-4,      // baseline hazard at x=0
  gamma: 0.08,   // slope; calibrated so median lifespan at HR=1 ≈ 79 years
};

/** Product of HR^genotype across loci. */
export function hazardMultiplier(genotype, alleles) {
  let lambda = 1;
  for (let i = 0; i < alleles.length; i++) {
    const g = genotype[i];
    if (g === 0) continue;
    lambda *= Math.pow(alleles[i].hr, g);
  }
  return lambda;
}

/** Median lifespan under proportional-hazards Gompertz with multiplier λ.
 *  Derived from S(x) = 0.5 ⇒ x = (1/γ)·ln(1 + γ·ln(2)/(λ·m0)). */
export function medianLifespan(lambda) {
  const { m0, gamma } = GOMPERTZ;
  return (1 / gamma) * Math.log(1 + (gamma * Math.log(2)) / (lambda * m0));
}
