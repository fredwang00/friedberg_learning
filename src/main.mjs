// main.mjs — app entry.

import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';
import { wireAlleleBars } from './allele-bars.mjs';
import { wireLifespanPlot } from './lifespan-plot.mjs';
import { wireObservables } from './observables.mjs';
import { runAllSanityChecks } from './sanity-checks.mjs';

const sim = new Sim({ seed: 42, N: 2000, generations: 50, selectionStrength: 1, alpha: 0.05 });
wireAlleleBars(sim);
wireLifespanPlot(sim);
const obs = wireObservables(sim);

wireControls({
  onRun: (cfg) => {
    sim.configure({ seed: Date.now(), ...cfg });
    sim.run();
  },
  onRunSanity: async () => {
    obs.renderSanity({ _status: { passed: true, message: 'running…' } });
    const report = await runAllSanityChecks();
    obs.renderSanity(report);
  },
});

// Auto-run sanity on load.
runAllSanityChecks().then((r) => {
  obs.renderSanity(r);
  console.log('Sanity on load:', r);
});

window.__sim = sim;
