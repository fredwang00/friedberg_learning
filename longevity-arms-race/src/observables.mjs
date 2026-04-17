// observables.mjs — gap, per-allele table, adoption sparkline, sanity report.

import { clearNode, el, svgEl } from './dom-utils.mjs';
import { ALLELES } from './alleles-data.mjs';

export function wireObservables(sim) {
  const gapHost    = document.getElementById('final-gap');
  const tableHost  = document.getElementById('allele-table');
  const sparkHost  = document.getElementById('adoption-sparkline');
  const sanityHost = document.getElementById('sanity-report');

  function drawGap(history) {
    clearNode(gapHost);
    gapHost.appendChild(el('h4', { textContent: 'Final lifespan gap' }));
    if (!history || history.length < 2) {
      gapHost.appendChild(el('div', { textContent: '(run sim to populate)' }));
      return;
    }
    const last = history[history.length - 1];
    const delta = last.meanLifespanA - last.meanLifespanB;
    gapHost.appendChild(el('div', {
      textContent: `gen ${history.length - 1}: A = ${last.meanLifespanA.toFixed(2)}y, B = ${last.meanLifespanB.toFixed(2)}y, Δ = ${delta >= 0 ? '+' : ''}${delta.toFixed(2)}y`,
    }));
  }

  function drawTable(history) {
    clearNode(tableHost);
    tableHost.appendChild(el('h4', { textContent: 'Per-allele frequency' }));
    if (!history || history.length < 2) return;
    const first = history[0], last = history[history.length - 1];
    const tbl = el('table', { className: 'allele-tbl' });
    const hdr = el('tr', {}, [
      el('th', { textContent: 'locus' }),
      el('th', { textContent: 'init' }),
      el('th', { textContent: 'A end' }),
      el('th', { textContent: 'B end' }),
      el('th', { textContent: 'Δ (A)' }),
    ]);
    tbl.appendChild(hdr);
    for (let i = 0; i < ALLELES.length; i++) {
      const deltaA = last.freqA[i] - first.freqA[i];
      const row = el('tr', {}, [
        el('td', { textContent: ALLELES[i].locus }),
        el('td', { textContent: first.freqA[i].toFixed(3) }),
        el('td', { textContent: last.freqA[i].toFixed(3) }),
        el('td', { textContent: last.freqB[i].toFixed(3) }),
        el('td', { textContent: (deltaA >= 0 ? '+' : '') + deltaA.toFixed(3) }),
      ]);
      tbl.appendChild(row);
    }
    tableHost.appendChild(tbl);
  }

  function drawSparkline(history) {
    clearNode(sparkHost);
    sparkHost.appendChild(el('h4', { textContent: 'Pop B defector fraction' }));
    if (!history || history.length < 2) return;
    const W = 320, H = 40;
    const svg = svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
    const pts = history.map((h, i) => `${(i / (history.length - 1)) * W},${H - h.defectorFrac * H}`).join(' ');
    svg.appendChild(svgEl('polyline', { points: pts, fill: 'none', stroke: 'var(--accent-warn)', 'stroke-width': 2 }));
    sparkHost.appendChild(svg);
    sparkHost.appendChild(el('div', {
      textContent: `final ${(history[history.length - 1].defectorFrac * 100).toFixed(1)}% defected`,
      className: 'caption',
    }));
  }

  function renderSanity(report) {
    clearNode(sanityHost);
    sanityHost.appendChild(el('h4', { textContent: 'Sanity checks' }));
    for (const [name, r] of Object.entries(report)) {
      sanityHost.appendChild(el('div', { textContent: `${r.passed ? '✅' : '❌'} ${name}: ${r.message}` }));
    }
  }

  function drawAll(history) {
    drawGap(history);
    drawTable(history);
    drawSparkline(history);
  }

  sim.on('generationAdvanced', () => drawAll(sim.history));
  sim.on('simComplete', drawAll);
  drawAll(sim.history);

  return { renderSanity };
}
