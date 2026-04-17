import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALLELES } from '../src/alleles-data.mjs';

test('ALLELES has 7 entries with required fields', () => {
  assert.equal(ALLELES.length, 7);
  for (const a of ALLELES) {
    assert.ok(typeof a.locus === 'string');
    assert.ok(typeof a.variant === 'string');
    assert.ok(a.freq > 0 && a.freq < 1);
    assert.ok(a.hr > 0);
    assert.ok(typeof a.protective === 'boolean');
  }
});

test('protective flag matches hr direction', () => {
  for (const a of ALLELES) {
    if (a.protective) assert.ok(a.hr <= 1.0, `${a.locus} marked protective but hr=${a.hr}`);
    else                assert.ok(a.hr >= 1.0, `${a.locus} non-protective but hr=${a.hr}`);
  }
});
