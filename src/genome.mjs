// genome.mjs — SNP pool, parent genome, Mendelian embryo segregation, PGS.

import { TRAITS, SHARING_BOOST, SIGN_ALIGNMENT, pairKey } from './trait-config.mjs';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normal draw via Box-Muller. */
function gauss(rng) {
  const u = Math.max(rng(), 1e-12);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** MAF drawn ∝ 1/(p(1−p)) truncated to [0.05, 0.5] via rejection sampling. */
function drawMaf(rng) {
  for (let i = 0; i < 100; i++) {
    const p = 0.05 + rng() * 0.45;
    const w = 1 / (p * (1 - p));
    const wMax = 1 / (0.05 * 0.95);
    if (rng() < w / wMax) return p;
  }
  return 0.25;
}

/** Pick K distinct traits for a SNP, biased by sharing-boost. */
function pickTraits(rng, K) {
  const n = TRAITS.length;
  const keys = TRAITS.map(t => t.key);
  const first = Math.floor(rng() * n);
  const chosen = [first];
  while (chosen.length < K) {
    const weights = new Array(n).fill(0);
    let total = 0;
    for (let i = 0; i < n; i++) {
      if (chosen.includes(i)) continue;
      let w = 1;
      for (const c of chosen) {
        const b = SHARING_BOOST[pairKey(keys[c], keys[i])] ?? 1;
        if (b > w) w = b;
      }
      weights[i] = w;
      total += w;
    }
    let u = rng() * total;
    let pick = -1;
    for (let i = 0; i < n; i++) {
      if (weights[i] === 0) continue;
      u -= weights[i];
      if (u <= 0) { pick = i; break; }
    }
    if (pick === -1) pick = weights.findIndex(w => w > 0); // numerical safety
    chosen.push(pick);
  }
  return chosen;
}

export function generateSnpPool({ numSnps = 300, rng }) {
  const keys = TRAITS.map(t => t.key);
  const pool = new Array(numSnps);

  for (let i = 0; i < numSnps; i++) {
    const maf = drawMaf(rng);
    let K = 1;
    while (K < 4 && rng() < 0.55) K++;
    const traitIdx = pickTraits(rng, K);
    const beta = new Array(TRAITS.length).fill(0);
    const anchor = traitIdx[0];
    const anchorSign = rng() < 0.5 ? -1 : 1;
    beta[anchor] = anchorSign * Math.abs(gauss(rng));
    for (let k = 1; k < traitIdx.length; k++) {
      const t = traitIdx[k];
      const align = SIGN_ALIGNMENT[pairKey(keys[anchor], keys[t])] ?? 0;
      let sign;
      if (align === 1)       sign = anchorSign;
      else if (align === -1) sign = -anchorSign;
      else                   sign = rng() < 0.5 ? -1 : 1;
      beta[t] = sign * Math.abs(gauss(rng));
    }
    pool[i] = { maf, beta };
  }
  return pool;
}

/** Per-trait PGS population mean and SD, analytic from MAF. */
export function populationStats(pool) {
  return TRAITS.map((_, t) => {
    let mean = 0, variance = 0;
    for (const snp of pool) {
      mean     += snp.beta[t] * 2 * snp.maf;
      variance += snp.beta[t] * snp.beta[t] * 2 * snp.maf * (1 - snp.maf);
    }
    return { mean, sd: Math.sqrt(variance) };
  });
}
