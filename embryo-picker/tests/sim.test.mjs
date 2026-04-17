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

test('consecutive resampleParents calls produce independent parents', () => {
  // Regression test: earlier version incremented seed by 1 per generation,
  // causing generation N's parent B to equal generation N+1's parent A.
  const sim = new Sim({ seed: 42 });
  sim.resampleParents();
  const gen1A = sim.parents.A.slice();
  const gen1B = sim.parents.B.slice();
  sim.resampleParents();
  const gen2A = sim.parents.A.slice();
  const gen2B = sim.parents.B.slice();

  function sameGenotype(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  assert.ok(!sameGenotype(gen1B, gen2A),
    'gen 1 parent B must not equal gen 2 parent A (seed collision)');
  assert.ok(!sameGenotype(gen1A, gen2A));
  assert.ok(!sameGenotype(gen1B, gen2B));
});

test('setAblated recomputes parentsZ so stats reflect new pool', () => {
  const sim = new Sim({ seed: 42 });
  sim.resampleParents();
  sim.harvest();
  const preZ = sim.parentsZ.A.slice();

  sim.setAblated(true);
  const ablatedZ = sim.parentsZ.A.slice();
  // The parent's genotype didn't change, but the reference population (stats)
  // did, so at least some trait z-scores should differ.
  let anyDiffer = false;
  for (let t = 0; t < preZ.length; t++) {
    if (Math.abs(preZ[t] - ablatedZ[t]) > 1e-9) { anyDiffer = true; break; }
  }
  assert.ok(anyDiffer, 'parentsZ must update when pool is ablated');

  // Toggling back restores the original z-scores (genotype unchanged, stats
  // restored).
  sim.setAblated(false);
  const restoredZ = sim.parentsZ.A;
  for (let t = 0; t < preZ.length; t++) {
    assert.ok(Math.abs(preZ[t] - restoredZ[t]) < 1e-9,
      `parentsZ trait ${t} not restored: ${preZ[t]} vs ${restoredZ[t]}`);
  }
});
