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

/** Draw an individual's genotype vector under Hardy-Weinberg. */
export function generateParent(pool, rng) {
  const g = new Array(pool.length);
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i].maf;
    const a1 = rng() < p ? 1 : 0;
    const a2 = rng() < p ? 1 : 0;
    g[i] = a1 + a2;
  }
  return g;
}

/** Transmit one allele from a parent genotype g ∈ {0,1,2}. */
function transmitAllele(g, rng) {
  if (g === 0) return 0;
  if (g === 2) return 1;
  return rng() < 0.5 ? 0 : 1;
}

/** Mendelian segregation: embryo receives one allele per SNP from each parent. */
export function generateEmbryo(parentA, parentB, rng) {
  const g = new Array(parentA.length);
  for (let i = 0; i < parentA.length; i++) {
    g[i] = transmitAllele(parentA[i], rng) + transmitAllele(parentB[i], rng);
  }
  return g;
}

/** Raw per-trait PGS: Σ β_{i,t} · genotype_i */
export function computePgs(pool, genotype) {
  const out = new Array(TRAITS.length).fill(0);
  for (let i = 0; i < pool.length; i++) {
    const g = genotype[i];
    if (g === 0) continue;
    const beta = pool[i].beta;
    for (let t = 0; t < out.length; t++) {
      out[t] += beta[t] * g;
    }
  }
  return out;
}

export function zScorePgs(rawPgs, stats) {
  return rawPgs.map((v, t) => (v - stats[t].mean) / stats[t].sd);
}

export { TRAITS };
