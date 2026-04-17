// state-machine.mjs — Canvas renderer for the proofreading state graph.

const NODES = {
  C0:       { x: 0.10, y: 0.50, label: 'C0\nempty' },
  C1:       { x: 0.35, y: 0.50, label: 'C1\ninit. binding' },
  C2:       { x: 0.60, y: 0.50, label: 'C2\npost-GTP' },
  Accepted: { x: 0.85, y: 0.30, label: 'Accepted' },
  Rejected: { x: 0.85, y: 0.70, label: 'Rejected' },
};
const CLASS_COLORS = { cognate: '#4ade80', near: '#f59e0b', non: '#f87171' };
const EDGES = [
  ['C0','C1'], ['C1','C2'], ['C1','Rejected'],
  ['C2','Accepted'], ['C2','Rejected'],
];

export function wireStateMachine(sim) {
  const canvas = document.getElementById('state-canvas');
  const ctx = canvas.getContext('2d');
  const particles = [];
  let speedFactor = sim.speedFactor;

  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    canvas.width = r.width * dpr;
    canvas.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function nodePos(name) {
    const n = NODES[name];
    const r = canvas.getBoundingClientRect();
    return { x: n.x * r.width, y: n.y * r.height };
  }

  function drawFrame() {
    const r = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, r.width, r.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    for (const [a, b] of EDGES) {
      const pa = nodePos(a), pb = nodePos(b);
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    }
    for (const [name, n] of Object.entries(NODES)) {
      const p = nodePos(name);
      ctx.beginPath(); ctx.arc(p.x, p.y, 28, 0, Math.PI * 2);
      ctx.fillStyle = '#15151d'; ctx.fill();
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#e8e8ec';
      ctx.font = '11px ui-sans-serif';
      ctx.textAlign = 'center';
      const lines = n.label.split('\n');
      lines.forEach((line, i) => ctx.fillText(line, p.x, p.y + 4 + i * 12));
    }
    const now = performance.now();
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      const t = Math.min(1, (now - p.startAt) / p.durationMs);
      const from = nodePos(p.from), to = nodePos(p.to);
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = CLASS_COLORS[p.klass] || '#fff';
      ctx.fill();
      if (t >= 1) particles.splice(i, 1);
    }
    requestAnimationFrame(drawFrame);
  }
  requestAnimationFrame(drawFrame);

  sim.on('decodingEvent', ({ result }) => {
    const klass = result.acceptedClass ??
      (result.events[0]?.startsWith('bind_') ? result.events[0].slice(5) : 'cognate');
    const hops = translateEvents(result.events);
    const travel = 200 / Math.max(speedFactor * 40, 0.05); // ms per hop
    let delay = 0;
    for (const hop of hops) {
      setTimeout(() => {
        particles.push({
          from: hop.from, to: hop.to, klass,
          startAt: performance.now(), durationMs: travel,
        });
      }, delay);
      delay += travel;
    }
  });

  sim.on('speedChanged', (v) => { speedFactor = v; });
}

function translateEvents(events) {
  const hops = [];
  for (const ev of events) {
    if (ev.startsWith('bind_')) hops.push({ from: 'C0', to: 'C1' });
    else if (ev === 'forward_1') hops.push({ from: 'C1', to: 'C2' });
    else if (ev === 'reject_1')  hops.push({ from: 'C1', to: 'Rejected' }, { from: 'Rejected', to: 'C0' });
    else if (ev === 'accept')    hops.push({ from: 'C2', to: 'Accepted' });
    else if (ev === 'reject_2')  hops.push({ from: 'C2', to: 'Rejected' }, { from: 'Rejected', to: 'C0' });
  }
  return hops;
}
