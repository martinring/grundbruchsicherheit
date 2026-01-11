/**
 * DIN 4017 Bearing Capacity Coefficients
 * Tragfähigkeitsbeiwerte nach DIN 4017:2006-03
 */

/**
 * Convert degrees to radians
 */
export function toRadians(degrees) {
  return degrees * Math.PI / 180;
}

/**
 * Calculate base bearing capacity coefficient Nd0
 * Nd0 = exp(π·tan(φ')) · tan²(45° + φ'/2)
 *
 * @param {number} phi - Friction angle φ' in degrees
 * @returns {number} Nd0
 */
export function calcNd0(phi) {
  if (phi === 0) return 1.0;

  const phiRad = toRadians(phi);
  const term1 = Math.exp(Math.PI * Math.tan(phiRad));
  const term2 = Math.tan(toRadians(45 + phi / 2)) ** 2;

  return term1 * term2;
}

/**
 * Calculate base bearing capacity coefficient Nc0
 * Nc0 = (Nd0 - 1) · cot(φ')  or  5.14 for φ' = 0
 *
 * @param {number} phi - Friction angle φ' in degrees
 * @param {number} Nd0 - Previously calculated Nd0
 * @returns {number} Nc0
 */
export function calcNc0(phi, Nd0) {
  if (phi === 0) return 5.14;

  const phiRad = toRadians(phi);
  return (Nd0 - 1) / Math.tan(phiRad);
}

/**
 * Calculate base bearing capacity coefficient Nb0
 * Nb0 = (Nd0 - 1) · tan(φ')  (DIN 4017 formulation)
 *
 * @param {number} phi - Friction angle φ' in degrees
 * @param {number} Nd0 - Previously calculated Nd0
 * @returns {number} Nb0
 */
export function calcNb0(phi, Nd0) {
  if (phi === 0) return 0;

  const phiRad = toRadians(phi);
  return (Nd0 - 1) * Math.tan(phiRad);
}

/**
 * Calculate all base coefficients
 * @param {number} phi - Friction angle φ' in degrees
 * @returns {{Nc0: number, Nd0: number, Nb0: number}}
 */
export function calcBaseCoefficients(phi) {
  const Nd0 = calcNd0(phi);
  const Nc0 = calcNc0(phi, Nd0);
  const Nb0 = calcNb0(phi, Nd0);

  return { Nc0, Nd0, Nb0 };
}
