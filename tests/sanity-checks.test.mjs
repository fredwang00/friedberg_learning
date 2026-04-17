import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkMendelian,
  checkPgsArithmetic,
  checkPopulationVariance,
  checkPleiotropyTheory,
  checkPleiotropyAblation,
  checkSiblingVariance,
  runAllSanityChecks,
} from '../src/sanity-checks.mjs';

test('Mendelian segregation: every embryo allele traces to a parent', () => {
  const r = checkMendelian({ seed: 1, numEmbryos: 500 });
  assert.ok(r.passed, r.message);
});

test('PGS arithmetic: stored PGS matches recomputed', () => {
  const r = checkPgsArithmetic({ seed: 2 });
  assert.ok(r.passed, r.message);
});

test('population PGS variance matches analytic formula', () => {
  const r = checkPopulationVariance({ seed: 3, N: 2000 });
  assert.ok(r.passed, r.message);
});

test('pleiotropic correlation matches β·MAF theory within CI', () => {
  const r = checkPleiotropyTheory({ seed: 4, N: 2000 });
  assert.ok(r.passed, r.message);
});

test('ablating pleiotropy collapses correlations', () => {
  const r = checkPleiotropyAblation({ seed: 5 });
  assert.ok(r.passed, r.message);
});

test('sibling variance ≈ 0.5 × population variance', () => {
  const r = checkSiblingVariance({ seed: 6, numFamilies: 200 });
  assert.ok(r.passed, r.message);
});

test('runAllSanityChecks returns all-pass under defaults', () => {
  const report = runAllSanityChecks();
  for (const [name, r] of Object.entries(report)) {
    assert.ok(r.passed, `${name}: ${r.message}`);
  }
});
