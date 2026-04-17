import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/rng.mjs';
import { makeIndividual, transmitOne, makeEmbryo } from '../src/genome.mjs';
import { ALLELES } from '../src/alleles-data.mjs';

test('makeIndividual returns 7-length genotype with values 0/1/2', () => {
  const rng = mulberry32(1);
  const g = makeIndividual(ALLELES, rng);
  assert.equal(g.length, 7);
  for (const v of g) assert.ok([0, 1, 2].includes(v));
});

test('transmitOne: g=0 → 0, g=2 → 1, g=1 → 0 or 1', () => {
  const rng = mulberry32(2);
  assert.equal(transmitOne(0, rng), 0);
  assert.equal(transmitOne(2, rng), 1);
  const v = transmitOne(1, rng);
  assert.ok(v === 0 || v === 1);
});

test('makeEmbryo Mendelian: every locus lies in parent genotype span', () => {
  const rng = mulberry32(3);
  const parentA = makeIndividual(ALLELES, mulberry32(4));
  const parentB = makeIndividual(ALLELES, mulberry32(5));
  for (let e = 0; e < 100; e++) {
    const embryo = makeEmbryo(parentA, parentB, rng);
    for (let i = 0; i < parentA.length; i++) {
      const aMin = Math.max(0, parentA[i] - 1), aMax = Math.min(1, parentA[i]);
      const bMin = Math.max(0, parentB[i] - 1), bMax = Math.min(1, parentB[i]);
      assert.ok(embryo[i] >= aMin + bMin && embryo[i] <= aMax + bMax,
        `locus ${i}: ${embryo[i]} outside [${aMin+bMin}, ${aMax+bMax}]`);
    }
  }
});

test('population MAF after many makeIndividual draws matches ALLELES.freq', () => {
  const rng = mulberry32(100);
  const N = 2000;
  const sums = new Array(ALLELES.length).fill(0);
  for (let i = 0; i < N; i++) {
    const g = makeIndividual(ALLELES, rng);
    for (let j = 0; j < g.length; j++) sums[j] += g[j];
  }
  for (let j = 0; j < ALLELES.length; j++) {
    const empFreq = sums[j] / (2 * N);
    assert.ok(Math.abs(empFreq - ALLELES[j].freq) < 0.03,
      `allele ${j}: emp ${empFreq} vs expected ${ALLELES[j].freq}`);
  }
});
