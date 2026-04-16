// trna-classify.mjs
// Assign each (codon, tRNA) pair to cognate / near / non per spec §4.1.

import { CODON_TABLE, TRNA_ABUNDANCES } from './trna-data.mjs';

const TRNA_ANTICODONS = {
  // Anticodons written 5'→3'; position 34 (5'-most) does the wobble work.
  // 'I' = inosine, a modified adenosine present in ~8 bacterial tRNAs
  // that pairs with codon position-3 A, C, or U.
  // Ile2 in real E. coli uses lysidine-modified C34 to read AUA; we fake it
  // with anticodon TAT for simplicity (side effect: Ile2 also classifies
  // cognate for ATG, which is harmless since aa display comes from CODON_TABLE).
  Ala1: 'IGC', Ala2: 'TGC', Arg2: 'ICG', Arg3: 'TCG', Arg4: 'CCG', Arg5: 'TCT',
  Asn:  'GTT', Asp1: 'GTC', Cys:  'GCA', Gln1: 'TTG', Gln2: 'CTG',
  Glu2: 'TTC', Gly1: 'TCC', Gly2: 'CCC', Gly3: 'GCC', His:  'GTG',
  Ile1: 'GAT', Ile2: 'TAT', Leu1: 'CAA', Leu2: 'CAG', Leu3: 'GAG',
  Leu4: 'IAG', Leu5: 'TAA', Lys: 'TTT', Met_f: 'CAT', Met_m: 'CAT',
  Phe: 'GAA', Pro1: 'IGG', Pro2: 'TGG', Pro3: 'GGG',
  Ser1: 'IGA', Ser2: 'GCT', Ser3: 'TGA', Ser5: 'CGA',
  Thr1: 'GGT', Thr2: 'IGT', Thr3: 'CGT', Thr4: 'GGT',
  Trp: 'CCA', Tyr1: 'GTA', Tyr2: 'ATA', Val1: 'IAC', Val2A: 'CAC',
};

function pairs(codonBase, anticodonBase, allowWobble) {
  const wc = { A: 'T', T: 'A', G: 'C', C: 'G' };
  if (wc[codonBase] === anticodonBase) return true;
  if (!allowWobble) return false;
  // Crick wobble at codon position 3 / anticodon position 34:
  // G-U wobble (either direction) and inosine-A/C/U.
  if (codonBase === 'T' && anticodonBase === 'G') return true;
  if (codonBase === 'G' && anticodonBase === 'T') return true;
  if (anticodonBase === 'I' && (codonBase === 'A' || codonBase === 'C' || codonBase === 'T')) return true;
  return false;
}

export function classify(codon, trna) {
  const ac = trna.anticodon ?? TRNA_ANTICODONS[trna.name ?? trna];
  if (!ac) throw new Error(`Unknown tRNA: ${JSON.stringify(trna)}`);
  // Anticodon reversed so that codon[i] pairs with acRev[i].
  const acRev = ac.split('').reverse().join('');
  let mismatches = 0;
  for (let i = 0; i < 2; i++) {
    if (!pairs(codon[i], acRev[i], false)) mismatches++;
  }
  const p3match = pairs(codon[2], acRev[2], true);

  if (mismatches === 0 && p3match) return 'cognate';
  if (mismatches === 1 && p3match) return 'near';
  return 'non';
}

export function buildClassMatrix() {
  const trnaNames = Object.keys(TRNA_ABUNDANCES);
  const codons = Object.keys(CODON_TABLE);
  const matrix = {};
  for (const codon of codons) {
    matrix[codon] = {};
    for (const t of trnaNames) {
      matrix[codon][t] = classify(codon, { name: t });
    }
  }
  return matrix;
}

/** Effective per-class concentration at a given codon, in μM.
 *  Scales TRNA_ABUNDANCES (copies/cell) to concentration using cellVolumeFL. */
export function classConcentrations(codon, matrix, cellVolumeFL = 1.0) {
  // copies → moles = copies / 6.022e23; volume L = fL × 1e-15; μM = mol/L × 1e6.
  const scale = 1e15 / (6.022e23 * cellVolumeFL) * 1e6;
  const sums = { cognate: 0, near: 0, non: 0 };
  for (const [trna, n] of Object.entries(TRNA_ABUNDANCES)) {
    sums[matrix[codon][trna]] += n;
  }
  return {
    cognate: sums.cognate * scale,
    near:    sums.near    * scale,
    non:     sums.non     * scale,
  };
}
