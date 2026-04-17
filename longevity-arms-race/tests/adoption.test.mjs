import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeDefectors, flipNonDefectors, defectorFraction } from '../src/adoption.mjs';
import { mulberry32 } from '../src/rng.mjs';

test('makeDefectors returns N-long array of false values', () => {
  const d = makeDefectors(100);
  assert.equal(d.length, 100);
  for (const v of d) assert.equal(v, false);
});

test('flipNonDefectors flips each non-defector with probability α', () => {
  const N = 10000;
  const d = makeDefectors(N);
  const alpha = 0.1;
  flipNonDefectors(d, alpha, mulberry32(1));
  const frac = defectorFraction(d);
  assert.ok(Math.abs(frac - alpha) < 0.02, `frac ${frac}, alpha ${alpha}`);
});

test('already-defected individuals stay defected', () => {
  const d = [true, false, true, false];
  flipNonDefectors(d, 1.0, mulberry32(2));
  assert.deepEqual(d, [true, true, true, true]);
});

test('defector share grows as 1 − (1−α)^t over repeated flips', () => {
  const N = 10000, alpha = 0.05, T = 10;
  const d = makeDefectors(N);
  for (let t = 0; t < T; t++) flipNonDefectors(d, alpha, mulberry32(100 + t));
  const expected = 1 - Math.pow(1 - alpha, T);
  const actual = defectorFraction(d);
  assert.ok(Math.abs(actual - expected) < 0.02, `actual ${actual} vs expected ${expected}`);
});
