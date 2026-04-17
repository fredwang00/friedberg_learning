// controls.mjs — sliders + buttons.

export function wireControls({ onRun, onRunSanity }) {
  const byId = (id) => document.getElementById(id);
  const bind = (id, formatter) => {
    const inp = byId(id);
    const out = byId(`${id}-val`);
    const sync = () => { out.textContent = formatter(+inp.value); };
    inp.addEventListener('input', sync);
    sync();
  };
  bind('c-N',        v => `${v}`);
  bind('c-gens',     v => `${v}`);
  bind('c-strength', v => v.toFixed(2));
  bind('c-alpha',    v => v.toFixed(3));

  byId('btn-run').addEventListener('click', () => {
    onRun({
      N: +byId('c-N').value,
      generations: +byId('c-gens').value,
      selectionStrength: +byId('c-strength').value,
      alpha: +byId('c-alpha').value,
    });
  });

  byId('btn-sanity').addEventListener('click', onRunSanity);
}
