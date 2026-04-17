// allele-bars.mjs — top band renderer for per-locus allele frequencies.

import { clearNode, el, svgEl } from './dom-utils.mjs';
import { ALLELES } from './alleles-data.mjs';

export function wireAlleleBars(sim) {
  const host = document.getElementById('allele-bars');

  function draw(snap) {
    clearNode(host);
    const row = el('div', { className: 'allele-bars-row' });
    row.appendChild(renderPop('Pop A (selecting)', snap?.freqA, 'var(--accent-pop-a)'));
    row.appendChild(renderPop('Pop B', snap?.freqB, 'var(--accent-pop-b)'));
    host.appendChild(row);
  }

  function renderPop(title, freq, color) {
    const card = el('div', { className: 'allele-bars-card' });
    card.appendChild(el('h3', { textContent: title }));
    if (!freq) {
      card.appendChild(el('div', { textContent: '(run simulation to populate)' }));
      return card;
    }
    const svg = svgEl('svg', { width: 520, height: 140, viewBox: '0 0 520 140' });
    for (let i = 0; i < ALLELES.length; i++) {
      const y = 8 + i * 18;
      const label = svgEl('text', {
        x: 0, y: y + 12, 'font-size': '10', fill: 'var(--fg)',
      });
      label.textContent = `${ALLELES[i].locus} ${ALLELES[i].variant.slice(0, 12)}`;
      svg.appendChild(label);
      svg.appendChild(svgEl('rect', {
        x: 160, y, width: 320, height: 12, fill: 'var(--muted)', opacity: '0.3', rx: 2,
      }));
      svg.appendChild(svgEl('rect', {
        x: 160, y, width: 320 * freq[i], height: 12, fill: color, rx: 2,
      }));
      const val = svgEl('text', {
        x: 490, y: y + 12, 'font-size': '10', fill: 'var(--fg)', 'text-anchor': 'end',
      });
      val.textContent = freq[i].toFixed(2);
      svg.appendChild(val);
    }
    card.appendChild(svg);
    return card;
  }

  sim.on('generationAdvanced', ({ snapshot }) => draw(snapshot));
  sim.on('simComplete', (history) => draw(history[history.length - 1]));
  draw(sim.history?.[sim.history.length - 1]);
}
