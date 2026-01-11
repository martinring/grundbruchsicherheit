/**
 * DIN 4017 Correction Factors
 * Form-, Lastneigungs-, Gelände- und Sohlneigungsbeiwerte
 */

import { toRadians } from './coefficients.js';

/**
 * Calculate shape factors (Formbeiwerte) ν
 *
 * For rectangular foundations (a ≥ b):
 * νc = 1 + 0.2 · (b'/a')  for strip with finite length
 * νd = 1 + (b'/a') · sin(φ')
 * νb = 1 - 0.3 · (b'/a')
 *
 * For strip foundations (a >> b): νc = νd = νb = 1.0
 * For circular/square: use a' = b'
 *
 * @param {string} type - Foundation type: 'strip', 'rectangle', 'square', 'circle'
 * @param {number} aPrime - Effective length a' in m
 * @param {number} bPrime - Effective width b' in m
 * @param {number} phi - Friction angle φ' in degrees
 * @returns {{nuc: number, nud: number, nub: number}}
 */
export function calcShapeFactors(type, aPrime, bPrime, phi) {
  // For strip foundations (infinite length)
  if (type === 'strip') {
    // DIN 4017 allows slightly more favorable values
    const ratio = bPrime / aPrime;
    return {
      nuc: 1 + 0.2 * ratio,
      nud: 1 + ratio * Math.sin(toRadians(phi)),
      nub: 1 - 0.3 * ratio
    };
  }

  // For square and circle, treat as a' = b'
  const effectiveA = (type === 'square' || type === 'circle') ? bPrime : aPrime;
  const ratio = bPrime / effectiveA;

  // Ensure b' ≤ a' (use smaller dimension as b')
  const r = Math.min(ratio, 1);

  const phiRad = toRadians(phi);

  return {
    nuc: 1 + 0.2 * r,
    nud: 1 + r * Math.sin(phiRad),
    nub: Math.max(0.7, 1 - 0.3 * r) // Minimum 0.7 per DIN 4017
  };
}

/**
 * Calculate load inclination factors (Lastneigungsbeiwerte) i
 *
 * For load inclined in direction of b':
 * m = mb = (2 + b'/a') / (1 + b'/a')
 *
 * For load inclined in direction of a':
 * m = ma = (2 + a'/b') / (1 + a'/b')
 *
 * For φ' > 0:
 * id = (1 - H / (V + A'·c'·cot(φ')))^m
 * ib = (1 - H / (V + A'·c'·cot(φ')))^(m+1)
 * ic = id - (1 - id) / (Nc0 · tan(φ'))
 *
 * For φ' = 0 (undrained):
 * ic = 0.5 · (1 + √(1 - H / (A'·cu)))
 * id = ib = 1.0
 *
 * @param {number} H - Horizontal load in kN
 * @param {number} V - Vertical load in kN
 * @param {number} aPrime - Effective length a' in m
 * @param {number} bPrime - Effective width b' in m
 * @param {number} phi - Friction angle φ' in degrees
 * @param {number} c - Cohesion c' in kN/m²
 * @param {number} Nc0 - Base coefficient Nc0
 * @param {string} loadDirection - 'b' for load in b-direction, 'a' for a-direction
 * @returns {{ic: number, id: number, ib: number}}
 */
export function calcLoadInclinationFactors(H, V, aPrime, bPrime, phi, c, Nc0, loadDirection = 'b') {
  // No horizontal load
  if (H === 0) {
    return { ic: 1, id: 1, ib: 1 };
  }

  const APrime = aPrime * bPrime;
  const phiRad = toRadians(phi);

  // Calculate m factor
  let m;
  if (loadDirection === 'b') {
    m = (2 + bPrime / aPrime) / (1 + bPrime / aPrime);
  } else {
    m = (2 + aPrime / bPrime) / (1 + aPrime / bPrime);
  }

  // Undrained case (φ' = 0)
  if (phi === 0) {
    const cu = c; // Undrained shear strength
    const term = H / (APrime * cu);
    if (term >= 1) {
      return { ic: 0, id: 1, ib: 1 };
    }
    const ic = 0.5 * (1 + Math.sqrt(1 - term));
    return { ic, id: 1, ib: 1 };
  }

  // Drained case (φ' > 0)
  const cotPhi = 1 / Math.tan(phiRad);
  const denominator = V + APrime * c * cotPhi;

  // Check for sliding failure
  if (H >= denominator) {
    return { ic: 0, id: 0, ib: 0 };
  }

  const term = 1 - H / denominator;
  const id = Math.pow(term, m);
  const ib = Math.pow(term, m + 1);

  // ic calculation
  let ic;
  if (Nc0 * Math.tan(phiRad) > 0) {
    ic = id - (1 - id) / (Nc0 * Math.tan(phiRad));
  } else {
    ic = id;
  }

  return {
    ic: Math.max(0, ic),
    id: Math.max(0, id),
    ib: Math.max(0, ib)
  };
}

/**
 * Calculate terrain inclination factors (Geländeneigungsbeiwerte) λ
 *
 * For β ≤ φ':
 * λc = λd = (1 - tan(β))²
 * λb = (1 - tan(β))³
 *
 * For φ' = 0:
 * λc = 1 - 2β / (π + 2)  where β in radians
 * λd = λb = 1
 *
 * @param {number} beta - Terrain inclination angle β in degrees (positive = downslope)
 * @param {number} phi - Friction angle φ' in degrees
 * @returns {{lamc: number, lamd: number, lamb: number}}
 */
export function calcTerrainInclinationFactors(beta, phi) {
  // No terrain inclination
  if (beta === 0) {
    return { lamc: 1, lamd: 1, lamb: 1 };
  }

  const betaRad = toRadians(beta);

  // Undrained case
  if (phi === 0) {
    const lamc = 1 - 2 * betaRad / (Math.PI + 2);
    return { lamc: Math.max(0, lamc), lamd: 1, lamb: 1 };
  }

  // Check: β must be ≤ φ' for valid calculation
  if (Math.abs(beta) > Math.abs(phi)) {
    console.warn('Terrain inclination β exceeds friction angle φ\'');
  }

  const term = 1 - Math.tan(betaRad);

  return {
    lamc: Math.pow(term, 2),
    lamd: Math.pow(term, 2),
    lamb: Math.pow(term, 3)
  };
}

/**
 * Calculate base inclination factors (Sohlneigungsbeiwerte) ξ
 *
 * For α (base inclination from horizontal):
 * ξc = ξd = (1 - α·tan(φ'))²  where α in radians
 * ξb = (1 - α·tan(φ'))³
 *
 * For φ' = 0:
 * ξc = 1 - 2α / (π + 2)  where α in radians
 * ξd = ξb = 1
 *
 * @param {number} alpha - Base inclination angle α in degrees
 * @param {number} phi - Friction angle φ' in degrees
 * @returns {{xic: number, xid: number, xib: number}}
 */
export function calcBaseInclinationFactors(alpha, phi) {
  // No base inclination
  if (alpha === 0) {
    return { xic: 1, xid: 1, xib: 1 };
  }

  const alphaRad = toRadians(alpha);

  // Undrained case
  if (phi === 0) {
    const xic = 1 - 2 * alphaRad / (Math.PI + 2);
    return { xic: Math.max(0, xic), xid: 1, xib: 1 };
  }

  const phiRad = toRadians(phi);
  const term = 1 - alphaRad * Math.tan(phiRad);

  return {
    xic: Math.pow(term, 2),
    xid: Math.pow(term, 2),
    xib: Math.pow(term, 3)
  };
}
