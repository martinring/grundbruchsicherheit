/**
 * Example Presets
 * Vordefinierte Beispielkonfigurationen
 */

export const presets = {
  sand: {
    name: 'Sandboden',
    description: 'Typischer mitteldicht gelagerter Sand',
    data: {
      foundationType: 'rectangle',
      dimA: 3.0,
      dimB: 2.0,
      dimD: 1.0,
      loadV: 600,
      loadH: 0,
      eccA: 0,
      eccB: 0,
      angleAlpha: 0,
      angleBeta: 0,
      groundwaterDepth: 10,
      soilLayers: JSON.stringify([
        {
          id: 1,
          name: 'Sand, mitteldicht',
          soilType: 'sand_medium',
          thickness: 15,
          phi: 32.5,
          c: 0,
          gamma: 18,
          gammaPrime: 10
        }
      ])
    }
  },

  clay: {
    name: 'Steifer Ton',
    description: 'Steifer bis halbfester Ton mit Kohäsion',
    data: {
      foundationType: 'rectangle',
      dimA: 2.5,
      dimB: 2.0,
      dimD: 1.5,
      loadV: 400,
      loadH: 20,
      eccA: 0.1,
      eccB: 0,
      angleAlpha: 0,
      angleBeta: 0,
      groundwaterDepth: 8,
      soilLayers: JSON.stringify([
        {
          id: 1,
          name: 'Ton, steif',
          soilType: 'clay_stiff',
          thickness: 12,
          phi: 22,
          c: 25,
          gamma: 20,
          gammaPrime: 10
        }
      ])
    }
  },

  gravel: {
    name: 'Kies',
    description: 'Gut abgestufter Kies, dicht gelagert',
    data: {
      foundationType: 'square',
      dimA: 2.0,
      dimB: 2.0,
      dimD: 0.8,
      loadV: 800,
      loadH: 0,
      eccA: 0,
      eccB: 0,
      angleAlpha: 0,
      angleBeta: 0,
      groundwaterDepth: 15,
      soilLayers: JSON.stringify([
        {
          id: 1,
          name: 'Kies',
          soilType: 'gravel',
          thickness: 20,
          phi: 35,
          c: 0,
          gamma: 19,
          gammaPrime: 11
        }
      ])
    }
  },

  layered: {
    name: 'Geschichteter Boden',
    description: 'Sand über Ton mit Grundwassereinfluss',
    data: {
      foundationType: 'rectangle',
      dimA: 4.0,
      dimB: 2.5,
      dimD: 1.2,
      loadV: 700,
      loadH: 50,
      eccA: 0.15,
      eccB: 0.1,
      angleAlpha: 0,
      angleBeta: 5,
      groundwaterDepth: 3.5,
      soilLayers: JSON.stringify([
        {
          id: 1,
          name: 'Sand, locker',
          soilType: 'sand_loose',
          thickness: 2.0,
          phi: 30,
          c: 0,
          gamma: 17,
          gammaPrime: 9
        },
        {
          id: 2,
          name: 'Schluff',
          soilType: 'silt',
          thickness: 4.0,
          phi: 27.5,
          c: 5,
          gamma: 18,
          gammaPrime: 9
        },
        {
          id: 3,
          name: 'Ton, steif',
          soilType: 'clay_stiff',
          thickness: 8.0,
          phi: 22,
          c: 25,
          gamma: 20,
          gammaPrime: 10
        }
      ])
    }
  }
};

/**
 * Apply a preset to the state
 * @param {string} presetId - Preset identifier
 * @param {Object} state - Application state object
 */
export function applyPreset(presetId, state) {
  const preset = presets[presetId];
  if (!preset) return false;

  for (const [key, value] of Object.entries(preset.data)) {
    state.setState({ [key]: value });
  }

  return true;
}

/**
 * Get preset info
 * @param {string} presetId - Preset identifier
 */
export function getPresetInfo(presetId) {
  return presets[presetId] || null;
}
