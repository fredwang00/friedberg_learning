import { test } from 'node:test';
import assert from 'node:assert/strict';
import { geneticCorrelation, sharedSnps, detectSurprise } from '../src/pleiotropy.mjs';
import { mulberry32, generateSnpPool } from '../src/genome.mjs';

test('geneticCorrelation returns 6x6 matrix with diagonal 1', () => {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(50) });
  const M = geneticCorrelation(pool);
  assert.equal(M.length, 6);
  assert.equal(M[0].length, 6);
  for (let i = 0; i < 6; i++) {
    assert.ok(Math.abs(M[i][i] - 1) < 1e-9, `diagonal ${M[i][i]}`);
  }
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++)
      assert.ok(Math.abs(M[i][j] - M[j][i]) < 1e-9);
});

test('sharedSnps returns indices of SNPs with non-zero effect on both traits', () => {
  const pool = generateSnpPool({ numSnps: 300, rng: mulberry32(60) });
  const idxs = sharedSnps(pool, 0, 2); // iq + schizo
  for (const i of idxs) {
    assert.ok(pool[i].beta[0] !== 0);
    assert.ok(pool[i].beta[2] !== 0);
  }
});

test('detectSurprise: large z-shift on unweighted trait flags it', () => {
  const before = [1.0, 0.5, -0.3, 0.0, 0.1, -0.2];
  const after  = [1.5, 0.5, +0.3, 0.0, 0.1, -0.2];
  const weightsChanged = { iq: +1 };
  const out = detectSurprise(before, after, weightsChanged);
  assert.ok(out.some(s => s.key === 'schizo'),
    `expected schizo in surprise list, got ${JSON.stringify(out)}`);
  assert.ok(!out.some(s => s.key === 'iq'),
    'iq should NOT be surprise — user deliberately changed it');
});
