import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify, buildClassMatrix } from '../src/trna-classify.mjs';

test('classify: exact Watson-Crick match → cognate', () => {
  // Phe codon TTC, tRNA-Phe anticodon GAA (reads TTC, TTT via wobble)
  assert.equal(classify('TTC', { anticodon: 'GAA' }), 'cognate');
});

test('classify: G-U wobble at position 3 → cognate', () => {
  // tRNA-Phe anticodon GAA reads TTT via G-U wobble at position 3
  assert.equal(classify('TTT', { anticodon: 'GAA' }), 'cognate');
});

test('classify: single mismatch at position 1 → near-cognate', () => {
  // Codon CTC vs tRNA-Phe anticodon GAA: position 1 C vs required A — mismatch
  assert.equal(classify('CTC', { anticodon: 'GAA' }), 'near');
});

test('classify: two mismatches at positions 1 and 2 → non-cognate', () => {
  assert.equal(classify('CAC', { anticodon: 'GAA' }), 'non');
});

test('buildClassMatrix: each sense codon has at least one cognate tRNA', () => {
  const matrix = buildClassMatrix();
  for (const codon of Object.keys(matrix)) {
    if (codon === 'TAA' || codon === 'TAG' || codon === 'TGA') continue; // stop
    const cog = Object.values(matrix[codon]).filter(c => c === 'cognate');
    assert.ok(cog.length >= 1, `${codon}: no cognate tRNA found`);
  }
});
