// sim.mjs — orchestrator. Owns parents, SNP pool, embryo cohort, weights.

import {
  mulberry32, generateSnpPool, generateParent, generateEmbryo,
  computePgs, zScorePgs, populationStats,
} from './genome.mjs';
import { TRAITS } from './trait-config.mjs';

function zeroWeights() {
  return Object.fromEntries(TRAITS.map(t => [t.key, 0]));
}

export class Sim {
  constructor({ seed = Date.now(), numSnps = 300 } = {}) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.pool = generateSnpPool({ numSnps, rng: this.rng });
    this.stats = populationStats(this.pool);
    this.parents = null;
    this.parentsZ = null;
    this.embryos = [];
    this.weights = zeroWeights();
    this.showPhenotypeNoise = false;
    this.ablated = false;
    this._fullPool = null;
    this.listeners = {};
    this.harvestCounter = 0;
  }

  on(event, fn) {
    (this.listeners[event] ??= new Set()).add(fn);
    return () => this.listeners[event].delete(fn);
  }

  emit(event, payload) {
    this.listeners[event]?.forEach(fn => fn(payload));
  }

  resampleParents() {
    const rngA = mulberry32(this.seed + 10001);
    const rngB = mulberry32(this.seed + 10002);
    this.parents = {
      A: generateParent(this.pool, rngA),
      B: generateParent(this.pool, rngB),
    };
    this.parentsZ = {
      A: zScorePgs(computePgs(this.pool, this.parents.A), this.stats),
      B: zScorePgs(computePgs(this.pool, this.parents.B), this.stats),
    };
    this.embryos = [];
    this.seed += 1;
    this.emit('parentsChanged', this.parents);
  }

  harvest(count = 15) {
    if (!this.parents) throw new Error('call resampleParents() first');
    const embryos = [];
    for (let i = 0; i < count; i++) {
      const rng = mulberry32(this.seed + 100000 + this.harvestCounter * 1000 + i);
      const genotype = generateEmbryo(this.parents.A, this.parents.B, rng);
      const rawPgs = computePgs(this.pool, genotype);
      const zPgs = zScorePgs(rawPgs, this.stats);
      const noise = TRAITS.map(() => this._gauss(rng));
      const realizedZ = TRAITS.map((tr, t) =>
        Math.sqrt(tr.h2) * zPgs[t] + Math.sqrt(1 - tr.h2) * noise[t]
      );
      embryos.push({ genotype, rawPgs, zPgs, realizedZ });
    }
    this.harvestCounter++;
    this.embryos = embryos;
    this.emit('cohortChanged', embryos);
  }

  _gauss(rng) {
    const u = Math.max(rng(), 1e-12), v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  setWeights(partial) {
    const prevSelectedZ = this.embryos.length ? this.embryos[this.selectedIndex()].zPgs.slice() : null;
    const changed = {};
    for (const k of Object.keys(partial)) {
      if (this.weights[k] !== partial[k]) changed[k] = partial[k];
    }
    this.weights = { ...this.weights, ...partial };
    const newSelectedZ = this.embryos.length ? this.embryos[this.selectedIndex()].zPgs.slice() : null;
    this.emit('weightsChanged', { weights: this.weights, changed, prevSelectedZ, newSelectedZ });
  }

  setShowPhenotypeNoise(v) {
    this.showPhenotypeNoise = !!v;
    this.emit('configChanged', { showPhenotypeNoise: this.showPhenotypeNoise });
  }

  setAblated(v) {
    this.ablated = !!v;
    if (this.ablated && !this._fullPool) {
      this._fullPool = this.pool;
      this.pool = this.pool.map(snp => {
        const beta = new Array(snp.beta.length).fill(0);
        let bestIdx = 0, bestAbs = 0;
        for (let t = 0; t < snp.beta.length; t++) {
          if (Math.abs(snp.beta[t]) > bestAbs) { bestAbs = Math.abs(snp.beta[t]); bestIdx = t; }
        }
        beta[bestIdx] = snp.beta[bestIdx];
        return { maf: snp.maf, beta };
      });
      this.stats = populationStats(this.pool);
    } else if (!this.ablated && this._fullPool) {
      this.pool = this._fullPool;
      this._fullPool = null;
      this.stats = populationStats(this.pool);
    }
    if (this.parents) this.harvest();
    this.emit('configChanged', { ablated: this.ablated });
  }

  selectedIndex() {
    if (!this.embryos.length) return -1;
    let bestIdx = 0, bestScore = -Infinity;
    for (let i = 0; i < this.embryos.length; i++) {
      const score = this._scoreEmbryo(this.embryos[i]);
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    }
    return bestIdx;
  }

  _scoreEmbryo(embryo) {
    let s = 0;
    for (let t = 0; t < TRAITS.length; t++) {
      const tr = TRAITS[t];
      const sign = tr.direction === 'lower' ? -1 : 1;
      s += (this.weights[tr.key] ?? 0) * sign * embryo.zPgs[t];
    }
    return s;
  }
}
