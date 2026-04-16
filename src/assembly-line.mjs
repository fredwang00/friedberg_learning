// assembly-line.mjs — top-band SVG: ribosome on mRNA + growing chain.

import { clearNode, svgEl } from './dom-utils.mjs';
import { codonAt, countCodons } from './mrna.mjs';
import { CODON_TABLE } from './trna-data.mjs';

const CODON_W = 18;
const CODON_H = 22;
const CHAIN_Y = 60;
const RIBOSOME_X = 300;

export function wireAssemblyLine(sim) {
  const svg = document.getElementById('assembly-svg');
  let mrna = sim.mrna;
  let codonIndex = 0;
  let chain = [];

  draw();

  sim.on('codonAccepted', ({ codonIndex: ci, result }) => {
    codonIndex = ci + 1;
    const codon = codonAt(mrna, ci % countCodons(mrna));
    const aa = CODON_TABLE[codon]?.aa ?? '?';
    chain.push({ aa, klass: result.acceptedClass });
    if (chain.length > 60) chain.shift();
    draw();
  });

  sim.on('mrnaChanged', (seq) => { mrna = seq; codonIndex = 0; chain = []; draw(); });

  function draw() {
    clearNode(svg);
    const N = countCodons(mrna);
    const currentIndex = codonIndex % N;
    const start = Math.max(0, currentIndex - 5);
    for (let i = 0; i < 16 && start + i < N; i++) {
      const ci = start + i;
      const codon = codonAt(mrna, ci);
      const g = svgEl('g', { transform: `translate(${RIBOSOME_X - 5 * CODON_W + i * CODON_W}, 20)` });
      g.appendChild(svgEl('rect', {
        width: CODON_W - 2, height: CODON_H, rx: 3,
        fill: ci < currentIndex ? 'var(--muted)' : 'var(--panel)',
        stroke: ci === currentIndex ? 'var(--accent)' : 'transparent',
        'stroke-width': 2,
      }));
      const txt = svgEl('text', {
        x: (CODON_W - 2) / 2, y: 15, 'text-anchor': 'middle',
        'font-size': '10', fill: 'var(--fg)',
      });
      txt.textContent = codon;
      g.appendChild(txt);
      svg.appendChild(g);
    }
    svg.appendChild(svgEl('circle', {
      cx: RIBOSOME_X + CODON_W / 2, cy: 30, r: 18,
      fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2,
    }));
    for (let i = 0; i < chain.length; i++) {
      const { aa, klass } = chain[i];
      const x = RIBOSOME_X + CODON_W / 2 + (i - chain.length + 1) * 14;
      svg.appendChild(svgEl('circle', {
        cx: x, cy: CHAIN_Y, r: 6,
        fill: klass === 'near' ? 'var(--accent-near)' : 'var(--accent-cognate)',
      }));
      const t = svgEl('text', {
        x, y: CHAIN_Y + 3, 'text-anchor': 'middle',
        'font-size': '9', fill: 'var(--bg)',
      });
      t.textContent = aa;
      svg.appendChild(t);
    }
  }
}
