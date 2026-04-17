// genome.mjs — HW individual draw, Mendelian transmission for offspring.

export function makeIndividual(alleles, rng) {
  const g = new Array(alleles.length);
  for (let i = 0; i < alleles.length; i++) {
    const p = alleles[i].freq;
    const a1 = rng() < p ? 1 : 0;
    const a2 = rng() < p ? 1 : 0;
    g[i] = a1 + a2;
  }
  return g;
}

/** Transmit one of two alleles from a parent genotype g ∈ {0,1,2}.
 *  g=0 → always 0; g=2 → always 1; g=1 → 50/50. */
export function transmitOne(g, rng) {
  if (g === 0) return 0;
  if (g === 2) return 1;
  return rng() < 0.5 ? 0 : 1;
}

/** Mendelian offspring: embryo inherits one allele per parent per locus. */
export function makeEmbryo(parentA, parentB, rng) {
  const g = new Array(parentA.length);
  for (let i = 0; i < parentA.length; i++) {
    g[i] = transmitOne(parentA[i], rng) + transmitOne(parentB[i], rng);
  }
  return g;
}
