// controls.mjs — weight sliders, toggles, buttons.

import { clearNode, el } from './dom-utils.mjs';
import { TRAITS } from './trait-config.mjs';

export function wireControls(sim, { onRunSanity }) {
  const sliderHost = document.getElementById('weight-sliders');
  clearNode(sliderHost);
  const outputs = {};
  for (const tr of TRAITS) {
    const input = el('input', {
      type: 'range', min: '-3', max: '3', step: '0.1', value: '0',
      id: `w-${tr.key}`,
    });
    const out = el('output', { id: `w-${tr.key}-val`, textContent: '0.0' });
    outputs[tr.key] = out;
    input.addEventListener('input', () => {
      out.textContent = (+input.value).toFixed(1);
      pushWeights();
    });
    const label = el('label', {}, [
      document.createTextNode(tr.label), input, out,
    ]);
    sliderHost.appendChild(label);
  }

  function pushWeights() {
    const w = {};
    for (const tr of TRAITS) w[tr.key] = +document.getElementById(`w-${tr.key}`).value;
    sim.setWeights(w);
  }

  document.getElementById('toggle-noise').addEventListener('change', (e) => {
    sim.setShowPhenotypeNoise(e.target.checked);
  });
  document.getElementById('toggle-ablate').addEventListener('change', (e) => {
    sim.setAblated(e.target.checked);
  });
  document.getElementById('btn-sanity').addEventListener('click', onRunSanity);
}
