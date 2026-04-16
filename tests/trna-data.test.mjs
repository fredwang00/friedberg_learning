import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RATE_CONSTANTS,
  TRNA_ABUNDANCES,
  CODON_TABLE,
  ANTIBIOTIC_EFFECTS,
  DEFAULT_MRNA,
} from '../src/trna-data.mjs';

test('RATE_CONSTANTS has cognate and near values for all four transitions', () => {
  for (const k of ['k_forward_1', 'k_reject_1', 'k_accommodate', 'k_reject_2']) {
    assert.ok(RATE_CONSTANTS[k].cognate > 0, `${k}.cognate > 0`);
    assert.ok(RATE_CONSTANTS[k].near > 0, `${k}.near > 0`);
  }
});

test('cognate rates favor forward, near-cognate rates favor rejection at checkpoint 1', () => {
  const { k_forward_1, k_reject_1 } = RATE_CONSTANTS;
  assert.ok(k_forward_1.cognate > k_reject_1.cognate,
    'cognate tRNAs mostly proceed');
  assert.ok(k_reject_1.near > k_forward_1.near,
    'near-cognate tRNAs mostly reject at checkpoint 1');
});

test('TRNA_ABUNDANCES has at least 40 entries with positive copy counts', () => {
  const entries = Object.entries(TRNA_ABUNDANCES);
  assert.ok(entries.length >= 40, `got ${entries.length}`);
  for (const [name, n] of entries) {
    assert.ok(n > 0, `${name} has non-positive count ${n}`);
  }
});

test('CODON_TABLE covers all 64 codons and maps to 20 aa + stop', () => {
  assert.equal(Object.keys(CODON_TABLE).length, 64);
  const aas = new Set(Object.values(CODON_TABLE).map(e => e.aa));
  assert.ok(aas.size >= 20, `expected at least 20 amino acids, got ${aas.size}`);
  assert.ok(aas.has('*'), 'stop codon present');
});

test('ANTIBIOTIC_EFFECTS has streptomycin, kirromycin, hygromycin', () => {
  for (const ab of ['streptomycin', 'kirromycin', 'hygromycin']) {
    assert.ok(ANTIBIOTIC_EFFECTS[ab], `${ab} defined`);
  }
});

test('DEFAULT_MRNA is a multiple of 3 and starts with ATG', () => {
  assert.equal(DEFAULT_MRNA.length % 3, 0);
  assert.equal(DEFAULT_MRNA.slice(0, 3), 'ATG');
});
