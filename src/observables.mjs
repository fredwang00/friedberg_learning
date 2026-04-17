// observables.mjs — selected detail, surprise callouts, variance plot, sanity report.

import { clearNode, el, svgEl } from './dom-utils.mjs';
import { TRAITS } from './trait-config.mjs';
import { zToContinuous, zToRisk, computePercentile } from './traits.mjs';
import { detectSurprise, sharedSnps } from './pleiotropy.mjs';

export function wireObservables(sim) {
  const detailHost = document.getElementById('selected-detail');
  const surpriseHost = document.getElementById('surprise');
  const varianceHost = document.getElementById('variance-plot');
  const sanityHost = document.getElementById('sanity-report');

  function drawDetail() {
    clearNode(detailHost);
    detailHost.appendChild(el('h4', { textContent: 'Selected embryo' }));
    if (!sim.embryos.length) return;
    const sel = sim.embryos[sim.selectedIndex()];
    const z = sim.showPhenotypeNoise ? sel.realizedZ : sel.zPgs;
    const tbl = el('table', { className: 'detail-tbl' });
    for (let t = 0; t < TRAITS.length; t++) {
      const tr = TRAITS[t];
      const favorability = tr.direction === 'lower' ? -z[t] : z[t];
      const row = el('tr', {}, [
        el('td', { textContent: tr.label }),
        el('td', { textContent: `z=${z[t].toFixed(2)}` }),
        el('td', { textContent: displayValue(tr, z[t]) }),
        el('td', { textContent: `${(computePercentile(favorability) * 100).toFixed(0)}%ile` }),
      ]);
      tbl.appendChild(row);
    }
    detailHost.appendChild(tbl);
  }

  function displayValue(trait, z) {
    if (trait.scale === 'risk') {
      return `${(zToRisk(z, trait) * 100).toFixed(1)}%`;
    }
    return zToContinuous(z, trait).toFixed(1);
  }

  function drawSurprise(prevZ, newZ, changed) {
    clearNode(surpriseHost);
    surpriseHost.appendChild(el('h4', { textContent: 'Pleiotropic shifts' }));
    if (!prevZ || !newZ || !changed || Object.keys(changed).length === 0) {
      surpriseHost.appendChild(el('div', { textContent: '(adjust a weight to see which other traits move)' }));
      return;
    }
    const surprises = detectSurprise(prevZ, newZ, changed);
    if (!surprises.length) {
      surpriseHost.appendChild(el('div', { textContent: 'No significant shifts.' }));
      return;
    }
    for (const s of surprises) {
      const changedKey = Object.keys(changed)[0];
      const changedIdx = TRAITS.findIndex(t => t.key === changedKey);
      const thisIdx = TRAITS.findIndex(t => t.key === s.key);
      const shared = sharedSnps(sim.pool, changedIdx, thisIdx);
      const line = el('div', { textContent:
        `${s.label}: z shifted ${s.delta >= 0 ? '+' : ''}${s.delta.toFixed(2)} (${shared.length} SNPs shared with ${TRAITS[changedIdx].label})` });
      surpriseHost.appendChild(line);
    }
  }

  function drawVariance() {
    clearNode(varianceHost);
    varianceHost.appendChild(el('h4', { textContent: 'Sibling vs population variance' }));
    if (!sim.embryos.length) return;
    const W = 360, H = 100;
    const svg = svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
    const barH = 12;
    for (let t = 0; t < TRAITS.length; t++) {
      const zs = sim.embryos.map(e => e.zPgs[t]);
      const m = zs.reduce((a, b) => a + b, 0) / zs.length;
      const v = zs.reduce((a, b) => a + (b - m) * (b - m), 0) / zs.length;
      const sibSd = Math.sqrt(v);
      const y = 8 + t * 14;
      svg.appendChild(svgEl('rect', { x: 80, y, width: 200, height: barH, fill: 'var(--muted)', opacity: '0.4' }));
      svg.appendChild(svgEl('rect', { x: 80, y, width: Math.min(200, 200 * sibSd), height: barH, fill: 'var(--accent)' }));
      const label = svgEl('text', { x: 76, y: y + 10, 'text-anchor': 'end', 'font-size': '10', fill: 'var(--fg)' });
      label.textContent = TRAITS[t].key;
      svg.appendChild(label);
      const val = svgEl('text', { x: 290, y: y + 10, 'font-size': '10', fill: 'var(--fg)' });
      val.textContent = sibSd.toFixed(2);
      svg.appendChild(val);
    }
    const note = el('div', {
      textContent: 'Accent = sibling SD. Gray = population SD (=1). Expect sibling ≈ √0.5 ≈ 0.71.',
      className: 'caption',
    });
    varianceHost.appendChild(svg);
    varianceHost.appendChild(note);
  }

  function renderSanity(report) {
    clearNode(sanityHost);
    sanityHost.appendChild(el('h4', { textContent: 'Sanity checks' }));
    for (const [name, r] of Object.entries(report)) {
      sanityHost.appendChild(el('div', { textContent: `${r.passed ? '✅' : '❌'} ${name}: ${r.message}` }));
    }
  }

  sim.on('cohortChanged', () => {
    drawDetail();
    drawSurprise(null, null, null);
    drawVariance();
  });
  sim.on('weightsChanged', ({ changed, prevSelectedZ, newSelectedZ }) => {
    drawSurprise(prevSelectedZ, newSelectedZ, changed);
    drawDetail();
    drawVariance();
  });
  sim.on('configChanged', () => {
    drawDetail();
    drawVariance();
  });

  // Initial draw: main.mjs harvests the cohort before wiring, so the first
  // cohortChanged event fires into no listeners. Populate now.
  drawDetail();
  drawSurprise(null, null, null);
  drawVariance();

  return { renderSanity };
}
