// sanity-checks.mjs — invariants from spec §9.

import { Sim, ALLELES } from './sim.mjs';
import { medianLifespan, GOMPERTZ } from './lifespan.mjs';

export async function checkNullSelection({ seed }) {
  const sim = new Sim({ seed, N: 2000, generations: 30, selectionStrength: 0, alpha: 0 });
  await sim.run();
  const last = sim.history[sim.history.length - 1];
  const gap = Math.abs(last.meanLifespanA - last.meanLifespanB);
  return {
    passed: gap < 0.3,
    message: `|A − B| lifespan gap under null selection = ${gap.toFixed(3)} (tol 0.3 yr)`,
  };
}

export async function checkRatchet({ seed }) {
  const sim = new Sim({ seed, N: 2000, generations: 15, selectionStrength: 1, alpha: 0 });
  await sim.run();
  const foxoStart = sim.history[0].freqA[0];
  const foxoEnd   = sim.history[sim.history.length - 1].freqA[0];
  const apoeStart = sim.history[0].freqA[2];
  const apoeEnd   = sim.history[sim.history.length - 1].freqA[2];
  const passed = foxoEnd > foxoStart + 0.02 && apoeEnd < apoeStart - 0.02;
  return {
    passed,
    message: `FOXO3 ${foxoStart.toFixed(3)}→${foxoEnd.toFixed(3)}, APOE-ε4 ${apoeStart.toFixed(3)}→${apoeEnd.toFixed(3)}`,
  };
}

export function checkMortalityMath() {
  const baseline = medianLifespan(1.0);
  const doubled  = medianLifespan(2.0);
  const expectedShift = Math.log(2) / GOMPERTZ.gamma;
  const shiftErr = Math.abs((baseline - doubled) - expectedShift);
  const baselineErr = Math.abs(baseline - 79);
  const passed = shiftErr < 0.3 && baselineErr < 1.0;
  return {
    passed,
    message: `baseline ${baseline.toFixed(2)}y (exp 79), hazard×2 shift ${(baseline - doubled).toFixed(2)}y (exp ${expectedShift.toFixed(2)})`,
  };
}

export async function checkFullAdoption({ seed }) {
  const sim = new Sim({ seed, N: 1500, generations: 30, selectionStrength: 1, alpha: 1.0 });
  await sim.run();
  const last = sim.history[sim.history.length - 1];
  const gap = Math.abs(last.meanLifespanA - last.meanLifespanB);
  return {
    passed: gap < 0.7,
    message: `α=1 adoption: final lifespan gap = ${gap.toFixed(3)} yr (tol 0.7)`,
  };
}

export async function runAllSanityChecks() {
  return {
    null_selection:   await checkNullSelection({ seed: 1 }),
    ratchet:          await checkRatchet({ seed: 2 }),
    mortality_math:   checkMortalityMath(),
    full_adoption:    await checkFullAdoption({ seed: 3 }),
  };
}
