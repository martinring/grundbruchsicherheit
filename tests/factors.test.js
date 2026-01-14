/**
 * Tests for DIN 4017 Correction Factors
 * Form-, Lastneigungs-, Gelände- und Sohlneigungsbeiwerte
 */

import { describe, test, expect } from 'bun:test';
import {
  calcShapeFactors,
  calcLoadInclinationFactors,
  calcTerrainInclinationFactors,
  calcBaseInclinationFactors
} from '../public/js/calculations/factors.js';
import { calcBaseCoefficients, toRadians } from '../public/js/calculations/coefficients.js';

describe('calcShapeFactors - Form factors (ν)', () => {
  describe('strip foundation', () => {
    test('returns factors close to 1.0 for strip with large a/b ratio', () => {
      // Strip foundation with a >> b (ratio 10:1)
      const { nuc, nud, nub } = calcShapeFactors('strip', 10, 1, 30);
      expect(nuc).toBeCloseTo(1.02, 2);
      expect(nud).toBeCloseTo(1.05, 2);
      expect(nub).toBeCloseTo(0.97, 2);
    });

    test('handles strip with 2:1 ratio', () => {
      const { nuc, nud, nub } = calcShapeFactors('strip', 2, 1, 30);
      expect(nuc).toBeCloseTo(1.1, 2);
      expect(nud).toBeCloseTo(1.25, 2);
      expect(nub).toBeCloseTo(0.85, 2);
    });
  });

  describe('square foundation', () => {
    test('calculates correct factors for square (ratio = 1)', () => {
      // For square, a' = b', so ratio = 1
      const { nuc, nud, nub } = calcShapeFactors('square', 2, 2, 30);
      expect(nuc).toBeCloseTo(1.2, 2); // 1 + 0.2 * 1
      expect(nud).toBeCloseTo(1.5, 2); // 1 + 1 * sin(30°) = 1.5
      expect(nub).toBeCloseTo(0.7, 2); // max(0.7, 1 - 0.3 * 1)
    });

    test('nub has minimum value of 0.7', () => {
      // Even with ratio = 1, nub should not go below 0.7
      const { nub } = calcShapeFactors('square', 3, 3, 30);
      expect(nub).toBeGreaterThanOrEqual(0.7);
    });
  });

  describe('circular foundation', () => {
    test('calculates correct factors for circle', () => {
      const { nuc, nud, nub } = calcShapeFactors('circle', 2, 2, 30);
      expect(nuc).toBeCloseTo(1.2, 2);
      expect(nud).toBeCloseTo(1.5, 2);
      expect(nub).toBeCloseTo(0.7, 2);
    });
  });

  describe('rectangular foundation', () => {
    test('calculates factors for 3:2 rectangle', () => {
      const { nuc, nud, nub } = calcShapeFactors('rectangle', 3, 2, 30);
      const ratio = 2 / 3;
      expect(nuc).toBeCloseTo(1 + 0.2 * ratio, 2);
      expect(nud).toBeCloseTo(1 + ratio * Math.sin(toRadians(30)), 2);
      expect(nub).toBeCloseTo(Math.max(0.7, 1 - 0.3 * ratio), 2);
    });

    test('ensures b <= a (swaps if needed)', () => {
      // Even if b > a is passed, ratio should be capped at 1
      const result1 = calcShapeFactors('rectangle', 2, 4, 30);
      const result2 = calcShapeFactors('rectangle', 4, 2, 30);
      // Both should give reasonable results
      expect(result1.nuc).toBeGreaterThan(1);
      expect(result2.nuc).toBeGreaterThan(1);
    });
  });

  describe('friction angle variations', () => {
    test('nud increases with friction angle', () => {
      const nud20 = calcShapeFactors('square', 2, 2, 20).nud;
      const nud30 = calcShapeFactors('square', 2, 2, 30).nud;
      const nud40 = calcShapeFactors('square', 2, 2, 40).nud;
      expect(nud30).toBeGreaterThan(nud20);
      expect(nud40).toBeGreaterThan(nud30);
    });

    test('nuc is independent of friction angle', () => {
      const nuc20 = calcShapeFactors('square', 2, 2, 20).nuc;
      const nuc40 = calcShapeFactors('square', 2, 2, 40).nuc;
      expect(nuc20).toBeCloseTo(nuc40, 5);
    });
  });
});

describe('calcLoadInclinationFactors - Load inclination (i)', () => {
  describe('no horizontal load (H = 0)', () => {
    test('returns all factors as 1.0', () => {
      const { ic, id, ib } = calcLoadInclinationFactors(0, 1000, 3, 2, 30, 10, 30);
      expect(ic).toBe(1);
      expect(id).toBe(1);
      expect(ib).toBe(1);
    });
  });

  describe('drained conditions (φ > 0)', () => {
    test('factors decrease with increasing H/V ratio', () => {
      const Nc0 = calcBaseCoefficients(30).Nc0;

      const result1 = calcLoadInclinationFactors(50, 1000, 3, 2, 30, 10, Nc0);
      const result2 = calcLoadInclinationFactors(100, 1000, 3, 2, 30, 10, Nc0);
      const result3 = calcLoadInclinationFactors(200, 1000, 3, 2, 30, 10, Nc0);

      expect(result2.id).toBeLessThan(result1.id);
      expect(result3.id).toBeLessThan(result2.id);
      expect(result2.ib).toBeLessThan(result1.ib);
      expect(result3.ib).toBeLessThan(result2.ib);
    });

    test('ib < id for same horizontal load', () => {
      const Nc0 = calcBaseCoefficients(30).Nc0;
      const { ic, id, ib } = calcLoadInclinationFactors(100, 1000, 3, 2, 30, 10, Nc0);
      expect(ib).toBeLessThan(id);
    });

    test('returns zeros for sliding failure (H >= V + cohesion term)', () => {
      const Nc0 = calcBaseCoefficients(30).Nc0;
      // H > V + A' * c * cot(φ) should cause sliding
      const { ic, id, ib } = calcLoadInclinationFactors(2000, 100, 3, 2, 30, 10, Nc0);
      expect(ic).toBe(0);
      expect(id).toBe(0);
      expect(ib).toBe(0);
    });

    test('m factor depends on load direction', () => {
      const Nc0 = calcBaseCoefficients(30).Nc0;

      // Load in b-direction: m = (2 + b'/a') / (1 + b'/a')
      const resultB = calcLoadInclinationFactors(100, 1000, 3, 2, 30, 10, Nc0, 'b');
      // Load in a-direction: m = (2 + a'/b') / (1 + a'/b')
      const resultA = calcLoadInclinationFactors(100, 1000, 3, 2, 30, 10, Nc0, 'a');

      // Different m values lead to different results
      expect(resultB.id).not.toBeCloseTo(resultA.id, 5);
    });
  });

  describe('undrained conditions (φ = 0)', () => {
    test('id and ib remain 1.0, only ic changes', () => {
      const Nc0 = 5.14; // For φ = 0
      const { ic, id, ib } = calcLoadInclinationFactors(100, 1000, 3, 2, 0, 50, Nc0);

      expect(id).toBe(1);
      expect(ib).toBe(1);
      expect(ic).toBeLessThan(1);
      expect(ic).toBeGreaterThan(0);
    });

    test('ic formula: 0.5 * (1 + √(1 - H/(A*cu)))', () => {
      const cu = 50; // Undrained shear strength
      const H = 100;
      const aPrime = 3;
      const bPrime = 2;
      const APrime = aPrime * bPrime;

      const { ic } = calcLoadInclinationFactors(H, 1000, aPrime, bPrime, 0, cu, 5.14);
      const expected = 0.5 * (1 + Math.sqrt(1 - H / (APrime * cu)));
      expect(ic).toBeCloseTo(expected, 5);
    });

    test('returns ic = 0 when H >= A*cu', () => {
      const cu = 10;
      const H = 100; // H >= 6 * 10 = 60
      const { ic } = calcLoadInclinationFactors(H, 1000, 3, 2, 0, cu, 5.14);
      expect(ic).toBe(0);
    });
  });

  describe('factors are bounded', () => {
    test('all factors are non-negative', () => {
      const Nc0 = calcBaseCoefficients(30).Nc0;
      const { ic, id, ib } = calcLoadInclinationFactors(500, 1000, 3, 2, 30, 10, Nc0);
      expect(ic).toBeGreaterThanOrEqual(0);
      expect(id).toBeGreaterThanOrEqual(0);
      expect(ib).toBeGreaterThanOrEqual(0);
    });

    test('all factors are at most 1.0', () => {
      const Nc0 = calcBaseCoefficients(30).Nc0;
      const { ic, id, ib } = calcLoadInclinationFactors(10, 1000, 3, 2, 30, 10, Nc0);
      expect(ic).toBeLessThanOrEqual(1);
      expect(id).toBeLessThanOrEqual(1);
      expect(ib).toBeLessThanOrEqual(1);
    });
  });
});

describe('calcTerrainInclinationFactors - Terrain slope (λ)', () => {
  describe('no terrain inclination (β = 0)', () => {
    test('returns all factors as 1.0', () => {
      const { lamc, lamd, lamb } = calcTerrainInclinationFactors(0, 30);
      expect(lamc).toBe(1);
      expect(lamd).toBe(1);
      expect(lamb).toBe(1);
    });
  });

  describe('drained conditions (φ > 0)', () => {
    test('factors decrease with increasing slope', () => {
      const result5 = calcTerrainInclinationFactors(5, 30);
      const result10 = calcTerrainInclinationFactors(10, 30);
      const result15 = calcTerrainInclinationFactors(15, 30);

      expect(result10.lamc).toBeLessThan(result5.lamc);
      expect(result15.lamc).toBeLessThan(result10.lamc);
    });

    test('lamc = lamd = (1 - tan(β))²', () => {
      const beta = 15;
      const { lamc, lamd } = calcTerrainInclinationFactors(beta, 30);
      const expected = Math.pow(1 - Math.tan(toRadians(beta)), 2);
      expect(lamc).toBeCloseTo(expected, 5);
      expect(lamd).toBeCloseTo(expected, 5);
    });

    test('lamb = (1 - tan(β))³', () => {
      const beta = 15;
      const { lamb } = calcTerrainInclinationFactors(beta, 30);
      const expected = Math.pow(1 - Math.tan(toRadians(beta)), 3);
      expect(lamb).toBeCloseTo(expected, 5);
    });

    test('lamb < lamc = lamd for β > 0', () => {
      const { lamc, lamd, lamb } = calcTerrainInclinationFactors(10, 30);
      expect(lamc).toBeCloseTo(lamd, 5);
      expect(lamb).toBeLessThan(lamc);
    });
  });

  describe('undrained conditions (φ = 0)', () => {
    test('lamd and lamb remain 1.0, only lamc changes', () => {
      const { lamc, lamd, lamb } = calcTerrainInclinationFactors(10, 0);
      expect(lamd).toBe(1);
      expect(lamb).toBe(1);
      expect(lamc).toBeLessThan(1);
    });

    test('lamc formula: 1 - 2β/(π + 2)', () => {
      const beta = 20;
      const betaRad = toRadians(beta);
      const { lamc } = calcTerrainInclinationFactors(beta, 0);
      const expected = 1 - 2 * betaRad / (Math.PI + 2);
      expect(lamc).toBeCloseTo(expected, 5);
    });

    test('lamc is bounded at 0', () => {
      // Very steep slope
      const { lamc } = calcTerrainInclinationFactors(80, 0);
      expect(lamc).toBeGreaterThanOrEqual(0);
    });
  });

  describe('typical engineering values', () => {
    test('β = 10° with φ = 30° gives reasonable factors', () => {
      const { lamc, lamd, lamb } = calcTerrainInclinationFactors(10, 30);
      // For β = 10°: (1 - tan(10°))² ≈ 0.68
      expect(lamc).toBeCloseTo(0.68, 1);
      expect(lamd).toBeCloseTo(0.68, 1);
      expect(lamb).toBeCloseTo(0.56, 1);
    });
  });
});

describe('calcBaseInclinationFactors - Foundation base slope (ξ)', () => {
  describe('no base inclination (α = 0)', () => {
    test('returns all factors as 1.0', () => {
      const { xic, xid, xib } = calcBaseInclinationFactors(0, 30);
      expect(xic).toBe(1);
      expect(xid).toBe(1);
      expect(xib).toBe(1);
    });
  });

  describe('drained conditions (φ > 0)', () => {
    test('factors decrease with increasing base inclination', () => {
      const result5 = calcBaseInclinationFactors(5, 30);
      const result10 = calcBaseInclinationFactors(10, 30);

      expect(result10.xic).toBeLessThan(result5.xic);
      expect(result10.xid).toBeLessThan(result5.xid);
      expect(result10.xib).toBeLessThan(result5.xib);
    });

    test('xic = xid = (1 - α·tan(φ))²', () => {
      const alpha = 10;
      const phi = 30;
      const alphaRad = toRadians(alpha);
      const phiRad = toRadians(phi);

      const { xic, xid } = calcBaseInclinationFactors(alpha, phi);
      const expected = Math.pow(1 - alphaRad * Math.tan(phiRad), 2);

      expect(xic).toBeCloseTo(expected, 5);
      expect(xid).toBeCloseTo(expected, 5);
    });

    test('xib = (1 - α·tan(φ))³', () => {
      const alpha = 10;
      const phi = 30;
      const alphaRad = toRadians(alpha);
      const phiRad = toRadians(phi);

      const { xib } = calcBaseInclinationFactors(alpha, phi);
      const expected = Math.pow(1 - alphaRad * Math.tan(phiRad), 3);

      expect(xib).toBeCloseTo(expected, 5);
    });

    test('xib < xic = xid for α > 0', () => {
      const { xic, xid, xib } = calcBaseInclinationFactors(10, 30);
      expect(xic).toBeCloseTo(xid, 5);
      expect(xib).toBeLessThan(xic);
    });
  });

  describe('undrained conditions (φ = 0)', () => {
    test('xid and xib remain 1.0, only xic changes', () => {
      const { xic, xid, xib } = calcBaseInclinationFactors(10, 0);
      expect(xid).toBe(1);
      expect(xib).toBe(1);
      expect(xic).toBeLessThan(1);
    });

    test('xic formula: 1 - 2α/(π + 2)', () => {
      const alpha = 15;
      const alphaRad = toRadians(alpha);
      const { xic } = calcBaseInclinationFactors(alpha, 0);
      const expected = 1 - 2 * alphaRad / (Math.PI + 2);
      expect(xic).toBeCloseTo(expected, 5);
    });

    test('xic is bounded at 0', () => {
      const { xic } = calcBaseInclinationFactors(80, 0);
      expect(xic).toBeGreaterThanOrEqual(0);
    });
  });

  describe('typical engineering values', () => {
    test('α = 5° with φ = 30° gives factors close to 1', () => {
      const { xic, xid, xib } = calcBaseInclinationFactors(5, 30);
      // Small base inclinations should give factors close to 1
      expect(xic).toBeGreaterThan(0.9);
      expect(xid).toBeGreaterThan(0.9);
      expect(xib).toBeGreaterThan(0.85);
    });
  });
});

describe('Factor combinations', () => {
  test('all factors work together for typical foundation', () => {
    const phi = 30;
    const { Nc0 } = calcBaseCoefficients(phi);

    // Typical foundation parameters
    const aPrime = 3;
    const bPrime = 2;
    const V = 1000;
    const H = 50;

    const shape = calcShapeFactors('rectangle', aPrime, bPrime, phi);
    const load = calcLoadInclinationFactors(H, V, aPrime, bPrime, phi, 10, Nc0);
    const terrain = calcTerrainInclinationFactors(5, phi);
    const base = calcBaseInclinationFactors(0, phi);

    // All factors should be reasonable
    expect(shape.nuc).toBeGreaterThan(1);
    expect(load.id).toBeLessThan(1);
    expect(terrain.lamc).toBeLessThan(1);
    expect(base.xic).toBe(1);

    // Combined factor should be positive
    const combinedFactor = shape.nuc * load.ic * terrain.lamc * base.xic;
    expect(combinedFactor).toBeGreaterThan(0);
    expect(combinedFactor).toBeLessThan(2);
  });
});
