// sanity-checks.mjs — six invariants from spec §9. Run from Node test runner or UI.

import {
  mulberry32, generateSnpPool, generateParent, generateEmbryo,
  computePgs, zScorePgs, populationStats, TRAITS,
} from './genome.mjs';
import { geneticCorrelation } from './pleiotropy.mjs';

export function checkMendelian({ seed, numEmbryos }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const parentA = generateParent(pool, mulberry32(seed + 1));
  const parentB = generateParent(pool, mulberry32(seed + 2));
  let bad = 0;
  for (let e = 0; e < numEmbryos; e++) {
    const embryo = generateEmbryo(parentA, parentB, mulberry32(seed + 1000 + e));
    for (let i = 0; i < pool.length; i++) {
      const aMin = Math.max(0, parentA[i] - 1), aMax = Math.min(1, parentA[i]);
      const bMin = Math.max(0, parentB[i] - 1), bMax = Math.min(1, parentB[i]);
      if (embryo[i] < aMin + bMin || embryo[i] > aMax + bMax) bad++;
    }
  }
  return {
    passed: bad === 0,
    message: bad === 0
      ? `all ${numEmbryos} embryos × 300 SNPs Mendelian-valid`
      : `${bad} non-Mendelian allele outcomes detected`,
  };
}

export function checkPgsArithmetic({ seed }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const g = generateParent(pool, mulberry32(seed + 1));
  const stored = computePgs(pool, g);
  const recomputed = new Array(TRAITS.length).fill(0);
  for (let i = 0; i < pool.length; i++) {
    if (g[i] === 0) continue;
    for (let t = 0; t < recomputed.length; t++) {
      recomputed[t] += pool[i].beta[t] * g[i];
    }
  }
  let maxDelta = 0;
  for (let t = 0; t < TRAITS.length; t++) {
    maxDelta = Math.max(maxDelta, Math.abs(stored[t] - recomputed[t]));
  }
  return {
    passed: maxDelta < 1e-9,
    message: `max Δ between stored and recomputed PGS = ${maxDelta.toExponential(2)}`,
  };
}

export function checkPopulationVariance({ seed, N }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const stats = populationStats(pool);
  const acc = stats.map(() => ({ sum: 0, sumSq: 0 }));
  for (let i = 0; i < N; i++) {
    const indiv = generateParent(pool, mulberry32(seed + 1000 + i));
    const raw = computePgs(pool, indiv);
    for (let t = 0; t < raw.length; t++) {
      acc[t].sum += raw[t];
      acc[t].sumSq += raw[t] * raw[t];
    }
  }
  let maxRatioDelta = 0;
  for (let t = 0; t < TRAITS.length; t++) {
    const empMean = acc[t].sum / N;
    const empVar = acc[t].sumSq / N - empMean * empMean;
    const empSd = Math.sqrt(Math.max(0, empVar));
    const ratio = empSd / stats[t].sd;
    if (Math.abs(ratio - 1) > maxRatioDelta) maxRatioDelta = Math.abs(ratio - 1);
  }
  return {
    passed: maxRatioDelta < 0.15,
    message: `max |empSD/analyticSD − 1| = ${(maxRatioDelta * 100).toFixed(1)}% (tol 15%)`,
  };
}

export function checkPleiotropyTheory({ seed, N }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const stats = populationStats(pool);
  const theoretical = geneticCorrelation(pool);
  const zs = [];
  for (let t = 0; t < TRAITS.length; t++) zs.push([]);
  for (let i = 0; i < N; i++) {
    const indiv = generateParent(pool, mulberry32(seed + 1000 + i));
    const z = zScorePgs(computePgs(pool, indiv), stats);
    for (let t = 0; t < TRAITS.length; t++) zs[t].push(z[t]);
  }
  let maxDelta = 0;
  for (let a = 0; a < TRAITS.length; a++) {
    for (let b = a + 1; b < TRAITS.length; b++) {
      const emp = pearson(zs[a], zs[b]);
      const delta = Math.abs(emp - theoretical[a][b]);
      if (delta > maxDelta) maxDelta = delta;
    }
  }
  return {
    passed: maxDelta < 0.10,
    message: `max |empCorr − analyticCorr| = ${maxDelta.toFixed(3)} (tol 0.10)`,
  };
}

function pearson(xs, ys) {
  const n = xs.length;
  let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxy += xs[i]*ys[i]; sxx += xs[i]*xs[i]; syy += ys[i]*ys[i]; }
  const num = n*sxy - sx*sy;
  const den = Math.sqrt((n*sxx - sx*sx)*(n*syy - sy*sy));
  return den === 0 ? 0 : num / den;
}

export function checkPleiotropyAblation({ seed }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const ablated = pool.map(snp => {
    const beta = new Array(snp.beta.length).fill(0);
    let bestIdx = 0, bestAbs = 0;
    for (let t = 0; t < snp.beta.length; t++) {
      if (Math.abs(snp.beta[t]) > bestAbs) { bestAbs = Math.abs(snp.beta[t]); bestIdx = t; }
    }
    beta[bestIdx] = snp.beta[bestIdx];
    return { maf: snp.maf, beta };
  });
  const corr = geneticCorrelation(ablated);
  let maxOff = 0;
  for (let a = 0; a < TRAITS.length; a++) {
    for (let b = 0; b < TRAITS.length; b++) {
      if (a === b) continue;
      if (Math.abs(corr[a][b]) > maxOff) maxOff = Math.abs(corr[a][b]);
    }
  }
  return {
    passed: maxOff < 0.05,
    message: `max |off-diagonal correlation| after ablation = ${maxOff.toFixed(3)} (tol 0.05)`,
  };
}

export function checkSiblingVariance({ seed, numFamilies }) {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(seed) });
  const stats = populationStats(pool);
  const siblingVars = TRAITS.map(() => []);
  for (let f = 0; f < numFamilies; f++) {
    const parentA = generateParent(pool, mulberry32(seed + 10 + f * 3));
    const parentB = generateParent(pool, mulberry32(seed + 11 + f * 3));
    const sibZs = TRAITS.map(() => []);
    for (let s = 0; s < 15; s++) {
      const emb = generateEmbryo(parentA, parentB, mulberry32(seed + 100 + f * 100 + s));
      const z = zScorePgs(computePgs(pool, emb), stats);
      for (let t = 0; t < TRAITS.length; t++) sibZs[t].push(z[t]);
    }
    for (let t = 0; t < TRAITS.length; t++) {
      const m = sibZs[t].reduce((a, b) => a + b, 0) / 15;
      const v = sibZs[t].reduce((a, b) => a + (b - m) * (b - m), 0) / 15;
      siblingVars[t].push(v);
    }
  }
  let maxDelta = 0;
  const rows = [];
  for (let t = 0; t < TRAITS.length; t++) {
    const avgVar = siblingVars[t].reduce((a, b) => a + b, 0) / siblingVars[t].length;
    const delta = Math.abs(avgVar - 0.5);
    rows.push(`${TRAITS[t].key}:${avgVar.toFixed(2)}`);
    if (delta > maxDelta) maxDelta = delta;
  }
  return {
    passed: maxDelta < 0.12,
    message: `sib var per trait = {${rows.join(', ')}} (target 0.5, tol 0.12)`,
  };
}

export function runAllSanityChecks() {
  return {
    mendelian:           checkMendelian({ seed: 1, numEmbryos: 500 }),
    pgs_arithmetic:      checkPgsArithmetic({ seed: 2 }),
    population_variance: checkPopulationVariance({ seed: 3, N: 2000 }),
    pleiotropy_theory:   checkPleiotropyTheory({ seed: 4, N: 2000 }),
    pleiotropy_ablation: checkPleiotropyAblation({ seed: 5 }),
    sibling_variance:    checkSiblingVariance({ seed: 6, numFamilies: 100 }),
  };
}
