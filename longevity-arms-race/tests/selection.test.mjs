import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePgs, pickBestEmbryo, pickRandomEmbryo } from '../src/selection.mjs';
import { ALLELES } from '../src/alleles-data.mjs';
import { mulberry32 } from '../src/rng.mjs';

test('computePgs: all-zero genotype → 0', () => {
  assert.equal(computePgs([0,0,0,0,0,0,0], ALLELES), 0);
});

test('computePgs: genotype with protective alleles → negative PGS', () => {
  const g = [2, 0, 0, 0, 0, 0, 0]; // 2× FOXO3 protective
  const pgs = computePgs(g, ALLELES);
  assert.ok(pgs < 0, `expected negative PGS, got ${pgs}`);
});

test('pickBestEmbryo at strength=1 picks lowest PGS (longest-lived)', () => {
  const embryos = [
    [0, 0, 2, 0, 0, 0, 0], // 2× ε4 (deleterious) → high PGS
    [2, 0, 0, 0, 0, 0, 0], // 2× FOXO3 protective → low PGS
    [1, 0, 0, 0, 0, 0, 0], // 1× FOXO3
  ];
  // rng unused at strength=1 (first rng() >= 1 is never true), but pass one
  // anyway for the signature.
  const idx = pickBestEmbryo(embryos, ALLELES, 1.0, mulberry32(1));
  assert.equal(idx, 1);
});

test('pickBestEmbryo at strength=0 picks uniformly at random (not deterministically idx 0)', () => {
  const embryos = [
    [0, 0, 2, 0, 0, 0, 0],
    [2, 0, 0, 0, 0, 0, 0],
    [1, 0, 0, 0, 0, 0, 0],
    [0, 1, 0, 0, 0, 0, 0],
  ];
  // Sample many times and verify the distribution spans the index space.
  const counts = new Array(embryos.length).fill(0);
  for (let i = 0; i < 1000; i++) {
    const idx = pickBestEmbryo(embryos, ALLELES, 0, mulberry32(i + 1));
    counts[idx]++;
  }
  // At strength=0, every embryo should be picked some of the time (~250 each).
  for (const c of counts) {
    assert.ok(c > 150 && c < 350, `uneven distribution: ${counts.join(', ')}`);
  }
});

test('pickBestEmbryo at intermediate strength mixes best-pick with random', () => {
  // Design: embryo 1 has the best (lowest) PGS by a clear margin. With
  // strength=0.5, we expect ~50% picks for embryo 1 (always picked when the
  // Bernoulli draw says "select best"; only ~1/4 of the time when "random").
  // Ballpark: 0.5 * 1.0 + 0.5 * 0.25 = 0.625 for embryo 1.
  const embryos = [
    [0, 0, 2, 0, 0, 0, 0], [2, 0, 0, 0, 0, 0, 0],
    [1, 0, 0, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0, 0],
  ];
  const counts = new Array(embryos.length).fill(0);
  for (let i = 0; i < 2000; i++) {
    const idx = pickBestEmbryo(embryos, ALLELES, 0.5, mulberry32(i + 1));
    counts[idx]++;
  }
  const bestShare = counts[1] / 2000;
  // Expect share around 0.625 under Bernoulli mixture (tolerance for MC noise).
  assert.ok(bestShare > 0.55 && bestShare < 0.7,
    `best-pick share at strength=0.5 was ${bestShare}; expected ~0.625`);
});

test('pickRandomEmbryo returns valid index', () => {
  const rng = mulberry32(7);
  const embryos = [[],[],[],[]];
  const idx = pickRandomEmbryo(embryos, rng);
  assert.ok(idx >= 0 && idx < 4);
});
