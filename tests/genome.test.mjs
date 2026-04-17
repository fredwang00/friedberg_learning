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
