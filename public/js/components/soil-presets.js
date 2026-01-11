/**
 * Soil Type Presets
 * Vordefinierte Bodenarten nach typischen Kennwerten
 */

export const soilPresets = {
  sand_loose: {
    name: 'Sand, locker',
    phi: 30,
    c: 0,
    gamma: 17,
    gammaPrime: 9,
    color: '#e6d5a8'
  },
  sand_medium: {
    name: 'Sand, mitteldicht',
    phi: 32.5,
    c: 0,
    gamma: 18,
    gammaPrime: 10,
    color: '#dcc896'
  },
  sand_dense: {
    name: 'Sand, dicht',
    phi: 35,
    c: 0,
    gamma: 19,
    gammaPrime: 11,
    color: '#d4bc82'
  },
  gravel: {
    name: 'Kies',
    phi: 35,
    c: 0,
    gamma: 19,
    gammaPrime: 11,
    color: '#a9a9a9'
  },
  gravel_sandy: {
    name: 'Kies, sandig',
    phi: 37.5,
    c: 0,
    gamma: 20,
    gammaPrime: 12,
    color: '#b8b8a0'
  },
  silt: {
    name: 'Schluff',
    phi: 27.5,
    c: 5,
    gamma: 18,
    gammaPrime: 9,
    color: '#c9b896'
  },
  clay_soft: {
    name: 'Ton, weich',
    phi: 17.5,
    c: 15,
    gamma: 18,
    gammaPrime: 8,
    color: '#c4a574'
  },
  clay_stiff: {
    name: 'Ton, steif',
    phi: 22,
    c: 25,
    gamma: 20,
    gammaPrime: 10,
    color: '#b89470'
  },
  clay_hard: {
    name: 'Ton, halbfest',
    phi: 25,
    c: 40,
    gamma: 21,
    gammaPrime: 11,
    color: '#a07850'
  },
  loam: {
    name: 'Lehm',
    phi: 25,
    c: 10,
    gamma: 19,
    gammaPrime: 10,
    color: '#c4a882'
  },
  fill: {
    name: 'Auffüllung',
    phi: 27.5,
    c: 0,
    gamma: 17,
    gammaPrime: 9,
    color: '#8b7355'
  },
  rock_weathered: {
    name: 'Fels, verwittert',
    phi: 35,
    c: 50,
    gamma: 22,
    gammaPrime: 13,
    color: '#808080'
  }
};

/**
 * Get preset by ID
 */
export function getSoilPreset(id) {
  return soilPresets[id] || null;
}

/**
 * Get all presets as array for dropdown
 */
export function getSoilPresetOptions() {
  return Object.entries(soilPresets).map(([id, preset]) => ({
    id,
    name: preset.name,
    ...preset
  }));
}
