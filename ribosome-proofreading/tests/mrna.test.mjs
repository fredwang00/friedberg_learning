import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codonAt, parseFasta, countCodons } from '../src/mrna.mjs';

test('codonAt returns codon at index i (zero-based)', () => {
  assert.equal(codonAt('ATGGAACGT', 0), 'ATG');
  assert.equal(codonAt('ATGGAACGT', 1), 'GAA');
  assert.equal(codonAt('ATGGAACGT', 2), 'CGT');
});

test('countCodons', () => {
  assert.equal(countCodons('ATGGAACGT'), 3);
  assert.equal(countCodons('ATGGAACG'), 2); // truncated
});

test('parseFasta strips header and whitespace, uppercases, validates DNA', () => {
  const txt = '>my seq\nATGGAA\nCGTAAA\n';
  assert.equal(parseFasta(txt), 'ATGGAACGTAAA');
  assert.throws(() => parseFasta('>x\nATGX'), /invalid/i);
});
