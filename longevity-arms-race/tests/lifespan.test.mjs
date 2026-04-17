import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hazardMultiplier, medianLifespan, GOMPERTZ } from '../src/lifespan.mjs';
import { ALLELES } from '../src/alleles-data.mjs';

test('hazardMultiplier=1 for all-zero genotype', () => {
  const g = [0, 0, 0, 0, 0, 0, 0];
  assert.equal(hazardMultiplier(g, ALLELES), 1.0);
});

test('hazardMultiplier compounds HR^genotype across loci', () => {
  const g = [2, 1, 0, 0, 0, 0, 0]; // 2× FOXO3 + 1× APOE ε2
  const expected = Math.pow(ALLELES[0].hr, 2) * Math.pow(ALLELES[1].hr, 1);
  const actual = hazardMultiplier(g, ALLELES);
  assert.ok(Math.abs(actual - expected) < 1e-12);
});

test('medianLifespan(1.0) ≈ 79 years at default Gompertz', () => {
  const x = medianLifespan(1.0);
  assert.ok(Math.abs(x - 79) < 1.0, `baseline median ${x}`);
});

test('hazard doubling shifts median by ~ln(2)/γ years', () => {
  const baseline = medianLifespan(1.0);
  const doubled  = medianLifespan(2.0);
  const expectedShift = Math.log(2) / GOMPERTZ.gamma;
  const actualShift = baseline - doubled;
  assert.ok(Math.abs(actualShift - expectedShift) < 0.5,
    `Gompertz shift: expected ${expectedShift}, got ${actualShift}`);
});
