// main.mjs — app entry. Wires sim + renderers + controls.

import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';

const sim = new Sim();

wireControls(sim, {
  onRunBatch:    () => sim.runBatch({ n: 10000, seed: Date.now() }),
  onRunSanity:   () => {},   // Task 16
  onClearPareto: () => {},   // Task 11
});

window.__sim = sim;
