/**
 * DIN 4017:2006-03 Bearing Capacity Calculation
 * Grundbruchberechnung nach DIN 4017
 */

import { calcBaseCoefficients } from './coefficients.js';
import {
  calcShapeFactors,
  calcLoadInclinationFactors,
  calcTerrainInclinationFactors,
  calcBaseInclinationFactors
} from './factors.js';
import { calcWeightedSoilParams } from './multilayer.js';

/**
 * Partial safety factors for bearing capacity
 * Teilsicherheitsbeiwerte γR,v nach EC7/DIN EN 1997-1
 */
export const PARTIAL_SAFETY_FACTORS = {
  'BS-P': 1.4, // Ständige Bemessungssituation
  'BS-T': 1.3, // Vorübergehende Bemessungssituation
  'BS-A': 1.2  // Außergewöhnliche Bemessungssituation
};

/**
 * Calculate effective foundation dimensions
 * Accounting for load eccentricity
 *
 * @param {number} a - Foundation length in m
 * @param {number} b - Foundation width in m
 * @param {number} ea - Eccentricity in a-direction in m
 * @param {number} eb - Eccentricity in b-direction in m
 * @param {string} type - Foundation type
 * @returns {{aPrime: number, bPrime: number, APrime: number}}
 */
export function calcEffectiveDimensions(a, b, ea, eb, type) {
  let aPrime, bPrime;

  if (type === 'circle') {
    // For circular foundation, calculate effective diameter
    const r = b / 2;
    const e = Math.sqrt(ea * ea + eb * eb);
    // Effective area method for circles
    const effectiveR = r - e;
    aPrime = bPrime = 2 * effectiveR;
  } else if (type === 'square') {
    aPrime = a - 2 * Math.abs(ea);
    bPrime = a - 2 * Math.abs(eb);
  } else {
    // Rectangle or strip
    aPrime = a - 2 * Math.abs(ea);
    bPrime = b - 2 * Math.abs(eb);
  }

  // Ensure positive dimensions
  aPrime = Math.max(0.1, aPrime);
  bPrime = Math.max(0.1, bPrime);

  // Ensure a' ≥ b' for consistent calculation
  if (bPrime > aPrime) {
    [aPrime, bPrime] = [bPrime, aPrime];
  }

  const APrime = aPrime * bPrime;

  return { aPrime, bPrime, APrime };
}

/**
 * Main bearing capacity calculation
 *
 * σ0f,k = c · Nc + γ1 · d · Nd + γ2 · b' · Nb
 *
 * @param {Object} input - Calculation input parameters
 * @returns {Object} Complete calculation results
 */
export function calculateBearingCapacity(input) {
  const {
    // Foundation geometry
    type = 'rectangle',
    a = 3.0,      // Length in m
    b = 2.0,      // Width in m
    d = 1.0,      // Embedment depth in m

    // Loads
    V = 500,      // Vertical load in kN
    H = 0,        // Horizontal load in kN
    ea = 0,       // Eccentricity in a-direction in m
    eb = 0,       // Eccentricity in b-direction in m

    // Angles
    alpha = 0,    // Base inclination in degrees
    beta = 0,     // Terrain inclination in degrees

    // Soil layers
    layers = [{ thickness: 10, phi: 30, c: 0, gamma: 18, gammaPrime: 10 }],
    groundwaterDepth = 10,

    // Design situation
    designSituation = 'BS-P'
  } = input;

  // Step 1: Calculate effective dimensions
  const effectiveDim = calcEffectiveDimensions(a, b, ea, eb, type);
  const { aPrime, bPrime, APrime } = effectiveDim;

  // Step 2: Calculate weighted soil parameters
  const soilParams = calcWeightedSoilParams(layers, d, bPrime, groundwaterDepth);
  const { phi, c, gamma1, gamma2 } = soilParams;

  // Step 3: Calculate base coefficients
  const baseCoef = calcBaseCoefficients(phi);
  const { Nc0, Nd0, Nb0 } = baseCoef;

  // Step 4: Calculate correction factors

  // Shape factors
  const shapeFactors = calcShapeFactors(type, aPrime, bPrime, phi);
  const { nuc, nud, nub } = shapeFactors;

  // Load inclination factors
  const loadFactors = calcLoadInclinationFactors(H, V, aPrime, bPrime, phi, c, Nc0);
  const { ic, id, ib } = loadFactors;

  // Terrain inclination factors
  const terrainFactors = calcTerrainInclinationFactors(beta, phi);
  const { lamc, lamd, lamb } = terrainFactors;

  // Base inclination factors
  const baseFactors = calcBaseInclinationFactors(alpha, phi);
  const { xic, xid, xib } = baseFactors;

  // Step 5: Calculate total coefficients
  const Nc = Nc0 * nuc * ic * lamc * xic;
  const Nd = Nd0 * nud * id * lamd * xid;
  const Nb = Nb0 * nub * ib * lamb * xib;

  // Step 6: Calculate bearing capacity components
  const componentC = c * Nc;                    // Cohesion component
  const componentD = gamma1 * d * Nd;           // Depth component
  const componentB = 0.5 * gamma2 * bPrime * Nb; // Width component (note: 0.5 factor for Nb term)

  // Step 7: Calculate characteristic bearing pressure
  const sigma0fk = componentC + componentD + componentB;

  // Step 8: Calculate characteristic bearing capacity
  const Rnk = sigma0fk * APrime;

  // Step 9: Calculate design bearing capacity
  const gammaRv = PARTIAL_SAFETY_FACTORS[designSituation] || 1.4;
  const Rnd = Rnk / gammaRv;

  // Step 10: Calculate utilization
  const utilization = V / Rnd;
  const isAdequate = utilization <= 1.0;

  return {
    // Input echo
    input: {
      type, a, b, d, V, H, ea, eb, alpha, beta,
      designSituation, gammaRv
    },

    // Effective dimensions
    effectiveDimensions: {
      aPrime,
      bPrime,
      APrime
    },

    // Soil parameters
    soilParams: {
      phi,
      c,
      gamma1,
      gamma2
    },

    // Base coefficients
    baseCoefficients: {
      Nc0, Nd0, Nb0
    },

    // Correction factors
    factors: {
      shape: { nuc, nud, nub },
      loadInclination: { ic, id, ib },
      terrainInclination: { lamc, lamd, lamb },
      baseInclination: { xic, xid, xib }
    },

    // Total coefficients
    coefficients: {
      Nc, Nd, Nb
    },

    // Bearing capacity components
    components: {
      c: componentC,
      d: componentD,
      b: componentB
    },

    // Results
    results: {
      sigma0fk,    // Characteristic bearing pressure in kN/m²
      Rnk,         // Characteristic bearing capacity in kN
      Rnd,         // Design bearing capacity in kN
      utilization, // Utilization ratio
      isAdequate   // Pass/fail
    }
  };
}

/**
 * Format number for German locale
 * @param {number} value - Number to format
 * @param {number} decimals - Number of decimal places
 * @returns {string} Formatted string
 */
export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined || isNaN(value)) {
    return '—';
  }
  return value.toLocaleString('de-DE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}
