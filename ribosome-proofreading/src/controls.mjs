// controls.mjs — read DOM inputs, push config to Sim.

export function wireControls(sim, { onRunBatch, onRunSanity, onClearPareto }) {
  const byId = (id) => document.getElementById(id);
  const on = (id, ev, fn) => byId(id).addEventListener(ev, fn);

  function pushConfig() {
    const f1 = Math.pow(10, +byId('f1').value);
    const f2 = Math.pow(10, +byId('f2').value);
    const Tscale = Math.pow(10, +byId('Tscale').value);
    const antibiotic = byId('antibiotic').value || null;
    const ablate_checkpoint_2 = byId('ablate').checked;
    sim.setConfig({ f1, f2, T_scale: Tscale, antibiotic, ablate_checkpoint_2 });
    byId('f1-val').textContent = `${f1.toFixed(f1 < 10 ? 1 : 0)}×`;
    byId('f2-val').textContent = `${f2.toFixed(f2 < 10 ? 1 : 0)}×`;
    byId('Tscale-val').textContent = `${Tscale.toFixed(2)}×`;
  }

  function pushSpeed() {
    const v = +byId('speed').value;
    const slow = Math.pow(10, v);
    sim.setSpeedFactor(1 / slow);
    byId('speed-val').textContent = `${slow.toFixed(0)}× slow`;
  }

  for (const id of ['f1', 'f2', 'Tscale', 'antibiotic', 'ablate']) on(id, 'input', pushConfig);
  on('speed', 'input', pushSpeed);

  on('mode', 'change', () => {
    const mode = byId('mode').value;
    if (mode === 'stream') sim.startStream({});
    else sim.pauseStream();
  });

  on('preset', 'change', () => {
    applyPreset(byId('preset').value);
    pushConfig();
  });

  function applyPreset(name) {
    const set = (id, v) => { byId(id).value = v; };
    const cb = (id, v) => { byId(id).checked = v; };
    switch (name) {
      case 'wildtype':
        set('f1', 0); set('f2', 0); set('Tscale', 0);
        set('antibiotic', ''); cb('ablate', false); break;
      case 'noproof':
        set('f1', 0); set('f2', 0); cb('ablate', true);
        set('antibiotic', ''); break;
      case 'strep':
        set('f1', 0); set('f2', 0); set('antibiotic', 'streptomycin');
        cb('ablate', false); break;
      case 'kirro':
        set('f1', 0); set('f2', 0); set('antibiotic', 'kirromycin');
        cb('ablate', false); break;
      case 'hopfield':
        set('f1', 4); set('f2', 4); set('antibiotic', '');
        cb('ablate', false); break;
    }
  }

  on('run-batch', 'click', onRunBatch);
  on('run-sanity', 'click', onRunSanity);
  on('clear-pareto', 'click', onClearPareto);

  pushConfig();
  pushSpeed();
}
