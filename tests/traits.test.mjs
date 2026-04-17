import { test } from 'node:test';
import assert from 'node:assert/strict';
import { realizedPhenotypeZ, zToRisk, zToContinuous, computePercentile } from '../src/traits.mjs';
import { TRAITS } from '../src/trait-config.mjs';

test('realizedPhenotypeZ mixes z-PGS and noise by heritability', () => {
  const zPgs = 2;
  const noise = -1;
  const h2 = 0.5;
  const r = realizedPhenotypeZ(zPgs, noise, h2);
  const expected = Math.sqrt(h2) * zPgs + Math.sqrt(1 - h2) * noise;
  assert.equal(r, expected);
});

test('zToRisk: z=0 returns baseline risk; negative z reduces risk', () => {
  const schizo = TRAITS.find(t => t.key === 'schizo');
  const baseline = zToRisk(0, schizo);
  assert.ok(Math.abs(baseline - 0.01) < 0.002, `baseline ${baseline}`);
  const lowRisk = zToRisk(-2, schizo);
  assert.ok(lowRisk < baseline, 'z=-2 should reduce schizophrenia risk');
});

test('zToContinuous: z=1 returns mean + sd for IQ', () => {
  const iq = TRAITS.find(t => t.key === 'iq');
  assert.equal(zToContinuous(0, iq), 100);
  assert.equal(zToContinuous(1, iq), 115);
  assert.equal(zToContinuous(-1, iq), 85);
});

test('computePercentile: z=0 → 50; positive z → >50', () => {
  assert.ok(Math.abs(computePercentile(0) - 0.5) < 0.01);
  assert.ok(computePercentile(1) > 0.8);
  assert.ok(computePercentile(-1) < 0.2);
});
