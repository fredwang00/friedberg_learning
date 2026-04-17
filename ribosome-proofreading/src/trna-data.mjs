// trna-data.mjs
// Static data for the bacterial ribosome decoding model.
// Rate constants: Gromadski & Rodnina 2004 (Mol. Cell 13:191) and
// Johansson, Lovmar, Ehrenberg 2008 (PNAS 105:13159).
// These are representative values — verify at implementation review time
// against primary-paper tables.

export const RATE_CONSTANTS = {
  // s^-1
  k_forward_1:   { cognate: 260, near: 0.4 },   // codon recognition → GTPase activation
  k_reject_1:    { cognate: 0.2, near: 8 },     // initial-binding rejection
  k_accommodate: { cognate: 8,   near: 0.1 },   // peptide bond + translocation commit
  k_reject_2:    { cognate: 0.5, near: 60 },    // post-hydrolysis rejection
  // Binding rate per effective [tRNA] concentration (μM^-1 s^-1)
  k_bind:        { cognate: 140, near: 140, non: 140 },
};

// E. coli tRNA abundances (copies per cell), dos Reis, Savva, Wernisch 2004, NAR.
// Partial list — 43 bacterial tRNAs; values rounded.
export const TRNA_ABUNDANCES = {
  'Ala1': 3250, 'Ala2': 1740, 'Arg2': 4750, 'Arg3': 639, 'Arg4': 867, 'Arg5': 420,
  'Asn':  1193, 'Asp1': 2396, 'Cys':  1587, 'Gln1': 764, 'Gln2': 881,
  'Glu2': 4717, 'Gly1': 1068, 'Gly2': 1068, 'Gly3': 4359, 'His':  639,
  'Ile1': 1737, 'Ile2': 1737, 'Leu1': 4470, 'Leu2': 943, 'Leu3': 666,
  'Leu4': 1913, 'Leu5': 1031, 'Lys':  1924, 'Met_f': 1211, 'Met_m': 706,
  'Phe':  1037, 'Pro1': 900, 'Pro2': 720, 'Pro3': 581,
  'Ser1': 1296, 'Ser2': 344, 'Ser3': 1087, 'Ser5': 764,
  'Thr1': 104, 'Thr2': 541, 'Thr3': 1095, 'Thr4': 916,
  'Trp':  943, 'Tyr1': 769, 'Tyr2': 1261, 'Val1': 3840, 'Val2A': 630,
};

// Standard genetic code + cognate tRNA name for each codon.
// aa uses one-letter; '*' = stop.
export const CODON_TABLE = buildCodonTable();

function buildCodonTable() {
  const raw = `
    TTT F Phe  TTC F Phe  TTA L Leu1 TTG L Leu1
    CTT L Leu4 CTC L Leu4 CTA L Leu5 CTG L Leu2
    ATT I Ile1 ATC I Ile1 ATA I Ile2 ATG M Met_m
    GTT V Val1 GTC V Val1 GTA V Val1 GTG V Val2A
    TCT S Ser1 TCC S Ser1 TCA S Ser3 TCG S Ser5
    CCT P Pro1 CCC P Pro1 CCA P Pro2 CCG P Pro3
    ACT T Thr2 ACC T Thr2 ACA T Thr4 ACG T Thr3
    GCT A Ala1 GCC A Ala1 GCA A Ala2 GCG A Ala2
    TAT Y Tyr1 TAC Y Tyr1 TAA * _    TAG * _
    CAT H His  CAC H His  CAA Q Gln1 CAG Q Gln2
    AAT N Asn  AAC N Asn  AAA K Lys  AAG K Lys
    GAT D Asp1 GAC D Asp1 GAA E Glu2 GAG E Glu2
    TGT C Cys  TGC C Cys  TGA * _    TGG W Trp
    CGT R Arg2 CGC R Arg2 CGA R Arg3 CGG R Arg4
    AGT S Ser2 AGC S Ser2 AGA R Arg5 AGG R Arg5
    GGT G Gly3 GGC G Gly3 GGA G Gly1 GGG G Gly2
  `;
  const out = {};
  const tokens = raw.trim().split(/\s+/);
  for (let i = 0; i < tokens.length; i += 3) {
    out[tokens[i]] = { aa: tokens[i + 1], trna: tokens[i + 2] };
  }
  return out;
}

export const ANTIBIOTIC_EFFECTS = {
  streptomycin: {
    // Lowers discrimination at checkpoint 1 — effectively a 10× drop in
    // near-cognate rejection rate (Gromadski & Rodnina 2004 extensions).
    'k_reject_1.near': 0.1, // multiplier
  },
  kirromycin: {
    // Traps EF-Tu on the ribosome post-GTP-hydrolysis (Pape, Wintermeyer,
    // Rodnina 1998). Drives k_accommodate → ~0.
    'k_accommodate.cognate': 0.01,
    'k_accommodate.near':    0.01,
  },
  hygromycin: {
    // Blocks translocation; modeled as halting the ribosome after a
    // successful acceptance.
    halt_after_accept: true,
  },
};

// First ~30 codons of E. coli dhfr (dihydrofolate reductase) ORF.
export const DEFAULT_MRNA =
  'ATGATCAGTCTGATTGCGGCGTTAGCGGTAGATCGCGTTATCGGCATGGAAAACGCC' +
  'ATGCCGTGGAACCTGCCTGCCGATCTCGCCTGGTTTAAACGC';
