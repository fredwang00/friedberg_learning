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
    // Keep the prior sanity report visible while the new one computes
    // (~1 second). Replacing with a fake pending row just added visual noise.
    const report = await runAllSanityChecks();
    obs.renderSanity(report);
  },
});

// Auto-run sanity on load.
runAllSanityChecks().then((r) => {
  obs.renderSanity(r);
  console.log('Sanity on load:', r);
});

// Auto-run one sim on load so the app isn't blank.
sim.run();

window.__sim = sim;
