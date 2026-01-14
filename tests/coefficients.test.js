/**
 * Tests for DIN 4017 Bearing Capacity Coefficients
 * Reference values from DIN 4017:2006-03 Beiblatt 1
 */

import { describe, test, expect } from 'bun:test';
import {
  toRadians,
  calcNd0,
  calcNc0,
  calcNb0,
  calcBaseCoefficients
} from '../public/js/calculations/coefficients.js';

describe('toRadians', () => {
  test('converts 0 degrees to 0 radians', () => {
    expect(toRadians(0)).toBe(0);
  });

  test('converts 90 degrees to π/2 radians', () => {
    expect(toRadians(90)).toBeCloseTo(Math.PI / 2, 10);
  });

  test('converts 180 degrees to π radians', () => {
    expect(toRadians(180)).toBeCloseTo(Math.PI, 10);
  });

  test('converts 45 degrees correctly', () => {
    expect(toRadians(45)).toBeCloseTo(Math.PI / 4, 10);
  });

  test('handles negative angles', () => {
    expect(toRadians(-30)).toBeCloseTo(-Math.PI / 6, 10);
  });
});

describe('calcNd0 - Depth coefficient', () => {
  // DIN 4017 reference values (Table 1, Beiblatt 1)
  const referenceValues = [
    { phi: 0, Nd0: 1.0 },
    { phi: 5, Nd0: 1.57 },
    { phi: 10, Nd0: 2.47 },
    { phi: 15, Nd0: 3.94 },
    { phi: 17.5, Nd0: 5.00 },
    { phi: 20, Nd0: 6.40 },
    { phi: 22.5, Nd0: 8.23 },
    { phi: 25, Nd0: 10.66 },
    { phi: 27.5, Nd0: 13.94 },
    { phi: 30, Nd0: 18.40 },
    { phi: 32.5, Nd0: 24.59 },
    { phi: 35, Nd0: 33.30 },
    { phi: 37.5, Nd0: 45.87 },
    { phi: 40, Nd0: 64.20 },
    { phi: 42.5, Nd0: 91.64 },
    { phi: 45, Nd0: 133.87 }
  ];

  test('returns 1.0 for phi = 0 (special case)', () => {
    expect(calcNd0(0)).toBe(1.0);
  });

  // Test against DIN 4017 tabulated values with 2% tolerance
  referenceValues.forEach(({ phi, Nd0 }) => {
    test(`calculates Nd0 for φ' = ${phi}° (expected ~${Nd0})`, () => {
      const calculated = calcNd0(phi);
      // Use relative tolerance (1%) for larger values where table rounding matters
      const relativeError = Math.abs(calculated - Nd0) / Nd0;
      expect(relativeError).toBeLessThan(0.02); // 2% tolerance
    });
  });

  test('increases monotonically with phi', () => {
    let prev = calcNd0(0);
    for (let phi = 5; phi <= 45; phi += 5) {
      const curr = calcNd0(phi);
      expect(curr).toBeGreaterThan(prev);
      prev = curr;
    }
  });
});

describe('calcNc0 - Cohesion coefficient', () => {
  // DIN 4017 reference values
  const referenceValues = [
    { phi: 0, Nc0: 5.14 },
    { phi: 5, Nc0: 6.49 },
    { phi: 10, Nc0: 8.35 },
    { phi: 15, Nc0: 10.98 },
    { phi: 20, Nc0: 14.83 },
    { phi: 25, Nc0: 20.72 },
    { phi: 30, Nc0: 30.14 },
    { phi: 35, Nc0: 46.12 },
    { phi: 40, Nc0: 75.31 },
    { phi: 45, Nc0: 133.87 }
  ];

  test('returns 5.14 for phi = 0 (Prandtl solution)', () => {
    const Nd0 = calcNd0(0);
    expect(calcNc0(0, Nd0)).toBe(5.14);
  });

  // Test against DIN 4017 tabulated values
  referenceValues.forEach(({ phi, Nc0: expected }) => {
    test(`calculates Nc0 for φ' = ${phi}° (expected ~${expected})`, () => {
      const Nd0 = calcNd0(phi);
      const calculated = calcNc0(phi, Nd0);
      expect(calculated).toBeCloseTo(expected, 1);
    });
  });

  test('formula: Nc0 = (Nd0 - 1) / tan(φ) for phi > 0', () => {
    const phi = 30;
    const Nd0 = calcNd0(phi);
    const expected = (Nd0 - 1) / Math.tan(toRadians(phi));
    expect(calcNc0(phi, Nd0)).toBeCloseTo(expected, 10);
  });
});

describe('calcNb0 - Width coefficient', () => {
  // DIN 4017 reference values
  const referenceValues = [
    { phi: 0, Nb0: 0.0 },
    { phi: 5, Nb0: 0.05 },
    { phi: 10, Nb0: 0.26 },
    { phi: 15, Nb0: 0.79 },
    { phi: 20, Nb0: 1.97 },
    { phi: 25, Nb0: 4.50 },
    { phi: 30, Nb0: 10.05 },
    { phi: 35, Nb0: 22.64 },
    { phi: 40, Nb0: 53.00 },
    { phi: 45, Nb0: 132.87 }
  ];

  test('returns 0 for phi = 0', () => {
    const Nd0 = calcNd0(0);
    expect(calcNb0(0, Nd0)).toBe(0);
  });

  // Test against DIN 4017 tabulated values
  referenceValues.forEach(({ phi, Nb0: expected }) => {
    test(`calculates Nb0 for φ' = ${phi}° (expected ~${expected})`, () => {
      const Nd0 = calcNd0(phi);
      const calculated = calcNb0(phi, Nd0);
      // Use relative tolerance for larger values where table rounding matters
      if (expected > 1) {
        const relativeError = Math.abs(calculated - expected) / expected;
        expect(relativeError).toBeLessThan(0.02); // 2% tolerance
      } else {
        expect(calculated).toBeCloseTo(expected, 1);
      }
    });
  });

  test('formula: Nb0 = (Nd0 - 1) * tan(φ) for phi > 0', () => {
    const phi = 30;
    const Nd0 = calcNd0(phi);
    const expected = (Nd0 - 1) * Math.tan(toRadians(phi));
    expect(calcNb0(phi, Nd0)).toBeCloseTo(expected, 10);
  });
});

describe('calcBaseCoefficients - Combined calculation', () => {
  test('returns all three coefficients', () => {
    const result = calcBaseCoefficients(30);
    expect(result).toHaveProperty('Nc0');
    expect(result).toHaveProperty('Nd0');
    expect(result).toHaveProperty('Nb0');
  });

  test('returns correct values for phi = 0', () => {
    const { Nc0, Nd0, Nb0 } = calcBaseCoefficients(0);
    expect(Nd0).toBe(1.0);
    expect(Nc0).toBe(5.14);
    expect(Nb0).toBe(0.0);
  });

  test('returns correct values for phi = 30', () => {
    const { Nc0, Nd0, Nb0 } = calcBaseCoefficients(30);
    expect(Nd0).toBeCloseTo(18.40, 1);
    expect(Nc0).toBeCloseTo(30.14, 1);
    expect(Nb0).toBeCloseTo(10.05, 0);
  });

  test('coefficients satisfy Nc0 > Nd0 > Nb0 for small phi', () => {
    const { Nc0, Nd0, Nb0 } = calcBaseCoefficients(20);
    expect(Nc0).toBeGreaterThan(Nd0);
    expect(Nd0).toBeGreaterThan(Nb0);
  });

  test('relationship: Nc0 approaches Nd0 as phi approaches 45°', () => {
    const { Nc0, Nd0 } = calcBaseCoefficients(45);
    // At phi = 45°, Nc0 ≈ Nd0
    expect(Math.abs(Nc0 - Nd0) / Nd0).toBeLessThan(0.01);
  });
});

describe('Edge cases and numerical stability', () => {
  test('handles very small friction angles', () => {
    const { Nc0, Nd0, Nb0 } = calcBaseCoefficients(0.1);
    expect(Nd0).toBeGreaterThan(1);
    expect(Nc0).toBeGreaterThan(5);
    expect(Nb0).toBeGreaterThan(0);
  });

  test('handles typical engineering values (25-35 degrees)', () => {
    for (const phi of [25, 27.5, 30, 32.5, 35]) {
      const result = calcBaseCoefficients(phi);
      expect(result.Nd0).toBeFinite();
      expect(result.Nc0).toBeFinite();
      expect(result.Nb0).toBeFinite();
      expect(result.Nd0).toBeGreaterThan(0);
      expect(result.Nc0).toBeGreaterThan(0);
      expect(result.Nb0).toBeGreaterThan(0);
    }
  });

  test('handles high friction angles (up to 45 degrees)', () => {
    const { Nc0, Nd0, Nb0 } = calcBaseCoefficients(45);
    // Use 2% relative tolerance for high values (table rounding)
    expect(Math.abs(Nd0 - 133.87) / 133.87).toBeLessThan(0.02);
    expect(Math.abs(Nc0 - 133.87) / 133.87).toBeLessThan(0.02);
    expect(Math.abs(Nb0 - 132.87) / 132.87).toBeLessThan(0.02);
  });
});
