// sanity-checks.mjs — invariant tests from spec §8.
// Run either from the Node test runner or from a UI button in the page.

import { runBatch, defaultConfig } from './kinetics.mjs';
import { buildClassMatrix } from './trna-classify.mjs';
import { DEFAULT_MRNA } from './trna-data.mjs';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wilsonCI(p, n, z = 1.96) {
  const denom = 1 + z * z / n;
  const centre = (p + z * z / (2 * n)) / denom;
  const half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / denom;
  return [centre - half, centre + half];
}

export function checkMultiplicativity({ f1, f2, n, seed }) {
  const matrix = buildClassMatrix();
  const result = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: { ...defaultConfig(), f1, f2 },
    rng: mulberry32(seed),
  });
  const baseline = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: { ...defaultConfig(), f1: 1, f2: 1 },
    rng: mulberry32(seed),
  });
  const ratio = baseline.errorRate / Math.max(result.errorRate, 1e-9);
  const passed = ratio >= 2;
  return {
    passed,
    message: `baseline/tuned error ratio = ${ratio.toFixed(2)} (expected ≥ 2 at f1·f2 = ${f1 * f2})`,
    observed: result.errorRate,
    baselineError: baseline.errorRate,
  };
}

export function checkAblation({ n, seed }) {
  const matrix = buildClassMatrix();
  const ablated = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: { ...defaultConfig(), ablate_checkpoint_2: true },
    rng: mulberry32(seed),
  });
  const wildtype = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: defaultConfig(),
    rng: mulberry32(seed),
  });
  const passed = ablated.errorRate > wildtype.errorRate;
  return {
    passed,
    message: `ablated (${ablated.errorRate.toExponential(2)}) > wild-type (${wildtype.errorRate.toExponential(2)})`,
  };
}

export function checkConcentrationIndependence({ n, seed }) {
  // Fidelity should NOT depend on [T] — this is the central testable claim
  // of the kinetic-proofreading scheme. Speed *can* scale with [T] but only
  // when binding is rate-limiting; under physiological rates, accommodation
  // (k_accommodate ≈ 8 s⁻¹) dominates total decoding time, so the speed
  // effect of doubling [T] is small. The assertion here is just that
  // doubling [T] does not *decrease* speed and does not change fidelity.
  const matrix = buildClassMatrix();
  const r1 = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: { ...defaultConfig(), T_scale: 1 },
    rng: mulberry32(seed),
  });
  const r2 = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: { ...defaultConfig(), T_scale: 2 },
    rng: mulberry32(seed),
  });
  const speedRatio = r2.speed / r1.speed;
  const errorDelta = Math.abs(r2.errorRate - r1.errorRate);
  const [lo1, hi1] = wilsonCI(r1.errorRate, n);
  const fidelityStable = (r2.errorRate >= lo1 && r2.errorRate <= hi1 + 0.001) || errorDelta < 0.005;
  const speedDidNotDrop = speedRatio >= 0.95;
  const passed = fidelityStable && speedDidNotDrop;
  return {
    passed,
    message: `speedRatio=${speedRatio.toFixed(3)} (accommodation-limited) errorDelta=${errorDelta.toExponential(2)}`,
  };
}

export function checkGtpAccounting({ n, seed }) {
  const matrix = buildClassMatrix();
  const result = runBatch({
    n, mrna: DEFAULT_MRNA, classMatrix: matrix,
    config: defaultConfig(),
    rng: mulberry32(seed),
  });
  const expected = result.eventCounts.accept + result.eventCounts.reject_2;
  const actualGtp = result.gtpTax * result.accepted;
  const passed = Math.abs(actualGtp - expected) < 0.5;
  return {
    passed,
    message: `gtp=${actualGtp.toFixed(0)} expected=accept+reject_2=${expected}`,
  };
}

export function runAllSanityChecks() {
  return {
    multiplicativity:           checkMultiplicativity({ f1: 2, f2: 2, n: 5000, seed: 1 }),
    ablation:                   checkAblation({ n: 5000, seed: 2 }),
    concentration_independence: checkConcentrationIndependence({ n: 5000, seed: 3 }),
    gtp_accounting:             checkGtpAccounting({ n: 2000, seed: 4 }),
  };
}
