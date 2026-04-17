// population.mjs — Wright-Fisher generation step with within-sibship selection.

import { makeIndividual, makeEmbryo } from './genome.mjs';
import { pickBestEmbryo, pickRandomEmbryo } from './selection.mjs';

export function makePopulation(n, alleles, rng) {
  const pop = new Array(n);
  for (let i = 0; i < n; i++) pop[i] = makeIndividual(alleles, rng);
  return pop;
}

/** Per-locus allele frequency across the population. */
export function alleleFrequencies(pop, alleles) {
  const out = new Array(alleles.length).fill(0);
  for (const g of pop) for (let i = 0; i < g.length; i++) out[i] += g[i];
  const denom = 2 * pop.length;
  return out.map(v => v / denom);
}

/** Advance one generation via Wright-Fisher with embryo-level selection.
 *  strategy: function (parentAIdx, parentBIdx) → 'select' | 'random'
 *  numEmbryos: 15 by default.
 *  selectionStrength: scales selection score (0 = random tiebreak to idx 0). */
export function stepGeneration(pop, alleles, { strategy, numEmbryos = 15, selectionStrength = 1.0, rng }) {
  const N = pop.length;
  const next = new Array(N);
  for (let i = 0; i < N; i++) {
    const parentAIdx = Math.floor(rng() * N);
    const parentBIdx = Math.floor(rng() * N);
    const parentA = pop[parentAIdx];
    const parentB = pop[parentBIdx];
    const embryos = new Array(numEmbryos);
    for (let e = 0; e < numEmbryos; e++) {
      embryos[e] = makeEmbryo(parentA, parentB, rng);
    }
    const mode = strategy(parentAIdx, parentBIdx);
    const pick = mode === 'select'
      ? pickBestEmbryo(embryos, alleles, selectionStrength, rng)
      : pickRandomEmbryo(embryos, rng);
    next[i] = embryos[pick];
  }
  return next;
}
