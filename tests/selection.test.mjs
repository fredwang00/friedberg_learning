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

test('pickBestEmbryo picks lowest PGS (longest-lived)', () => {
  const embryos = [
    [0, 0, 2, 0, 0, 0, 0], // 2× ε4 (deleterious) → high PGS
    [2, 0, 0, 0, 0, 0, 0], // 2× FOXO3 protective → low PGS
    [1, 0, 0, 0, 0, 0, 0], // 1× FOXO3
  ];
  const idx = pickBestEmbryo(embryos, ALLELES, 1.0);
  assert.equal(idx, 1);
});

test('pickBestEmbryo with selectionStrength=0 picks embryo 0', () => {
  const embryos = [[0,0,2,0,0,0,0], [2,0,0,0,0,0,0]];
  assert.equal(pickBestEmbryo(embryos, ALLELES, 0), 0);
});

test('pickRandomEmbryo returns valid index', () => {
  const rng = mulberry32(7);
  const embryos = [[],[],[],[]];
  const idx = pickRandomEmbryo(embryos, rng);
  assert.ok(idx >= 0 && idx < 4);
});
