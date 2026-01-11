/**
 * Grundbruchsicherheit - Main Application
 * DIN 4017:2006-03 Bearing Capacity Calculator
 */

import { appState, parseSoilLayers } from './state.js';
import { calculateBearingCapacity, formatNumber } from './calculations/din4017.js';
import { applyPreset } from './presets.js';
import { createVisualization } from './visualization/foundation-diagram.js';
import { initHelpTooltips } from './components/help-tooltip.js';
import { soilPresets } from './components/soil-presets.js';

// DOM References
let elements = {};

/**
 * Initialize application
 */
function init() {
  // Cache DOM elements
  cacheElements();

  // Set up event listeners
  setupEventListeners();

  // Initialize soil layers UI
  renderSoilLayers();

  // Initialize help tooltips
  initHelpTooltips();

  // Subscribe to state changes
  appState.subscribe(onStateChange);

  // Initial calculation
  calculate();

  console.log('Grundbruchsicherheit App initialized');
}

/**
 * Cache frequently accessed DOM elements
 */
function cacheElements() {
  elements = {
    // Foundation
    foundationTypeBtns: document.querySelectorAll('.foundation-type-btn'),
    dimA: document.getElementById('dim-a'),
    dimB: document.getElementById('dim-b'),
    dimD: document.getElementById('dim-d'),
    dimAGroup: document.getElementById('dim-a-group'),
    dimBGroup: document.getElementById('dim-b-group'),

    // Loads
    loadV: document.getElementById('load-v'),
    loadH: document.getElementById('load-h'),
    eccA: document.getElementById('ecc-a'),
    eccB: document.getElementById('ecc-b'),
    angleAlpha: document.getElementById('angle-alpha'),
    angleBeta: document.getElementById('angle-beta'),

    // Soil
    soilLayersContainer: document.getElementById('soil-layers-container'),
    addLayerBtn: document.getElementById('add-layer-btn'),
    groundwater: document.getElementById('groundwater'),

    // Design
    designSituation: document.getElementById('design-situation'),
    presetSelect: document.getElementById('preset-select'),

    // Visualization
    visualization: document.getElementById('visualization'),

    // Results
    resultRnk: document.getElementById('result-rnk'),
    resultRnd: document.getElementById('result-rnd'),
    resultUtilization: document.getElementById('result-utilization'),
    utilizationFill: document.getElementById('utilization-fill'),
    utilizationText: document.getElementById('utilization-text'),
    statusIndicator: document.getElementById('status-indicator'),

    // Effective dimensions
    effA: document.getElementById('eff-a'),
    effB: document.getElementById('eff-b'),
    effArea: document.getElementById('eff-area'),

    // Soil params
    soilPhi: document.getElementById('soil-phi'),
    soilC: document.getElementById('soil-c'),
    soilGamma1: document.getElementById('soil-gamma1'),
    soilGamma2: document.getElementById('soil-gamma2'),

    // Coefficients
    coefNc0: document.getElementById('coef-nc0'),
    coefNd0: document.getElementById('coef-nd0'),
    coefNb0: document.getElementById('coef-nb0'),
    coefNuc: document.getElementById('coef-nuc'),
    coefNud: document.getElementById('coef-nud'),
    coefNub: document.getElementById('coef-nub'),
    coefIc: document.getElementById('coef-ic'),
    coefId: document.getElementById('coef-id'),
    coefIb: document.getElementById('coef-ib'),
    coefLamc: document.getElementById('coef-lamc'),
    coefLamd: document.getElementById('coef-lamd'),
    coefLamb: document.getElementById('coef-lamb'),
    coefXic: document.getElementById('coef-xic'),
    coefXid: document.getElementById('coef-xid'),
    coefXib: document.getElementById('coef-xib'),
    coefNc: document.getElementById('coef-nc'),
    coefNd: document.getElementById('coef-nd'),
    coefNb: document.getElementById('coef-nb'),

    // Components
    compC: document.getElementById('comp-c'),
    compD: document.getElementById('comp-d'),
    compB: document.getElementById('comp-b'),
    sigma0fk: document.getElementById('sigma-0fk'),

    // Print
    printBtn: document.getElementById('print-btn')
  };
}

/**
 * Set up event listeners
 */
function setupEventListeners() {
  // Foundation type buttons
  elements.foundationTypeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      elements.foundationTypeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      appState.setState({ foundationType: btn.dataset.type });
      updateDimensionInputs(btn.dataset.type);
    });
  });

  // Dimension inputs
  elements.dimA.addEventListener('input', () => {
    appState.setState({ dimA: parseFloat(elements.dimA.value) || 0 });
  });
  elements.dimB.addEventListener('input', () => {
    appState.setState({ dimB: parseFloat(elements.dimB.value) || 0 });
  });
  elements.dimD.addEventListener('input', () => {
    appState.setState({ dimD: parseFloat(elements.dimD.value) || 0 });
  });

  // Load inputs
  elements.loadV.addEventListener('input', () => {
    appState.setState({ loadV: parseFloat(elements.loadV.value) || 0 });
  });
  elements.loadH.addEventListener('input', () => {
    appState.setState({ loadH: parseFloat(elements.loadH.value) || 0 });
  });
  elements.eccA.addEventListener('input', () => {
    appState.setState({ eccA: parseFloat(elements.eccA.value) || 0 });
  });
  elements.eccB.addEventListener('input', () => {
    appState.setState({ eccB: parseFloat(elements.eccB.value) || 0 });
  });

  // Angle inputs
  elements.angleAlpha.addEventListener('input', () => {
    appState.setState({ angleAlpha: parseFloat(elements.angleAlpha.value) || 0 });
  });
  elements.angleBeta.addEventListener('input', () => {
    appState.setState({ angleBeta: parseFloat(elements.angleBeta.value) || 0 });
  });

  // Groundwater
  elements.groundwater.addEventListener('input', () => {
    appState.setState({ groundwaterDepth: parseFloat(elements.groundwater.value) || 0 });
  });

  // Add soil layer button with dropdown menu
  const addLayerMenu = document.getElementById('add-layer-menu');

  elements.addLayerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    addLayerMenu.classList.toggle('show');
  });

  // Handle preset selection from menu
  addLayerMenu.querySelectorAll('button[data-preset]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const presetId = btn.dataset.preset;
      addSoilLayer(presetId === 'custom' ? null : presetId);
      addLayerMenu.classList.remove('show');
    });
  });

  // Close menu on outside click
  document.addEventListener('click', () => {
    addLayerMenu.classList.remove('show');
  });

  // Design situation
  elements.designSituation.addEventListener('change', () => {
    appState.setState({ designSituation: elements.designSituation.value });
  });

  // Preset selector
  elements.presetSelect.addEventListener('change', () => {
    const presetId = elements.presetSelect.value;
    if (presetId) {
      applyPreset(presetId, appState);
      syncUIFromState();
      elements.presetSelect.value = '';
    }
  });

  // Print button
  elements.printBtn.addEventListener('click', () => {
    window.print();
  });

  // Collapsible sections
  document.querySelectorAll('.collapsible-header').forEach(header => {
    header.addEventListener('click', () => {
      header.classList.toggle('collapsed');
      const body = document.getElementById(header.dataset.target);
      if (body) {
        body.classList.toggle('collapsed');
      }
    });
  });
}

/**
 * Update dimension inputs based on foundation type
 */
function updateDimensionInputs(type) {
  const state = appState.getState();

  switch (type) {
    case 'strip':
      elements.dimAGroup.style.display = 'flex';
      elements.dimBGroup.style.display = 'flex';
      // For strip, a is much larger than b
      if (state.dimA <= state.dimB) {
        elements.dimA.value = state.dimB * 10;
        appState.setState({ dimA: state.dimB * 10 });
      }
      break;

    case 'square':
      elements.dimAGroup.style.display = 'none';
      elements.dimBGroup.style.display = 'flex';
      // a = b for square
      appState.setState({ dimA: state.dimB });
      break;

    case 'circle':
      elements.dimAGroup.style.display = 'none';
      elements.dimBGroup.style.display = 'flex';
      // b is diameter
      elements.dimBGroup.querySelector('label .unit').textContent = '(Durchmesser)';
      appState.setState({ dimA: state.dimB });
      break;

    default: // rectangle
      elements.dimAGroup.style.display = 'flex';
      elements.dimBGroup.style.display = 'flex';
      elements.dimBGroup.querySelector('label .unit').textContent = '(Breite)';
      break;
  }
}

/**
 * Render soil layers UI as table
 */
function renderSoilLayers() {
  const layers = parseSoilLayers(appState.getState().soilLayers);
  const tbody = document.querySelector('#soil-layers-container tbody');
  if (!tbody) {
    console.error('Soil layers tbody not found');
    return;
  }
  tbody.innerHTML = '';

  layers.forEach((layer, index) => {
    const row = createSoilLayerRow(layer, index);
    tbody.appendChild(row);
  });
}

/**
 * Create a soil layer row (compact table style)
 */
function createSoilLayerRow(layer, index) {
  const row = document.createElement('tr');
  row.className = 'soil-layer-row';
  row.dataset.layerId = layer.id;

  row.innerHTML = `
    <td class="col-num">${index + 1}</td>
    <td class="col-name"><input type="text" class="layer-name" value="${layer.name || ''}" placeholder="Bezeichnung"></td>
    <td class="col-h"><input type="number" class="layer-thickness" value="${layer.thickness}" step="0.1" min="0.1"></td>
    <td class="col-phi"><input type="number" class="layer-phi" value="${layer.phi}" step="0.5" min="0" max="45"></td>
    <td class="col-c"><input type="number" class="layer-c" value="${layer.c}" step="1" min="0"></td>
    <td class="col-gamma"><input type="number" class="layer-gamma" value="${layer.gamma}" step="0.5" min="10" max="25"></td>
    <td class="col-gamma-prime"><input type="number" class="layer-gamma-prime" value="${layer.gammaPrime}" step="0.5" min="5" max="15"></td>
    <td class="col-actions"><button type="button" class="btn-icon btn-sm btn-danger remove-layer" title="Entfernen">×</button></td>
  `;

  // Event listeners for inputs
  const inputs = row.querySelectorAll('input');
  inputs.forEach(input => {
    input.addEventListener('input', () => updateSoilLayer(layer.id, row));
  });

  // Remove button
  const removeBtn = row.querySelector('.remove-layer');
  removeBtn.addEventListener('click', () => removeSoilLayer(layer.id));

  return row;
}

/**
 * Update a soil layer
 */
function updateSoilLayer(id, row) {
  const layers = parseSoilLayers(appState.getState().soilLayers);
  const layerIndex = layers.findIndex(l => l.id === id);

  if (layerIndex !== -1) {
    const existingLayer = layers[layerIndex];
    layers[layerIndex] = {
      id,
      name: row.querySelector('.layer-name').value || '',
      soilType: existingLayer.soilType,
      thickness: parseFloat(row.querySelector('.layer-thickness').value) || 1,
      phi: parseFloat(row.querySelector('.layer-phi').value) || 30,
      c: parseFloat(row.querySelector('.layer-c').value) || 0,
      gamma: parseFloat(row.querySelector('.layer-gamma').value) || 18,
      gammaPrime: parseFloat(row.querySelector('.layer-gamma-prime').value) || 10
    };
    appState.setState({ soilLayers: JSON.stringify(layers) });
  }
}

/**
 * Add a new soil layer (optionally from preset)
 */
function addSoilLayer(presetId = null) {
  const layers = parseSoilLayers(appState.getState().soilLayers);
  const newId = Math.max(...layers.map(l => l.id), 0) + 1;

  let newLayer;

  if (presetId && soilPresets[presetId]) {
    const preset = soilPresets[presetId];
    newLayer = {
      id: newId,
      name: preset.name,
      soilType: presetId,
      thickness: 5,
      phi: preset.phi,
      c: preset.c,
      gamma: preset.gamma,
      gammaPrime: preset.gammaPrime
    };
  } else {
    newLayer = {
      id: newId,
      name: `Schicht ${newId}`,
      soilType: null,
      thickness: 5,
      phi: 30,
      c: 0,
      gamma: 18,
      gammaPrime: 10
    };
  }

  layers.push(newLayer);
  appState.setState({ soilLayers: JSON.stringify(layers) });
  renderSoilLayers();
}

/**
 * Remove a soil layer
 */
function removeSoilLayer(id) {
  const layers = parseSoilLayers(appState.getState().soilLayers);

  if (layers.length <= 1) {
    alert('Mindestens eine Bodenschicht ist erforderlich.');
    return;
  }

  const newLayers = layers.filter(l => l.id !== id);
  appState.setState({ soilLayers: JSON.stringify(newLayers) });
  renderSoilLayers();
}

/**
 * Sync UI from state (after preset load)
 */
function syncUIFromState() {
  const state = appState.getState();

  // Foundation type
  elements.foundationTypeBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.type === state.foundationType);
  });
  updateDimensionInputs(state.foundationType);

  // Dimensions
  elements.dimA.value = state.dimA;
  elements.dimB.value = state.dimB;
  elements.dimD.value = state.dimD;

  // Loads
  elements.loadV.value = state.loadV;
  elements.loadH.value = state.loadH;
  elements.eccA.value = state.eccA;
  elements.eccB.value = state.eccB;

  // Angles
  elements.angleAlpha.value = state.angleAlpha;
  elements.angleBeta.value = state.angleBeta;

  // Groundwater
  elements.groundwater.value = state.groundwaterDepth;

  // Design situation
  elements.designSituation.value = state.designSituation;

  // Soil layers
  renderSoilLayers();
}

/**
 * State change handler
 */
function onStateChange(state) {
  calculate();
}

/**
 * Perform calculation and update UI
 */
function calculate() {
  const state = appState.getState();
  const layers = parseSoilLayers(state.soilLayers);

  // Run calculation
  const results = calculateBearingCapacity({
    type: state.foundationType,
    a: state.dimA,
    b: state.dimB,
    d: state.dimD,
    V: state.loadV,
    H: state.loadH,
    ea: state.eccA,
    eb: state.eccB,
    alpha: state.angleAlpha,
    beta: state.angleBeta,
    layers,
    groundwaterDepth: state.groundwaterDepth,
    designSituation: state.designSituation
  });

  // Update UI
  updateResultsUI(results);
  updateVisualization(state, results, layers);
}

/**
 * Update results UI
 */
function updateResultsUI(results) {
  const { effectiveDimensions, soilParams, baseCoefficients, factors, coefficients, components, results: res } = results;

  // Main results
  elements.resultRnk.querySelector('.result-box__value').textContent = formatNumber(res.Rnk, 1);
  elements.resultRnd.querySelector('.result-box__value').textContent = formatNumber(res.Rnd, 1);

  // Utilization
  const utilPercent = res.utilization * 100;
  elements.resultUtilization.textContent = formatNumber(res.utilization, 3);
  elements.utilizationFill.style.width = Math.min(utilPercent, 100) + '%';
  elements.utilizationText.textContent = formatNumber(utilPercent, 1) + '%';

  // Utilization bar color
  elements.utilizationFill.classList.remove('utilization-bar__fill--warning', 'utilization-bar__fill--danger');
  if (utilPercent > 100) {
    elements.utilizationFill.classList.add('utilization-bar__fill--danger');
  } else if (utilPercent > 90) {
    elements.utilizationFill.classList.add('utilization-bar__fill--warning');
  }

  // Status indicator
  if (res.isAdequate) {
    elements.statusIndicator.className = 'status status--success';
    elements.statusIndicator.textContent = '✓ Nachweis erfüllt';
  } else {
    elements.statusIndicator.className = 'status status--danger';
    elements.statusIndicator.textContent = '✗ Nachweis nicht erfüllt';
  }

  // Effective dimensions
  elements.effA.textContent = formatNumber(effectiveDimensions.aPrime, 2) + ' m';
  elements.effB.textContent = formatNumber(effectiveDimensions.bPrime, 2) + ' m';
  elements.effArea.textContent = formatNumber(effectiveDimensions.APrime, 2) + ' m²';

  // Soil parameters
  elements.soilPhi.textContent = formatNumber(soilParams.phi, 1) + '°';
  elements.soilC.textContent = formatNumber(soilParams.c, 1) + ' kN/m²';
  elements.soilGamma1.textContent = formatNumber(soilParams.gamma1, 1) + ' kN/m³';
  elements.soilGamma2.textContent = formatNumber(soilParams.gamma2, 1) + ' kN/m³';

  // Base coefficients
  elements.coefNc0.textContent = formatNumber(baseCoefficients.Nc0, 2);
  elements.coefNd0.textContent = formatNumber(baseCoefficients.Nd0, 2);
  elements.coefNb0.textContent = formatNumber(baseCoefficients.Nb0, 2);

  // Shape factors
  elements.coefNuc.textContent = formatNumber(factors.shape.nuc, 3);
  elements.coefNud.textContent = formatNumber(factors.shape.nud, 3);
  elements.coefNub.textContent = formatNumber(factors.shape.nub, 3);

  // Load inclination factors
  elements.coefIc.textContent = formatNumber(factors.loadInclination.ic, 3);
  elements.coefId.textContent = formatNumber(factors.loadInclination.id, 3);
  elements.coefIb.textContent = formatNumber(factors.loadInclination.ib, 3);

  // Terrain factors
  elements.coefLamc.textContent = formatNumber(factors.terrainInclination.lamc, 3);
  elements.coefLamd.textContent = formatNumber(factors.terrainInclination.lamd, 3);
  elements.coefLamb.textContent = formatNumber(factors.terrainInclination.lamb, 3);

  // Base inclination factors
  elements.coefXic.textContent = formatNumber(factors.baseInclination.xic, 3);
  elements.coefXid.textContent = formatNumber(factors.baseInclination.xid, 3);
  elements.coefXib.textContent = formatNumber(factors.baseInclination.xib, 3);

  // Total coefficients
  elements.coefNc.textContent = formatNumber(coefficients.Nc, 2);
  elements.coefNd.textContent = formatNumber(coefficients.Nd, 2);
  elements.coefNb.textContent = formatNumber(coefficients.Nb, 2);

  // Components
  elements.compC.textContent = formatNumber(components.c, 2) + ' kN/m²';
  elements.compD.textContent = formatNumber(components.d, 2) + ' kN/m²';
  elements.compB.textContent = formatNumber(components.b, 2) + ' kN/m²';
  elements.sigma0fk.textContent = formatNumber(res.sigma0fk, 2) + ' kN/m²';
}

/**
 * Update visualization
 */
function updateVisualization(state, results, layers) {
  createVisualization(elements.visualization, {
    type: state.foundationType,
    a: state.dimA,
    b: state.dimB,
    d: state.dimD,
    aPrime: results.effectiveDimensions.aPrime,
    bPrime: results.effectiveDimensions.bPrime,
    layers,
    groundwaterDepth: state.groundwaterDepth,
    V: state.loadV,
    H: state.loadH,
    beta: state.angleBeta
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
