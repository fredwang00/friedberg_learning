// main.mjs — app entry. Wires sim + renderers + controls.

import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';
import { wireObservables } from './observables.mjs';
import { wireAssemblyLine } from './assembly-line.mjs';
import { wireStateMachine } from './state-machine.mjs';
import { runAllSanityChecks } from './sanity-checks.mjs';

const sim = new Sim();
const observables = wireObservables(sim);
wireAssemblyLine(sim);
wireStateMachine(sim);

wireControls(sim, {
  onRunBatch: () => sim.runBatch({ n: 10000, seed: Date.now() }),
  onRunSanity: () => {
    const report = runAllSanityChecks();
    observables.renderSanity(report);
  },
  onClearPareto: () => observables.clearPareto(),
});

sim.startStream({});

const loadReport = runAllSanityChecks();
observables.renderSanity(loadReport);
console.log('Sanity on load:', loadReport);
if (!Object.values(loadReport).every(r => r.passed)) {
  console.warn('⚠️ Some sanity checks failed on load — see UI panel.');
}

window.__sim = sim;
