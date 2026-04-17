// trait-config.mjs — six traits with published heritabilities.
// h² values: Polderman et al. 2015 meta-analysis of twin studies.

export const TRAITS = [
  { key: 'iq',        label: 'IQ',                 mean: 100,  sd: 15,   h2: 0.50, direction: 'higher', scale: 'continuous' },
  { key: 'height',    label: 'Height (cm)',        mean: 170,  sd: 10,   h2: 0.80, direction: 'higher', scale: 'continuous' },
  { key: 'schizo',    label: 'Schizophrenia risk', mean: 0.01, sd: null, h2: 0.80, direction: 'lower',  scale: 'risk', baselineRisk: 0.01 },
  { key: 'depr',      label: 'Depression risk',    mean: 0.15, sd: null, h2: 0.35, direction: 'lower',  scale: 'risk', baselineRisk: 0.15 },
  { key: 'chd',       label: 'CHD risk',           mean: 0.35, sd: null, h2: 0.40, direction: 'lower',  scale: 'risk', baselineRisk: 0.35 },
  { key: 'alz',       label: 'Alzheimer risk',     mean: 0.15, sd: null, h2: 0.60, direction: 'lower',  scale: 'risk', baselineRisk: 0.15 },
];

/** Trait-pair sharing "boost" used when assigning non-zero β entries per SNP.
 *  Higher values → more shared SNPs → higher genetic correlation.
 *  Calibrated to roughly match LDSC published correlations:
 *    schizo–depression ~+0.4, IQ–schizo ~-0.2, CHD–Alzheimer ~+0.2,
 *    height–CHD ~-0.15, Alzheimer–depression ~+0.15, IQ–height near 0. */
export const SHARING_BOOST = {
  iq_height:  1.0,
  iq_schizo:  2.0,  // shared SNPs with opposite-sign effects
  iq_depr:    1.2,
  iq_chd:     1.0,
  iq_alz:     1.0,
  height_schizo: 1.0,
  height_depr:   1.0,
  height_chd:    1.3,  // height–CHD share SNPs
  height_alz:    1.0,
  schizo_depr:   2.5,
  schizo_chd:    1.0,
  schizo_alz:    1.0,
  depr_chd:      1.2,
  depr_alz:      1.5,
  chd_alz:       1.8,
};

/** Sign alignment: when two traits share a SNP, which traits tend to have
 *  correlated (same-sign) vs anti-correlated (opposite-sign) effects.
 *  +1 = co-occurring non-zero entries tend to have same sign (positive genetic correlation).
 *  -1 = tend to have opposite sign (negative genetic correlation). */
export const SIGN_ALIGNMENT = {
  iq_height:    0,
  iq_schizo:   -1,
  iq_depr:     -1,
  iq_chd:      -1,
  iq_alz:      -1,
  height_schizo:  0,
  height_depr:    0,
  height_chd:    -1,
  height_alz:     0,
  schizo_depr:   +1,
  schizo_chd:     0,
  schizo_alz:     0,
  depr_chd:      +1,
  depr_alz:      +1,
  chd_alz:       +1,
};

export function pairKey(a, b) {
  const order = TRAITS.map(t => t.key);
  const ia = order.indexOf(a), ib = order.indexOf(b);
  const [lo, hi] = ia < ib ? [a, b] : [b, a];
  return `${lo}_${hi}`;
}
