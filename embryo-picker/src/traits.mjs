// traits.mjs — phenotype conversion helpers. Pure functions.

/** Realized phenotype z-score = sqrt(h²)·z_PGS + sqrt(1-h²)·noise. */
export function realizedPhenotypeZ(zPgs, noise, h2) {
  return Math.sqrt(h2) * zPgs + Math.sqrt(1 - h2) * noise;
}

/** Approximation of standard normal CDF (Abramowitz & Stegun 7.1.26). */
function normCdf(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp(-z * z / 2);
  const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}

/** Invert normal CDF (Beasley-Springer-Moro rational approximation). */
function normInv(q) {
  if (q <= 0) return -6;
  if (q >= 1) return 6;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425, ph = 1 - pl;
  let z;
  if (q < pl) {
    const u = Math.sqrt(-2 * Math.log(q));
    z = (((((c[0]*u+c[1])*u+c[2])*u+c[3])*u+c[4])*u+c[5]) / ((((d[0]*u+d[1])*u+d[2])*u+d[3])*u+1);
  } else if (q <= ph) {
    const u = q - 0.5;
    const r = u * u;
    z = (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5]) * u / (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
  } else {
    const u = Math.sqrt(-2 * Math.log(1 - q));
    z = -(((((c[0]*u+c[1])*u+c[2])*u+c[3])*u+c[4])*u+c[5]) / ((((d[0]*u+d[1])*u+d[2])*u+d[3])*u+1);
  }
  return z;
}

/** Liability-threshold: P(disease) = Φ(z_liability − threshold).
 *  Threshold set so baseline (z=0) yields baselineRisk. */
export function zToRisk(z, trait) {
  const threshold = normInv(1 - trait.baselineRisk);
  return 1 - normCdf(threshold - z);
}

/** Continuous traits: phenotype value = mean + z·sd. */
export function zToContinuous(z, trait) {
  return trait.mean + z * trait.sd;
}

/** Percentile of a z-score (cumulative distribution, 0 to 1). */
export function computePercentile(z) {
  return normCdf(z);
}
