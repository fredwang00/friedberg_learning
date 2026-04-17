// main.mjs — app entry.

import { Sim } from './sim.mjs';
import { wireControls } from './controls.mjs';

const sim = new Sim({ seed: 42, N: 2000, generations: 50, selectionStrength: 1, alpha: 0.05 });

wireControls({
  onRun: (cfg) => {
    sim.configure({ seed: Date.now(), ...cfg });
    sim.run().then(() => console.log('sim done:', sim.history.length, 'generations'));
  },
  onRunSanity: () => {
    console.log('sanity button placeholder — real wiring in Task 14');
  },
});

window.__sim = sim;
