// lifespan-plot.mjs — two-line trajectory of mean median lifespan per generation.

import { clearNode, svgEl } from './dom-utils.mjs';

export function wireLifespanPlot(sim) {
  const host = document.getElementById('lifespan-plot');

  function draw(history) {
    clearNode(host);
    if (!history || history.length < 2) return;
    const W = 880, H = 320, padL = 50, padR = 20, padT = 20, padB = 40;
    const svg = svgEl('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet' });
    const xs = history.map((_, i) => i);
    const ysA = history.map(h => h.meanLifespanA);
    const ysB = history.map(h => h.meanLifespanB);
    const yMin = Math.floor(Math.min(...ysA, ...ysB) - 1);
    const yMax = Math.ceil(Math.max(...ysA, ...ysB) + 1);
    const sx = (i) => padL + (i / (xs.length - 1)) * (W - padL - padR);
    const sy = (v) => H - padB - ((v - yMin) / (yMax - yMin)) * (H - padT - padB);

    svg.appendChild(svgEl('line', { x1: padL, y1: H - padB, x2: W - padR, y2: H - padB, stroke: 'var(--muted)' }));
    svg.appendChild(svgEl('line', { x1: padL, y1: padT, x2: padL, y2: H - padB, stroke: 'var(--muted)' }));
    for (let v = yMin; v <= yMax; v += 2) {
      const y = sy(v);
      svg.appendChild(svgEl('line', { x1: padL - 4, y1: y, x2: padL, y2: y, stroke: 'var(--muted)' }));
      const t = svgEl('text', { x: padL - 8, y: y + 4, 'text-anchor': 'end', 'font-size': '10', fill: 'var(--fg)' });
      t.textContent = `${v}`;
      svg.appendChild(t);
    }
    const xLabel = svgEl('text', {
      x: (padL + W - padR) / 2, y: H - 8, 'text-anchor': 'middle',
      'font-size': '11', fill: 'var(--fg)',
    });
    xLabel.textContent = 'generation';
    svg.appendChild(xLabel);
    const yLabel = svgEl('text', {
      x: -H / 2, y: 12, 'text-anchor': 'middle', transform: 'rotate(-90)',
      'font-size': '11', fill: 'var(--fg)',
    });
    yLabel.textContent = 'mean median lifespan (yr)';
    svg.appendChild(yLabel);

    const gapPts = xs.map(i => `${sx(i)},${sy(ysA[i])}`).join(' ') + ' ' +
                   xs.slice().reverse().map(i => `${sx(i)},${sy(ysB[i])}`).join(' ');
    svg.appendChild(svgEl('polygon', {
      points: gapPts, fill: 'var(--accent-pop-a)', opacity: '0.12',
    }));

    const pathA = xs.map((i, idx) => `${idx === 0 ? 'M' : 'L'}${sx(i)},${sy(ysA[i])}`).join(' ');
    svg.appendChild(svgEl('path', { d: pathA, stroke: 'var(--accent-pop-a)', fill: 'none', 'stroke-width': 2 }));
    const pathB = xs.map((i, idx) => `${idx === 0 ? 'M' : 'L'}${sx(i)},${sy(ysB[i])}`).join(' ');
    svg.appendChild(svgEl('path', { d: pathB, stroke: 'var(--accent-pop-b)', fill: 'none', 'stroke-width': 2 }));

    const legendA = svgEl('text', { x: W - padR - 120, y: padT + 12, 'font-size': '11', fill: 'var(--accent-pop-a)' });
    legendA.textContent = '● Pop A (selecting)';
    const legendB = svgEl('text', { x: W - padR - 120, y: padT + 28, 'font-size': '11', fill: 'var(--accent-pop-b)' });
    legendB.textContent = '● Pop B';
    svg.appendChild(legendA);
    svg.appendChild(legendB);

    host.appendChild(svg);
  }

  sim.on('simComplete', draw);
  sim.on('generationAdvanced', () => draw(sim.history));
  draw(sim.history);
}
