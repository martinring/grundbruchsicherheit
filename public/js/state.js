/**
 * Application State Management
 * Reactive state with subscription pattern
 */

/**
 * Create a reactive state object
 * Changes to state properties trigger callbacks
 */
export function createState(initialState) {
  const listeners = new Set();
  let state = { ...initialState };
  let updateTimeout = null;

  const handler = {
    set(target, property, value) {
      const oldValue = target[property];
      if (oldValue !== value) {
        target[property] = value;
        scheduleUpdate();
      }
      return true;
    },
    get(target, property) {
      return target[property];
    }
  };

  function scheduleUpdate() {
    if (updateTimeout) return;
    updateTimeout = setTimeout(() => {
      updateTimeout = null;
      notifyListeners();
    }, 0);
  }

  function notifyListeners() {
    for (const listener of listeners) {
      try {
        listener(state);
      } catch (error) {
        console.error('State listener error:', error);
      }
    }
  }

  const proxy = new Proxy(state, handler);

  return {
    /**
     * Get current state
     */
    getState() {
      return { ...state };
    },

    /**
     * Update multiple properties at once
     */
    setState(updates) {
      let changed = false;
      for (const [key, value] of Object.entries(updates)) {
        if (state[key] !== value) {
          state[key] = value;
          changed = true;
        }
      }
      if (changed) {
        scheduleUpdate();
      }
    },

    /**
     * Subscribe to state changes
     * Returns unsubscribe function
     */
    subscribe(listener) {
      listeners.add(listener);
      // Call immediately with current state
      listener(state);
      return () => listeners.delete(listener);
    },

    /**
     * Direct state access (for reading/writing individual properties)
     */
    state: proxy
  };
}

/**
 * Default application state
 */
export const defaultState = {
  // Foundation
  foundationType: 'rectangle',
  dimA: 3.0,
  dimB: 2.0,
  dimD: 1.0,

  // Loads
  loadV: 500,
  loadH: 0,
  eccA: 0,
  eccB: 0,

  // Angles
  angleAlpha: 0,
  angleBeta: 0,

  // Soil layers (array stored as JSON string for reactivity)
  soilLayers: JSON.stringify([
    { id: 1, name: 'Sand, mitteldicht', soilType: 'sand_medium', thickness: 10, phi: 32.5, c: 0, gamma: 18, gammaPrime: 10 }
  ]),
  groundwaterDepth: 10,

  // Design
  designSituation: 'BS-P',

  // Results (will be populated by calculation)
  results: null
};

/**
 * Parse soil layers from state
 */
export function parseSoilLayers(layersJson) {
  try {
    return JSON.parse(layersJson);
  } catch {
    return [{ id: 1, thickness: 10, phi: 30, c: 0, gamma: 18, gammaPrime: 10 }];
  }
}

/**
 * Create the application state store
 */
export const appState = createState(defaultState);
