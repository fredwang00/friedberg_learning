// alleles-data.mjs — 7 real human longevity-associated variants with published HRs.
// HRs are per-copy (additive model). Sources cited inline.

export const ALLELES = [
  {
    locus: 'FOXO3',  variant: 'rs2802292 G',  freq: 0.30, hr: 0.85, protective: true,
    source: 'Willcox et al. 2008, PNAS 105:13987',
  },
  {
    locus: 'APOE',   variant: 'ε2 (vs ε3)',   freq: 0.08, hr: 0.85, protective: true,
    source: 'Deelen et al. 2014, Hum Mol Genet 23:4420',
  },
  {
    locus: 'APOE',   variant: 'ε4 (vs ε3)',   freq: 0.14, hr: 1.40, protective: false,
    source: 'Deelen et al. 2014, Hum Mol Genet 23:4420',
  },
  {
    locus: 'KL',     variant: 'KL-VS (F352V)', freq: 0.20, hr: 0.90, protective: true,
    source: 'Arking et al. 2002, PNAS 99:856; Dubal et al. 2014, Cell Rep 7:1065',
  },
  {
    locus: 'CETP',   variant: 'I405V rs5882', freq: 0.35, hr: 0.92, protective: true,
    source: 'Barzilai et al. 2003, JAMA 290:2030',
  },
  {
    locus: 'TP53',   variant: 'P72R rs1042522', freq: 0.50, hr: 1.00, protective: false,
    source: 'Van Heemst et al. 2005 — context-dependent; kept as null-effect anchor',
  },
  {
    locus: 'IGF1R',  variant: 'rs2229765 A',  freq: 0.45, hr: 0.95, protective: true,
    source: 'Suh et al. 2008, PNAS 105:3438',
  },
];
