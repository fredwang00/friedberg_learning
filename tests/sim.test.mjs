import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/sim.mjs';

test('Sim.harvest generates 15 embryos with z-scored PGS', () => {
  const sim = new Sim({ seed: 42 });
  sim.resampleParents();
  sim.harvest();
  assert.equal(sim.embryos.length, 15);
  for (const e of sim.embryos) {
    assert.equal(e.zPgs.length, 6);
    for (const v of e.zPgs) assert.ok(Number.isFinite(v));
  }
});

test('Sim.selectedIndex respects weights', () => {
  const sim = new Sim({ seed: 42 });
  sim.resampleParents();
  sim.harvest();
  sim.setWeights({ iq: 3, height: 0, schizo: 0, depr: 0, chd: 0, alz: 0 });
  const idx = sim.selectedIndex();
  const iqZs = sim.embryos.map(e => e.zPgs[0]);
  const maxIdx = iqZs.indexOf(Math.max(...iqZs));
  assert.equal(idx, maxIdx);
});

test('Sim emits cohortChanged on harvest', () => {
  const sim = new Sim({ seed: 42 });
  let fired = 0;
  sim.on('cohortChanged', () => fired++);
  sim.resampleParents();
  sim.harvest();
  assert.ok(fired >= 1);
});
