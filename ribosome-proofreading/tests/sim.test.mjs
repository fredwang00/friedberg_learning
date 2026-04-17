import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.mjs';

test('Sim emits codonAccepted for each accepted codon in batch mode', async () => {
  const sim = new Sim();
  let accepts = 0;
  sim.on('codonAccepted', () => accepts++);
  const summary = await sim.runBatch({ n: 100, seed: 42 });
  assert.equal(accepts, summary.accepted);
  assert.ok(summary.totalSimTime > 0);
});

test('Sim setConfig overrides propagate to simulation', async () => {
  const sim = new Sim();
  sim.setConfig({ f1: 10, f2: 10 });
  const strict = await sim.runBatch({ n: 1000, seed: 1 });
  sim.setConfig({ f1: 1, f2: 1 });
  const loose = await sim.runBatch({ n: 1000, seed: 1 });
  assert.ok(loose.errorRate > strict.errorRate,
    `expected loose (${loose.errorRate}) > strict (${strict.errorRate})`);
});
