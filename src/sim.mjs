// sim.mjs — orchestrator. Owns both populations + defector tracking + history.

import { mulberry32 } from './rng.mjs';
import { ALLELES } from './alleles-data.mjs';
import { makePopulation, alleleFrequencies, stepGeneration } from './population.mjs';
import { makeDefectors, flipNonDefectors, defectorFraction } from './adoption.mjs';
import { hazardMultiplier, medianLifespan } from './lifespan.mjs';

export class Sim {
  constructor({ seed = Date.now(), N = 10000, generations = 50, selectionStrength = 1, alpha = 0 } = {}) {
    this.seed = seed;
    this.N = N;
    this.generations = generations;
    this.selectionStrength = selectionStrength;
    this.alpha = alpha;
    this.listeners = {};
    this.history = [];
  }

  on(event, fn) {
    (this.listeners[event] ??= new Set()).add(fn);
    return () => this.listeners[event].delete(fn);
  }

  emit(event, payload) {
    this.listeners[event]?.forEach(fn => fn(payload));
  }

  configure(cfg) {
    Object.assign(this, cfg);
    this.history = [];
  }

  _meanLifespan(pop) {
    let total = 0;
    for (const g of pop) total += medianLifespan(hazardMultiplier(g, ALLELES));
    return total / pop.length;
  }

  _snapshot(popA, popB, defectors) {
    return {
      freqA: alleleFrequencies(popA, ALLELES),
      freqB: alleleFrequencies(popB, ALLELES),
      meanLifespanA: this._meanLifespan(popA),
      meanLifespanB: this._meanLifespan(popB),
      defectorFrac: defectorFraction(defectors),
    };
  }

  async run() {
    const initRng = mulberry32(this.seed);
    let popA = makePopulation(this.N, ALLELES, initRng);
    let popB = makePopulation(this.N, ALLELES, initRng);
    const defectors = makeDefectors(this.N);
    this.history = [this._snapshot(popA, popB, defectors)];

    for (let gen = 0; gen < this.generations; gen++) {
      popA = stepGeneration(popA, ALLELES, {
        strategy: () => 'select',
        selectionStrength: this.selectionStrength,
        rng: mulberry32(this.seed + 1000 + gen * 3),
      });
      popB = stepGeneration(popB, ALLELES, {
        strategy: (aIdx, bIdx) =>
          (defectors[aIdx] || defectors[bIdx]) ? 'select' : 'random',
        selectionStrength: this.selectionStrength,
        rng: mulberry32(this.seed + 1000 + gen * 3 + 1),
      });
      flipNonDefectors(defectors, this.alpha, mulberry32(this.seed + 1000 + gen * 3 + 2));
      const snap = this._snapshot(popA, popB, defectors);
      this.history.push(snap);
      this.emit('generationAdvanced', { gen: gen + 1, snapshot: snap });
      if (gen % 5 === 4) await new Promise(r => setTimeout(r, 0));
    }
    this.emit('simComplete', this.history);
  }
}

export { ALLELES };
