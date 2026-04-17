// grid.mjs — middle-stage embryo × trait heatmap.

import { clearNode, svgEl } from './dom-utils.mjs';
import { TRAITS } from './trait-config.mjs';

const ROW_H = 22;
const COL_W = 90;
const LEFT_GUTTER = 40;
const TOP_GUTTER = 24;

function cellColor(z, direction) {
  const favorable = direction === 'lower' ? -z : z;
  const mag = Math.min(1, Math.abs(favorable) / 3);
  if (favorable >= 0) return `rgba(74, 222, 128, ${0.15 + 0.7 * mag})`;
  return `rgba(248, 113, 113, ${0.15 + 0.7 * mag})`;
}

export function wireGrid(sim) {
  const host = document.getElementById('grid');

  function draw() {
    clearNode(host);
    const embryos = sim.embryos;
    if (!embryos.length) return;
    const selIdx = sim.selectedIndex();
    const W = LEFT_GUTTER + COL_W * TRAITS.length;
    const H = TOP_GUTTER + ROW_H * embryos.length;
    const svg = svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` });

    for (let t = 0; t < TRAITS.length; t++) {
      const x = LEFT_GUTTER + t * COL_W + COL_W / 2;
      const tx = svgEl('text', {
        x, y: 16, 'text-anchor': 'middle', 'font-size': '11', fill: 'var(--fg)',
      });
      tx.textContent = TRAITS[t].label;
      svg.appendChild(tx);
    }

    for (let e = 0; e < embryos.length; e++) {
      const y = TOP_GUTTER + e * ROW_H;
      const isSel = e === selIdx;
      if (isSel) {
        svg.appendChild(svgEl('rect', {
          x: 0, y, width: W, height: ROW_H, fill: 'rgba(74,222,128,0.08)',
          stroke: 'var(--accent)', 'stroke-width': 1,
        }));
      }
      const idx = svgEl('text', {
        x: LEFT_GUTTER - 6, y: y + 15, 'text-anchor': 'end',
        'font-size': '11', fill: 'var(--fg)',
      });
      idx.textContent = `#${e + 1}`;
      svg.appendChild(idx);
      const zVec = sim.showPhenotypeNoise ? embryos[e].realizedZ : embryos[e].zPgs;
      for (let t = 0; t < TRAITS.length; t++) {
        const z = zVec[t];
        const x = LEFT_GUTTER + t * COL_W + 2;
        svg.appendChild(svgEl('rect', {
          x, y: y + 2, width: COL_W - 4, height: ROW_H - 4,
          fill: cellColor(z, TRAITS[t].direction), rx: 3,
        }));
        const zTxt = svgEl('text', {
          x: x + (COL_W - 4) / 2, y: y + 16, 'text-anchor': 'middle',
          'font-size': '10', fill: 'var(--fg)',
        });
        zTxt.textContent = z.toFixed(2);
        svg.appendChild(zTxt);
      }
    }
    host.appendChild(svg);
  }

  sim.on('cohortChanged', draw);
  sim.on('weightsChanged', draw);
  sim.on('configChanged', draw);
  draw();
}
