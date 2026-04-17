// parents.mjs — top-band renderer: two parent cards + action buttons.

import { clearNode, el, svgEl } from './dom-utils.mjs';
import { TRAITS } from './trait-config.mjs';

export function wireParents(sim, { onHarvest, onResample }) {
  const host = document.getElementById('parents');

  function draw() {
    clearNode(host);
    const row = el('div', { className: 'parents-row' });
    row.appendChild(renderCard('Parent A', sim.parentsZ?.A));
    row.appendChild(renderCard('Parent B', sim.parentsZ?.B));
    const actions = el('div', { className: 'parents-actions' }, [
      el('button', { onclick: () => { onHarvest?.(); } }, ['Harvest 15 embryos']),
      el('button', { onclick: () => { onResample?.(); } }, ['Resample parents']),
    ]);
    row.appendChild(actions);
    host.appendChild(row);
  }

  function renderCard(title, zVec) {
    const card = el('div', { className: 'parent-card' });
    card.appendChild(el('h3', { textContent: title }));
    if (!zVec) {
      card.appendChild(el('div', { textContent: '—' }));
      return card;
    }
    const svg = svgEl('svg', { width: 280, height: 80, viewBox: '0 0 280 80' });
    for (let t = 0; t < TRAITS.length; t++) {
      const z = zVec[t];
      const x = 10 + t * 44;
      const mid = 40;
      const h = Math.min(30, Math.abs(z) * 15);
      const favorable = TRAITS[t].direction === 'lower' ? z < 0 : z > 0;
      const color = favorable ? 'var(--accent-good)' : 'var(--accent-bad)';
      const bar = svgEl('rect', {
        x, y: z > 0 ? mid - h : mid, width: 36, height: h, fill: color,
      });
      svg.appendChild(bar);
      const label = svgEl('text', {
        x: x + 18, y: 75, 'text-anchor': 'middle', 'font-size': '9', fill: 'var(--fg)',
      });
      label.textContent = TRAITS[t].key;
      svg.appendChild(label);
    }
    card.appendChild(svg);
    return card;
  }

  sim.on('parentsChanged', draw);
  sim.on('cohortChanged', draw);
  draw();
}
