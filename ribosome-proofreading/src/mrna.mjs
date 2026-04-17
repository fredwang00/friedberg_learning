// mrna.mjs — sequence handling.

export function codonAt(seq, i) {
  return seq.slice(i * 3, i * 3 + 3);
}

export function countCodons(seq) {
  return Math.floor(seq.length / 3);
}

export function parseFasta(text) {
  const body = text
    .split('\n')
    .filter(line => !line.startsWith('>'))
    .join('')
    .toUpperCase()
    .replace(/\s/g, '');
  if (!/^[ATGC]+$/.test(body)) {
    throw new Error(`invalid DNA sequence: contains non-ATGC characters`);
  }
  return body;
}
