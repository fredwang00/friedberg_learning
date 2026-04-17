import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkMultiplicativity,
  checkAblation,
  checkConcentrationIndependence,
  checkGtpAccounting,
} from '../src/sanity-checks.mjs';

test('multiplicativity: increasing f1·f2 reduces error', () => {
  const r = checkMultiplicativity({ f1: 2, f2: 2, n: 5000, seed: 1 });
  assert.ok(r.passed, `multiplicativity failed: ${r.message}`);
});

test('ablation: with checkpoint 2 ablated, error rises vs wild-type', () => {
  const r = checkAblation({ n: 5000, seed: 2 });
  assert.ok(r.passed, r.message);
});

test('concentration independence: speed scales with [T], fidelity does not', () => {
  const r = checkConcentrationIndependence({ n: 5000, seed: 3 });
  assert.ok(r.passed, r.message);
});

test('GTP accounting is exact', () => {
  const r = checkGtpAccounting({ n: 2000, seed: 4 });
  assert.ok(r.passed, r.message);
});
