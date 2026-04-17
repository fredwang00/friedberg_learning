// observables.mjs — bottom-row displays. Subscribes to sim events.

import { clearNode, svgEl } from './dom-utils.mjs';

const PARETO_KEY = 'ribosome-proofreading.pareto.v1';

export function wireObservables(sim) {
  const errEl = document.getElementById('error-counter');
  const gtpEl = document.getElementById('gtp-tax');
  const pieSvg = document.getElementById('pie-svg');
  const histSvg = document.getElementById('hist-svg');
  const paretoSvg = document.getElementById('pareto-svg');
  const sanityEl = document.getElementById('sanity-report');

  const paretoDots = loadPareto();
  renderPareto();

  sim.on('batchComplete', (summary) => {
    errEl.textContent = `error rate: ${summary.errorRate.toExponential(2)}`;
    gtpEl.textContent = `GTP/aa: ${summary.gtpTax.toFixed(2)}`;
    renderPie(summary.eventCounts);
    renderHistogram(summary.decodingTimes);
    addParetoDot(summary);
  });

  let running = { accepted: 0, miss: 0, gtp: 0 };
  sim.on('codonAccepted', ({ result }) => {
    running.accepted++;
    if (result.acceptedClass === 'near') running.miss++;
    running.gtp += result.gtpCount;
    if (running.accepted % 10 === 0) {
      errEl.textContent = `error rate (live): ${(running.miss / running.accepted).toExponential(2)}`;
      gtpEl.textContent = `GTP/aa (live): ${(running.gtp / running.accepted).toFixed(2)}`;
    }
  });
  sim.on('configChanged', () => { running = { accepted: 0, miss: 0, gtp: 0 }; });

  function renderPie(counts) {
    clearNode(pieSvg);
    const total = counts.accept + counts.reject_1 + counts.reject_2;
    if (total === 0) return;
    const slices = [
      { v: counts.accept,   color: 'var(--accent-cognate)' },
      { v: counts.reject_1, color: 'var(--accent-near)' },
      { v: counts.reject_2, color: 'var(--accent-non)' },
    ];
    let angle = -Math.PI / 2;
    const cx = 60, cy = 60, r = 50;
    for (const s of slices) {
      const sweep = (s.v / total) * Math.PI * 2;
      const x1 = cx + r * Math.cos(angle);
      const y1 = cy + r * Math.sin(angle);
      angle += sweep;
      const x2 = cx + r * Math.cos(angle);
      const y2 = cy + r * Math.sin(angle);
      const large = sweep > Math.PI ? 1 : 0;
      const d = `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large},1 ${x2},${y2} Z`;
      pieSvg.appendChild(svgEl('path', { d, fill: s.color }));
    }
  }

  function renderHistogram(decodingTimes) {
    clearNode(histSvg);
    const bins = 20;
    const all = [...decodingTimes.cognate, ...decodingTimes.near];
    if (all.length === 0) return;
    const lo = Math.log10(Math.max(1e-6, Math.min(...all)));
    const hi = Math.log10(Math.max(...all, Math.pow(10, lo) * 1.001 + 1e-6));
    const span = hi - lo || 1;
    const binFor = (t) => Math.min(bins - 1, Math.max(0, Math.floor((Math.log10(t) - lo) / span * bins)));
    const counts = { cognate: new Array(bins).fill(0), near: new Array(bins).fill(0) };
    for (const t of decodingTimes.cognate) counts.cognate[binFor(t)]++;
    for (const t of decodingTimes.near)    counts.near[binFor(t)]++;
    const maxC = Math.max(1, ...counts.cognate, ...counts.near);
    const W = 260, H = 110;
    const drawSeries = (series, color) => {
      for (let i = 0; i < bins; i++) {
        if (!series[i]) continue;
        const x = (i / bins) * W;
        const bh = (series[i] / maxC) * (H - 20);
        histSvg.appendChild(svgEl('rect', {
          x, y: H - bh - 10, width: W / bins - 1, height: bh,
          fill: color, opacity: '0.7',
        }));
      }
    };
    drawSeries(counts.cognate, 'var(--accent-cognate)');
    drawSeries(counts.near,    'var(--accent-near)');
  }

  function renderPareto() {
    clearNode(paretoSvg);
    const W = 360, H = 180, pad = 24;
    if (paretoDots.length === 0) return;
    const xs = paretoDots.map(d => d.speed);
    const ys = paretoDots.map(d => d.error);
    const xmax = Math.max(...xs), xmin = 0;
    const ymin = Math.max(Math.min(...ys) * 0.5, 1e-6);
    const ymax = Math.max(...ys, 1e-2);
    const lx = (v) => pad + (v - xmin) / (xmax - xmin + 1e-9) * (W - 2 * pad);
    const ly = (v) => H - pad - (Math.log10(v) - Math.log10(ymin)) / (Math.log10(ymax) - Math.log10(ymin) + 1e-9) * (H - 2 * pad);
    for (const d of paretoDots) {
      paretoSvg.appendChild(svgEl('circle', {
        cx: lx(d.speed), cy: ly(d.error), r: 3, fill: styleFor(d),
      }));
    }
  }

  function styleFor(d) {
    if (d.tag === 'antibiotic') return 'var(--accent-non)';
    if (d.tag === 'ablated')    return 'var(--muted)';
    return 'var(--accent-cognate)';
  }

  function addParetoDot(summary) {
    const c = summary.configSnapshot;
    const tag = c.antibiotic ? 'antibiotic' : c.ablate_checkpoint_2 ? 'ablated' : 'f-slider';
    paretoDots.push({
      speed: summary.speed,
      error: Math.max(summary.errorRate, 1e-6),
      tag,
      config: c,
    });
    if (paretoDots.length > 200) paretoDots.shift();
    savePareto();
    renderPareto();
  }

  function loadPareto() {
    try {
      const raw = localStorage.getItem(PARETO_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  function savePareto() {
    try { localStorage.setItem(PARETO_KEY, JSON.stringify(paretoDots)); }
    catch {}
  }

  function renderSanity(report) {
    clearNode(sanityEl);
    const header = document.createElement('h4');
    header.textContent = 'Sanity checks';
    sanityEl.appendChild(header);
    for (const [name, r] of Object.entries(report)) {
      const line = document.createElement('div');
      line.textContent = `${r.passed ? '✅' : '❌'} ${name}: ${r.message}`;
      sanityEl.appendChild(line);
    }
  }

  return {
    clearPareto() {
      paretoDots.length = 0;
      savePareto();
      renderPareto();
    },
    renderSanity,
  };
}
