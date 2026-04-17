import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, generateSnpPool, populationStats } from '../src/genome.mjs';
import { TRAITS } from '../src/trait-config.mjs';

test('generateSnpPool produces 300 SNPs with MAF in [0.05, 0.5]', () => {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(1) });
  assert.equal(pool.length, 300);
  for (const snp of pool) {
    assert.ok(snp.maf >= 0.05 && snp.maf <= 0.5, `bad MAF ${snp.maf}`);
    assert.equal(snp.beta.length, TRAITS.length);
  }
});

test('each SNP has between 1 and 4 non-zero beta entries', () => {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(2) });
  for (const snp of pool) {
    const nonZero = snp.beta.filter(b => b !== 0).length;
    assert.ok(nonZero >= 1 && nonZero <= 4, `SNP non-zero count ${nonZero}`);
  }
});

test('populationStats returns per-trait mean and sd > 0', () => {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(3) });
  const stats = populationStats(pool);
  assert.equal(stats.length, TRAITS.length);
  for (const s of stats) {
    assert.ok(Number.isFinite(s.mean));
    assert.ok(s.sd > 0, `sd ${s.sd}`);
  }
});

import { generateParent, generateEmbryo, computePgs, zScorePgs } from '../src/genome.mjs';

test('generateParent produces 0/1/2 genotypes consistent with MAF', () => {
  const rng = mulberry32(10);
  const pool = generateSnpPool({ numSnps: 300, rng });
  const parent = generateParent(pool, mulberry32(11));
  assert.equal(parent.length, 300);
  for (const g of parent) assert.ok([0, 1, 2].includes(g));
});

test('generateEmbryo: every allele derived from a parent (Mendelian)', () => {
  const rng = mulberry32(20);
  const pool = generateSnpPool({ numSnps: 300, rng });
  const parentA = generateParent(pool, mulberry32(21));
  const parentB = generateParent(pool, mulberry32(22));
  const embryo = generateEmbryo(parentA, parentB, mulberry32(23));
  assert.equal(embryo.length, 300);
  for (let i = 0; i < 300; i++) {
    const aMin = Math.max(0, parentA[i] - 1);
    const aMax = Math.min(1, parentA[i]);
    const bMin = Math.max(0, parentB[i] - 1);
    const bMax = Math.min(1, parentB[i]);
    const minG = aMin + bMin, maxG = aMax + bMax;
    assert.ok(embryo[i] >= minG && embryo[i] <= maxG,
      `SNP ${i}: genotype ${embryo[i]} outside Mendelian range [${minG},${maxG}] for parents ${parentA[i]},${parentB[i]}`);
  }
});

test('computePgs returns per-trait raw PGS; zScorePgs normalizes', () => {
  const rng = mulberry32(30);
  const pool = generateSnpPool({ numSnps: 300, rng });
  const stats = populationStats(pool);
  const parent = generateParent(pool, mulberry32(31));
  const raw = computePgs(pool, parent);
  const z = zScorePgs(raw, stats);
  assert.equal(raw.length, 6);
  assert.equal(z.length, 6);
  for (const v of z) assert.ok(Number.isFinite(v));
});

test('population mean/SD match analytic formula within CI', () => {
  const rng = mulberry32(40);
  const pool = generateSnpPool({ numSnps: 300, rng });
  const stats = populationStats(pool);
  const N = 2000;
  const acc = stats.map(() => ({ sum: 0, sumSq: 0 }));
  for (let i = 0; i < N; i++) {
    const indiv = generateParent(pool, mulberry32(1000 + i));
    const raw = computePgs(pool, indiv);
    for (let t = 0; t < raw.length; t++) {
      acc[t].sum += raw[t];
      acc[t].sumSq += raw[t] * raw[t];
    }
  }
  for (let t = 0; t < 6; t++) {
    const empMean = acc[t].sum / N;
    const empVar = acc[t].sumSq / N - empMean * empMean;
    const empSd = Math.sqrt(empVar);
    assert.ok(Math.abs(empMean - stats[t].mean) < stats[t].sd * 0.15,
      `trait ${t}: emp mean ${empMean} vs analytic ${stats[t].mean}`);
    assert.ok(Math.abs(empSd / stats[t].sd - 1) < 0.15,
      `trait ${t}: emp sd ${empSd} vs analytic ${stats[t].sd}`);
  }
});
