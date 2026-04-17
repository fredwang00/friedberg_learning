// kinetics.mjs — Gillespie sampler for bacterial ribosomal decoding.
// Pure logic, no DOM. All randomness via injected rng (default: Math.random).

import { RATE_CONSTANTS } from './trna-data.mjs';
import { classConcentrations } from './trna-classify.mjs';
import { codonAt, countCodons } from './mrna.mjs';

export function defaultConfig() {
  return {
    // f1, f2 are multipliers applied to the near-cognate rejection rates.
    // f=1 → wild-type. Larger f = stronger discrimination (faster near rejection).
    f1: 1,
    f2: 1,
    ablate_checkpoint_2: false,
    antibiotic: null, // null | 'streptomycin' | 'kirromycin' | 'hygromycin'
    T_scale: 1,
  };
}

function sampleTau(lambda, rng) {
  return -Math.log(1 - rng()) / lambda;
}

function sampleChoice(rates, rng) {
  const total = rates.reduce((s, r) => s + r.rate, 0);
  let u = rng() * total;
  for (const r of rates) {
    u -= r.rate;
    if (u <= 0) return r;
  }
  return rates[rates.length - 1]; // numerical safety
}

/** Applies f1/f2 sliders and antibiotic overrides.
 *  Per spec §10: f_i scales near-cognate k_reject_i directly (no forward compensation). */
function resolveRates(config) {
  const r = {
    k_forward_1:   { ...RATE_CONSTANTS.k_forward_1 },
    k_reject_1:    { ...RATE_CONSTANTS.k_reject_1 },
    k_accommodate: { ...RATE_CONSTANTS.k_accommodate },
    k_reject_2:    { ...RATE_CONSTANTS.k_reject_2 },
    k_bind:        { ...RATE_CONSTANTS.k_bind },
  };
  r.k_reject_1.near *= config.f1;
  r.k_reject_2.near *= config.f2;
  if (config.ablate_checkpoint_2) {
    r.k_reject_2.cognate = 0;
    r.k_reject_2.near = 0;
  }
  if (config.antibiotic === 'streptomycin') {
    r.k_reject_1.near *= 0.1;
  } else if (config.antibiotic === 'kirromycin') {
    r.k_accommodate.cognate *= 0.01;
    r.k_accommodate.near    *= 0.01;
  }
  return r;
}

export function simulateCodon({
  concentrations,
  config,
  rng = Math.random,
  maxIter = 10000,
}) {
  const rates = resolveRates(config);
  const conc = {
    cognate: concentrations.cognate * config.T_scale,
    near:    concentrations.near    * config.T_scale,
    non:     concentrations.non     * config.T_scale,
  };
  const events = [];
  let dt = 0;
  let gtpCount = 0;
  let state = 'C0';
  let currentClass = null;

  for (let i = 0; i < maxIter; i++) {
    if (state === 'C0') {
      const options = [
        { rate: rates.k_bind.cognate * conc.cognate, target: 'C1', klass: 'cognate' },
        { rate: rates.k_bind.near    * conc.near,    target: 'C1', klass: 'near'    },
        { rate: rates.k_bind.non     * conc.non,     target: 'C1', klass: 'non'     },
      ].filter(o => o.rate > 0);
      if (options.length === 0) throw new Error('no tRNA available at C0');
      const total = options.reduce((s, o) => s + o.rate, 0);
      dt += sampleTau(total, rng);
      const chosen = sampleChoice(options, rng);
      currentClass = chosen.klass;
      state = 'C1';
      events.push(`bind_${currentClass}`);
    } else if (state === 'C1') {
      const klass = currentClass === 'non' ? 'near' : currentClass;
      const options = [
        { rate: rates.k_forward_1[klass], target: 'C2',       label: 'forward_1' },
        { rate: rates.k_reject_1[klass],  target: 'rejected', label: 'reject_1'  },
      ];
      const total = options.reduce((s, o) => s + o.rate, 0);
      dt += sampleTau(total, rng);
      const chosen = sampleChoice(options, rng);
      events.push(chosen.label);
      if (chosen.target === 'C2') {
        gtpCount++;
        state = 'C2';
      } else {
        state = 'C0';
      }
    } else if (state === 'C2') {
      const klass = currentClass === 'non' ? 'near' : currentClass;
      const options = [
        { rate: rates.k_accommodate[klass], target: 'accepted', label: 'accept' },
        { rate: rates.k_reject_2[klass],    target: 'rejected', label: 'reject_2' },
      ];
      const total = options.reduce((s, o) => s + o.rate, 0);
      if (total === 0) {
        throw new Error('C2 with zero total rate (check ablation + kirromycin combo)');
      }
      dt += sampleTau(total, rng);
      const chosen = sampleChoice(options, rng);
      events.push(chosen.label);
      if (chosen.target === 'accepted') {
        return {
          accepted: true,
          acceptedClass: currentClass === 'non' ? 'near' : currentClass,
          dt,
          gtpCount,
          events,
        };
      } else {
        state = 'C0';
      }
    }
  }
  return { accepted: false, acceptedClass: null, dt, gtpCount, events };
}

export function runBatch({ n, mrna, classMatrix, config, rng = Math.random }) {
  const numCodons = countCodons(mrna);
  let accepted = 0, failed = 0, misincorporations = 0;
  let totalSimTime = 0, totalGtp = 0;
  const decodingTimes = { cognate: [], near: [] };
  const eventCounts = { reject_1: 0, reject_2: 0, accept: 0 };

  for (let i = 0; i < n; i++) {
    const codon = codonAt(mrna, i % numCodons);
    const conc = classConcentrations(codon, classMatrix);
    const result = simulateCodon({ concentrations: conc, config, rng });
    if (result.accepted) {
      accepted++;
      if (result.acceptedClass === 'near') misincorporations++;
      totalSimTime += result.dt;
      totalGtp += result.gtpCount;
      decodingTimes[result.acceptedClass].push(result.dt);
      eventCounts.accept++;
      eventCounts.reject_1 += result.events.filter(e => e === 'reject_1').length;
      eventCounts.reject_2 += result.events.filter(e => e === 'reject_2').length;
    } else {
      failed++;
    }
  }
  return {
    n, accepted, failed, misincorporations,
    totalSimTime,
    speed: accepted / totalSimTime,
    errorRate: accepted > 0 ? misincorporations / accepted : 0,
    gtpTax: accepted > 0 ? totalGtp / accepted : 0,
    decodingTimes,
    eventCounts,
  };
}
