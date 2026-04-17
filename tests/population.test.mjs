import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makePopulation, alleleFrequencies, stepGeneration } from '../src/population.mjs';
import { ALLELES } from '../src/alleles-data.mjs';
import { mulberry32 } from '../src/rng.mjs';

test('makePopulation returns array of N genotypes', () => {
  const pop = makePopulation(100, ALLELES, mulberry32(1));
  assert.equal(pop.length, 100);
  for (const g of pop) assert.equal(g.length, ALLELES.length);
});

test('alleleFrequencies returns per-locus allele freq', () => {
  const pop = makePopulation(1000, ALLELES, mulberry32(2));
  const fs = alleleFrequencies(pop, ALLELES);
  assert.equal(fs.length, ALLELES.length);
  for (let i = 0; i < ALLELES.length; i++) {
    assert.ok(Math.abs(fs[i] - ALLELES[i].freq) < 0.05);
  }
});

test('stepGeneration preserves population size', () => {
  const pop = makePopulation(500, ALLELES, mulberry32(3));
  const next = stepGeneration(pop, ALLELES, {
    strategy: () => 'select',
    numEmbryos: 15,
    selectionStrength: 1.0,
    rng: mulberry32(4),
  });
  assert.equal(next.length, 500);
});

test('stepGeneration under full selection shifts FOXO3 freq upward', () => {
  let pop = makePopulation(2000, ALLELES, mulberry32(10));
  const fBefore = alleleFrequencies(pop, ALLELES);
  for (let gen = 0; gen < 5; gen++) {
    pop = stepGeneration(pop, ALLELES, {
      strategy: () => 'select',
      numEmbryos: 15,
      selectionStrength: 1.0,
      rng: mulberry32(100 + gen),
    });
  }
  const fAfter = alleleFrequencies(pop, ALLELES);
  assert.ok(fAfter[0] > fBefore[0],
    `FOXO3 freq: before ${fBefore[0]}, after ${fAfter[0]}`);
  assert.ok(fAfter[2] < fBefore[2],
    `APOE ε4 freq: before ${fBefore[2]}, after ${fAfter[2]}`);
});
