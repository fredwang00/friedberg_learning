// main.mjs — app entry. Wires sim + renderers + controls.

import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';
import { wireObservables } from './observables.mjs';
import { wireAssemblyLine } from './assembly-line.mjs';
import { wireStateMachine } from './state-machine.mjs';

const sim = new Sim();
const observables = wireObservables(sim);
wireAssemblyLine(sim);
wireStateMachine(sim);

wireControls(sim, {
  onRunBatch:    () => sim.runBatch({ n: 10000, seed: Date.now() }),
  onRunSanity:   () => {}, // Task 16
  onClearPareto: () => observables.clearPareto(),
});

sim.startStream({});
window.__sim = sim;
