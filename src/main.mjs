// main.mjs — app entry. Wires sim + renderers + controls.

import { Sim } from './sim.mjs';
import { wireParents } from './parents.mjs';
import { wireGrid } from './grid.mjs';
import { wireControls } from './controls.mjs';
import { wireObservables } from './observables.mjs';
import { runAllSanityChecks } from './sanity-checks.mjs';

const sim = new Sim({ seed: 42 });
sim.resampleParents();
sim.harvest();

wireParents(sim, {
  onHarvest:  () => sim.harvest(),
  onResample: () => { sim.resampleParents(); sim.harvest(); },
});
wireGrid(sim);
const obs = wireObservables(sim);
wireControls(sim, {
  onRunSanity: () => obs.renderSanity(runAllSanityChecks()),
});

const loadReport = runAllSanityChecks();
obs.renderSanity(loadReport);
console.log('Sanity on load:', loadReport);
if (!Object.values(loadReport).every(r => r.passed)) {
  console.warn('⚠️ some sanity checks failed — see UI panel');
}

window.__sim = sim;
