// sim.mjs — orchestrator. Owns shared sim-time, manages event emission,
// and provides stream vs batch run modes.

import { simulateCodon, defaultConfig } from './kinetics.mjs';
import { buildClassMatrix, classConcentrations } from './trna-classify.mjs';
import { DEFAULT_MRNA } from './trna-data.mjs';
import { codonAt, countCodons } from './mrna.mjs';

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

export class Sim {
  constructor() {
    this.config = defaultConfig();
    this.classMatrix = buildClassMatrix();
    this.mrna = DEFAULT_MRNA;
    this.simTime = 0;
    this.listeners = {};
    this.running = false;
    this.streamHandle = null;
    this.speedFactor = 0.025; // 40× slowed default
  }

  on(eventName, fn) {
    (this.listeners[eventName] ??= new Set()).add(fn);
    return () => this.listeners[eventName].delete(fn);
  }

  emit(eventName, payload) {
    this.listeners[eventName]?.forEach(fn => fn(payload));
  }

  setConfig(partial) {
    this.config = { ...this.config, ...partial };
    this.emit('configChanged', this.config);
  }

  setMrna(seq) {
    this.mrna = seq;
    this.emit('mrnaChanged', seq);
  }

  async runBatch({ n, seed = Date.now() }) {
    const rng = mulberry32(seed);
    const numCodons = countCodons(this.mrna);
    let accepted = 0, misincorporations = 0;
    let totalSimTime = 0, totalGtp = 0;
    const decodingTimes = { cognate: [], near: [] };
    const eventCounts = { reject_1: 0, reject_2: 0, accept: 0 };

    const CHUNK = 200;
    for (let i = 0; i < n; i++) {
      const codon = codonAt(this.mrna, i % numCodons);
      const conc = classConcentrations(codon, this.classMatrix);
      const r = simulateCodon({ concentrations: conc, config: this.config, rng });
      if (r.accepted) {
        accepted++;
        if (r.acceptedClass === 'near') misincorporations++;
        totalSimTime += r.dt;
        totalGtp += r.gtpCount;
        decodingTimes[r.acceptedClass].push(r.dt);
        eventCounts.accept++;
        eventCounts.reject_1 += r.events.filter(e => e === 'reject_1').length;
        eventCounts.reject_2 += r.events.filter(e => e === 'reject_2').length;
        this.simTime += r.dt;
        this.emit('decodingEvent', { codonIndex: i, result: r });
        this.emit('codonAccepted', { codonIndex: i, result: r, simTime: this.simTime });
      }
      if (i % CHUNK === CHUNK - 1) await new Promise(res => setTimeout(res, 0));
    }
    const summary = {
      n, accepted, misincorporations,
      failed: n - accepted,
      totalSimTime,
      speed: accepted / totalSimTime,
      errorRate: accepted > 0 ? misincorporations / accepted : 0,
      gtpTax: accepted > 0 ? totalGtp / accepted : 0,
      decodingTimes,
      eventCounts,
      configSnapshot: { ...this.config },
    };
    this.emit('batchComplete', summary);
    return summary;
  }

  /** rAF-paced stream mode: one decoding event at a time, animated.
   *  speedFactor: wall-time ratio — 1 = real-time (~20 codons/sec), 0.025 = ~40× slow. */
  startStream({ seed = Date.now() } = {}) {
    if (this.running) return;
    this.running = true;
    const rng = mulberry32(seed);
    const numCodons = countCodons(this.mrna);
    let i = 0;
    let pendingEvent = null;
    let pendingUntil = 0;
    const tick = (now) => {
      if (!this.running) return;
      if (!pendingEvent) {
        const codon = codonAt(this.mrna, i % numCodons);
        const conc = classConcentrations(codon, this.classMatrix);
        const result = simulateCodon({ concentrations: conc, config: this.config, rng });
        pendingEvent = { codonIndex: i, result };
        pendingUntil = now + (result.dt * 1000) / this.speedFactor;
        this.emit('decodingEvent', pendingEvent);
      }
      if (now >= pendingUntil) {
        this.simTime += pendingEvent.result.dt;
        this.emit('codonAccepted', {
          codonIndex: pendingEvent.codonIndex,
          result: pendingEvent.result,
          simTime: this.simTime,
        });
        pendingEvent = null;
        i++;
      }
      this.streamHandle = requestAnimationFrame(tick);
    };
    this.streamHandle = requestAnimationFrame(tick);
  }

  pauseStream() {
    this.running = false;
    if (this.streamHandle) cancelAnimationFrame(this.streamHandle);
  }

  setSpeedFactor(v) {
    this.speedFactor = v;
    this.emit('speedChanged', v);
  }
}
