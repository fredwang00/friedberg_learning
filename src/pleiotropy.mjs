// pleiotropy.mjs — genetic correlation from β matrix; shared SNPs; surprise detection.

import { TRAITS } from './trait-config.mjs';

/** Pearson genetic correlation between PGS_a and PGS_b across the population,
 *  computed analytically from β·MAF:
 *    cov(a,b) = Σ 2p(1−p) · β_{i,a} · β_{i,b}
 *    var(t)   = Σ 2p(1−p) · β_{i,t}²
 *  This exactly matches the Monte-Carlo correlation of PGS under the
 *  independent-SNPs additive model. */
export function geneticCorrelation(pool) {
  const T = TRAITS.length;
  const cov = Array.from({ length: T }, () => new Array(T).fill(0));
  for (const snp of pool) {
    const w = 2 * snp.maf * (1 - snp.maf);
    for (let a = 0; a < T; a++) {
      if (snp.beta[a] === 0) continue;
      for (let b = 0; b < T; b++) {
        if (snp.beta[b] === 0) continue;
        cov[a][b] += w * snp.beta[a] * snp.beta[b];
      }
    }
  }
  const sds = new Array(T);
  for (let t = 0; t < T; t++) sds[t] = Math.sqrt(cov[t][t]);
  const corr = Array.from({ length: T }, () => new Array(T).fill(0));
  for (let a = 0; a < T; a++) {
    for (let b = 0; b < T; b++) {
      corr[a][b] = cov[a][b] / (sds[a] * sds[b]);
    }
  }
  return corr;
}

/** SNP indices with non-zero β for BOTH traits. */
export function sharedSnps(pool, traitIdxA, traitIdxB) {
  const idxs = [];
  for (let i = 0; i < pool.length; i++) {
    if (pool[i].beta[traitIdxA] !== 0 && pool[i].beta[traitIdxB] !== 0) idxs.push(i);
  }
  return idxs;
}

/** Flag traits whose z-score changed substantially after a selection-weight change,
 *  excluding traits whose weight was the deliberate lever. */
export function detectSurprise(beforeZ, afterZ, weightsChanged, threshold = 0.25) {
  const changedKeys = Object.keys(weightsChanged);
  const surprises = [];
  for (let i = 0; i < TRAITS.length; i++) {
    const delta = afterZ[i] - beforeZ[i];
    if (changedKeys.includes(TRAITS[i].key)) continue;
    if (Math.abs(delta) < threshold) continue;
    surprises.push({
      key: TRAITS[i].key,
      label: TRAITS[i].label,
      before: beforeZ[i],
      after: afterZ[i],
      delta,
    });
  }
  return surprises.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
}
