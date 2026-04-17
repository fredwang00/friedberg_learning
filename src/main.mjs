// main.mjs — app entry.

import { Sim } from './sim.mjs';

const sim = new Sim({ seed: 42, N: 2000, generations: 50, selectionStrength: 1, alpha: 0.05 });

window.__sim = sim;
window.__run = () => sim.run();
