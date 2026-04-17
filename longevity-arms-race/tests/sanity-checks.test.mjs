import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkNullSelection, checkRatchet, checkMortalityMath,
  checkFullAdoption, runAllSanityChecks,
} from '../src/sanity-checks.mjs';

test('null selection ⇒ Pop A ≈ Pop B', async () => {
  const r = await checkNullSelection({ seed: 1 });
  assert.ok(r.passed, r.message);
});

test('favorable alleles ratchet up in Pop A', async () => {
  const r = await checkRatchet({ seed: 2 });
  assert.ok(r.passed, r.message);
});

test('Gompertz mortality math is correct', () => {
  const r = checkMortalityMath();
  assert.ok(r.passed, r.message);
});

test('full adoption → Pop B catches up', async () => {
  const r = await checkFullAdoption({ seed: 3 });
  assert.ok(r.passed, r.message);
});

test('runAllSanityChecks all pass', async () => {
  const r = await runAllSanityChecks();
  for (const [name, v] of Object.entries(r)) assert.ok(v.passed, `${name}: ${v.message}`);
});
