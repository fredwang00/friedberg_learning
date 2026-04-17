import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.mjs';

test('Sim runs 10 generations and records history per population', async () => {
  const sim = new Sim({ seed: 42, N: 500, generations: 10, selectionStrength: 1, alpha: 0 });
  await sim.run();
  assert.equal(sim.history.length, 11);
  for (const h of sim.history) {
    assert.ok(h.freqA.length === 7 && h.freqB.length === 7);
    assert.ok(Number.isFinite(h.meanLifespanA) && Number.isFinite(h.meanLifespanB));
    assert.ok(Number.isFinite(h.defectorFrac));
  }
});

test('Sim.run emits generationAdvanced and simComplete', async () => {
  const sim = new Sim({ seed: 42, N: 300, generations: 5, selectionStrength: 1, alpha: 0 });
  let advances = 0, completes = 0;
  sim.on('generationAdvanced', () => advances++);
  sim.on('simComplete', () => completes++);
  await sim.run();
  assert.equal(advances, 5);
  assert.equal(completes, 1);
});

test('Pop A lifespan exceeds Pop B lifespan after 20 generations with full selection', async () => {
  const sim = new Sim({ seed: 42, N: 2000, generations: 20, selectionStrength: 1, alpha: 0 });
  await sim.run();
  const last = sim.history[sim.history.length - 1];
  assert.ok(last.meanLifespanA > last.meanLifespanB + 1,
    `lifespan A ${last.meanLifespanA} vs B ${last.meanLifespanB}`);
});
