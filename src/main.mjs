// main.mjs — app entry. Wires sim + renderers + controls.

import { Sim } from './sim.mjs';
import { wireParents } from './parents.mjs';
import { wireGrid } from './grid.mjs';
import { wireControls } from './controls.mjs';
import { runAllSanityChecks } from './sanity-checks.mjs';

const sim = new Sim({ seed: 42 });
sim.resampleParents();
sim.harvest();

wireParents(sim, {
  onHarvest:  () => sim.harvest(),
  onResample: () => { sim.resampleParents(); sim.harvest(); },
});
wireGrid(sim);
wireControls(sim, {
  onRunSanity: () => {
    const r = runAllSanityChecks();
    console.log('sanity:', r);
    window.__sanity = r;
  },
});

window.__sim = sim;
