// main.mjs — app entry. Wires sim + renderers + controls.

import { Sim } from './sim.mjs';
import { wireParents } from './parents.mjs';

const sim = new Sim({ seed: 42 });
sim.resampleParents();
sim.harvest();

wireParents(sim, {
  onHarvest:  () => sim.harvest(),
  onResample: () => { sim.resampleParents(); sim.harvest(); },
});

window.__sim = sim;
