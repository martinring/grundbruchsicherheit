/**
 * Multi-layer Soil Handling
 * Berechnung der maßgebenden Bodenparameter bei geschichtetem Boden
 */

/**
 * Calculate the failure zone depth
 * Approximate depth of the failure surface below foundation base
 * Typically ~1.5 to 2.0 times the effective width b'
 *
 * @param {number} bPrime - Effective width b' in m
 * @param {number} phi - Friction angle φ' in degrees (for estimation)
 * @returns {number} Failure zone depth in m
 */
export function calcFailureZoneDepth(bPrime, phi) {
  // Simplified approach: depth factor increases with friction angle
  // For practical purposes: 1.5 * b' for low φ, up to 2.0 * b' for high φ
  const factor = 1.5 + 0.5 * (phi / 45);
  return factor * bPrime;
}

/**
 * Calculate weighted average soil parameters within failure zone
 *
 * The method considers all soil layers that fall within the failure zone
 * and calculates a weighted average based on the thickness of each layer
 * within the zone.
 *
 * @param {Array} layers - Array of soil layer objects
 * @param {number} foundationDepth - Embedment depth d in m
 * @param {number} bPrime - Effective width b' in m
 * @param {number} groundwaterDepth - Groundwater level below ground surface in m
 * @returns {{phi: number, c: number, gamma1: number, gamma2: number}}
 */
export function calcWeightedSoilParams(layers, foundationDepth, bPrime, groundwaterDepth) {
  if (!layers || layers.length === 0) {
    return { phi: 30, c: 0, gamma1: 18, gamma2: 18 };
  }

  // Calculate failure zone depth
  const estimatedPhi = layers[0].phi || 30;
  const failureDepth = calcFailureZoneDepth(bPrime, estimatedPhi);

  // Zone boundaries (from ground surface)
  const zoneTop = foundationDepth; // Foundation base level
  const zoneBottom = foundationDepth + failureDepth;

  // Calculate cumulative depths for each layer
  let cumulativeDepth = 0;
  const layersWithDepths = layers.map(layer => {
    const top = cumulativeDepth;
    cumulativeDepth += layer.thickness;
    return {
      ...layer,
      topDepth: top,
      bottomDepth: cumulativeDepth
    };
  });

  // Calculate weighted averages for zone below foundation (for φ, c, γ2)
  let totalWeight = 0;
  let weightedPhi = 0;
  let weightedC = 0;
  let weightedGamma2 = 0;

  for (const layer of layersWithDepths) {
    // Find intersection with failure zone
    const intersectTop = Math.max(layer.topDepth, zoneTop);
    const intersectBottom = Math.min(layer.bottomDepth, zoneBottom);

    if (intersectBottom > intersectTop) {
      const thickness = intersectBottom - intersectTop;

      // Determine if layer is below groundwater
      const layerMidpoint = (intersectTop + intersectBottom) / 2;
      const isSubmerged = layerMidpoint > groundwaterDepth;
      const gamma = isSubmerged ? (layer.gammaPrime || layer.gamma - 10) : layer.gamma;

      totalWeight += thickness;
      weightedPhi += layer.phi * thickness;
      weightedC += layer.c * thickness;
      weightedGamma2 += gamma * thickness;
    }
  }

  // Calculate γ1 (above foundation base)
  let gamma1Weight = 0;
  let weightedGamma1 = 0;

  for (const layer of layersWithDepths) {
    const intersectTop = Math.max(layer.topDepth, 0);
    const intersectBottom = Math.min(layer.bottomDepth, foundationDepth);

    if (intersectBottom > intersectTop) {
      const thickness = intersectBottom - intersectTop;

      // Determine if layer is below groundwater
      const layerMidpoint = (intersectTop + intersectBottom) / 2;
      const isSubmerged = layerMidpoint > groundwaterDepth;
      const gamma = isSubmerged ? (layer.gammaPrime || layer.gamma - 10) : layer.gamma;

      gamma1Weight += thickness;
      weightedGamma1 += gamma * thickness;
    }
  }

  // Return weighted averages
  const phi = totalWeight > 0 ? weightedPhi / totalWeight : 30;
  const c = totalWeight > 0 ? weightedC / totalWeight : 0;
  const gamma2 = totalWeight > 0 ? weightedGamma2 / totalWeight : 18;
  const gamma1 = gamma1Weight > 0 ? weightedGamma1 / gamma1Weight : gamma2;

  return {
    phi: Math.round(phi * 10) / 10,
    c: Math.round(c * 10) / 10,
    gamma1: Math.round(gamma1 * 10) / 10,
    gamma2: Math.round(gamma2 * 10) / 10
  };
}

/**
 * Get effective unit weight considering groundwater
 *
 * @param {number} gamma - Total unit weight in kN/m³
 * @param {number} gammaPrime - Submerged unit weight in kN/m³
 * @param {number} depth - Depth to check in m
 * @param {number} groundwaterDepth - Groundwater depth in m
 * @returns {number} Effective unit weight in kN/m³
 */
export function getEffectiveGamma(gamma, gammaPrime, depth, groundwaterDepth) {
  if (depth > groundwaterDepth) {
    return gammaPrime || (gamma - 10);
  }
  return gamma;
}
