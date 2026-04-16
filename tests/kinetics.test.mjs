import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateCodon, defaultConfig } from '../src/kinetics.mjs';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('simulateCodon eventually returns accepted=true', () => {
  const rng = mulberry32(42);
  const result = simulateCodon({
    concentrations: { cognate: 10, near: 0, non: 0 },
    config: defaultConfig(),
    rng,
  });
  assert.equal(result.accepted, true);
  assert.ok(result.dt > 0, 'total dwell time > 0');
  assert.ok(result.gtpCount >= 1, 'at least one GTP hydrolysis (C1 → C2)');
  assert.equal(result.acceptedClass, 'cognate');
});

test('simulateCodon with only near-cognate concentration → misincorporation', () => {
  const rng = mulberry32(7);
  const result = simulateCodon({
    concentrations: { cognate: 0, near: 10, non: 0 },
    config: defaultConfig(),
    rng,
  });
  assert.equal(result.accepted, true);
  assert.equal(result.acceptedClass, 'near');
});

test('simulateCodon records rejections in events', () => {
  const rng = mulberry32(99);
  const result = simulateCodon({
    concentrations: { cognate: 0.01, near: 50, non: 50 },
    config: defaultConfig(),
    rng,
  });
  const rejections1 = result.events.filter(e => e === 'reject_1').length;
  const rejections2 = result.events.filter(e => e === 'reject_2').length;
  assert.ok(rejections1 + rejections2 >= 1, 'some rejection must happen');
});

import { runBatch } from '../src/kinetics.mjs';
import { buildClassMatrix } from '../src/trna-classify.mjs';
import { DEFAULT_MRNA } from '../src/trna-data.mjs';

test('runBatch returns stats over N codons', () => {
  const matrix = buildClassMatrix();
  const result = runBatch({
    n: 200,
    mrna: DEFAULT_MRNA,
    classMatrix: matrix,
    config: defaultConfig(),
    rng: mulberry32(2026),
  });
  assert.equal(result.accepted + result.failed, 200);
  assert.ok(result.totalSimTime > 0);
  assert.ok(result.speed > 0, 'codons per second > 0');
  assert.ok(result.errorRate >= 0 && result.errorRate <= 1);
  assert.ok(result.gtpTax >= 1, 'gtpTax ≥ 1 (at least one GTP per accepted)');
});

test('runBatch reproducibility with same seed', () => {
  const matrix = buildClassMatrix();
  const cfg = defaultConfig();
  const a = runBatch({ n: 50, mrna: DEFAULT_MRNA, classMatrix: matrix, config: cfg, rng: mulberry32(1) });
  const b = runBatch({ n: 50, mrna: DEFAULT_MRNA, classMatrix: matrix, config: cfg, rng: mulberry32(1) });
  assert.equal(a.errorRate, b.errorRate);
  assert.equal(a.totalSimTime, b.totalSimTime);
});
