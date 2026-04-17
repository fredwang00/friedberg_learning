// adoption.mjs — per-individual defector flags for Pop B switching dynamics.

export function makeDefectors(n) {
  return new Array(n).fill(false);
}

/** Each non-defector flips to true with probability α (independent Bernoulli). */
export function flipNonDefectors(defectors, alpha, rng) {
  for (let i = 0; i < defectors.length; i++) {
    if (!defectors[i] && rng() < alpha) defectors[i] = true;
  }
}

export function defectorFraction(defectors) {
  let n = 0;
  for (const v of defectors) if (v) n++;
  return n / defectors.length;
}
