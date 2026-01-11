/**
 * Foundation Diagram Visualization
 * SVG-based cross-section rendering
 */

/**
 * Create the main visualization SVG
 */
export function createVisualization(container, data) {
  const {
    // Foundation
    type = 'rectangle',
    a = 3.0,
    b = 2.0,
    d = 1.0,
    aPrime = 3.0,
    bPrime = 2.0,

    // Soil layers
    layers = [],
    groundwaterDepth = 10,

    // Load
    V = 500,
    H = 0,

    // Angles
    beta = 0
  } = data;

  // SVG dimensions - increased height for more room
  const svgWidth = 500;
  const svgHeight = 380;
  const margin = { top: 70, right: 30, bottom: 30, left: 60 };

  // Calculate scale
  const displayWidth = svgWidth - margin.left - margin.right;
  const displayHeight = svgHeight - margin.top - margin.bottom;

  // Determine scene bounds
  const maxSoilDepth = layers.reduce((sum, l) => sum + l.thickness, 0) || 10;
  const sceneWidth = Math.max(b * 3, 8); // Show at least 3x foundation width
  const sceneHeight = Math.min(d + maxSoilDepth * 0.6, d + 8); // Limit depth shown

  const scaleX = displayWidth / sceneWidth;
  const scaleY = displayHeight / sceneHeight;
  const scale = Math.min(scaleX, scaleY);

  // Transform functions
  const toSvgX = (x) => margin.left + displayWidth / 2 + x * scale;
  const toSvgY = (y) => margin.top + y * scale;

  // Create SVG
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);
  svg.setAttribute('class', 'visualization-svg');

  // Calculate foundation dimensions for defs
  const foundationWidth = b * scale;
  const foundationHeight = d * scale;
  const foundationX = toSvgX(-b / 2);
  const groundY = toSvgY(0);
  const foundationY = groundY - foundationHeight * 0.15;
  const totalFoundationHeight = foundationHeight + foundationHeight * 0.15;

  // Add definitions (patterns, markers, clipPath)
  const defs = createDefs(foundationX, foundationY, foundationWidth, totalFoundationHeight);
  svg.appendChild(defs);

  // Draw soil layers
  let currentDepth = 0;
  const soilColors = ['#e6d5a8', '#b89470', '#d4c4a8', '#a9a9a9', '#c9b896'];

  layers.forEach((layer, index) => {
    const layerTop = toSvgY(currentDepth);
    const layerHeight = layer.thickness * scale;

    // Only draw visible portion
    if (currentDepth < sceneHeight) {
      const visibleHeight = Math.min(layerHeight, toSvgY(sceneHeight) - layerTop);

      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', margin.left);
      rect.setAttribute('y', layerTop);
      rect.setAttribute('width', displayWidth);
      rect.setAttribute('height', Math.max(0, visibleHeight));
      rect.setAttribute('fill', soilColors[index % soilColors.length]);
      rect.setAttribute('stroke', '#bdc3c7');
      rect.setAttribute('stroke-width', '1');
      svg.appendChild(rect);

      // Layer label with name
      if (visibleHeight > 25) {
        const labelY = layerTop + Math.min(visibleHeight, layerHeight) / 2;

        // Layer name (bold)
        const nameText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        nameText.setAttribute('x', margin.left + 10);
        nameText.setAttribute('y', labelY - 2);
        nameText.setAttribute('font-size', '11');
        nameText.setAttribute('font-weight', 'bold');
        nameText.setAttribute('fill', '#2c3e50');
        nameText.textContent = layer.name || `Schicht ${index + 1}`;
        svg.appendChild(nameText);

        // Layer parameters (smaller)
        if (visibleHeight > 40) {
          const paramsText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          paramsText.setAttribute('x', margin.left + 10);
          paramsText.setAttribute('y', labelY + 12);
          paramsText.setAttribute('font-size', '10');
          paramsText.setAttribute('fill', '#5d6d7e');
          paramsText.textContent = `φ'=${layer.phi}°, c'=${layer.c} kN/m²`;
          svg.appendChild(paramsText);
        }
      }
    }

    currentDepth += layer.thickness;
  });

  // Draw groundwater line if visible
  if (groundwaterDepth < sceneHeight && groundwaterDepth > 0) {
    const gwY = toSvgY(groundwaterDepth);
    const gwLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    gwLine.setAttribute('x1', margin.left);
    gwLine.setAttribute('y1', gwY);
    gwLine.setAttribute('x2', margin.left + displayWidth);
    gwLine.setAttribute('y2', gwY);
    gwLine.setAttribute('stroke', '#3498db');
    gwLine.setAttribute('stroke-width', '2');
    gwLine.setAttribute('stroke-dasharray', '8,4');
    svg.appendChild(gwLine);

    // GW symbol
    const gwText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    gwText.setAttribute('x', margin.left + displayWidth - 5);
    gwText.setAttribute('y', gwY - 5);
    gwText.setAttribute('text-anchor', 'end');
    gwText.setAttribute('fill', '#3498db');
    gwText.setAttribute('font-size', '11');
    gwText.setAttribute('font-weight', 'bold');
    gwText.textContent = 'GW';
    svg.appendChild(gwText);
  }

  // Draw ground surface
  const groundLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  groundLine.setAttribute('x1', margin.left);
  groundLine.setAttribute('y1', groundY);
  groundLine.setAttribute('x2', margin.left + displayWidth);
  groundLine.setAttribute('y2', groundY);
  groundLine.setAttribute('stroke', '#27ae60');
  groundLine.setAttribute('stroke-width', '3');
  svg.appendChild(groundLine);

  // Ground hatch marks (only outside foundation area)
  for (let i = 0; i < displayWidth; i += 15) {
    const hatchX = margin.left + i;
    // Skip hatches that would overlap with foundation
    if (hatchX < foundationX - 5 || hatchX > foundationX + foundationWidth + 5) {
      const hatch = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      hatch.setAttribute('x1', hatchX);
      hatch.setAttribute('y1', groundY);
      hatch.setAttribute('x2', hatchX + 10);
      hatch.setAttribute('y2', groundY - 8);
      hatch.setAttribute('stroke', '#27ae60');
      hatch.setAttribute('stroke-width', '1');
      svg.appendChild(hatch);
    }
  }

  // Draw foundation rectangle (background)
  const foundation = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  foundation.setAttribute('x', foundationX);
  foundation.setAttribute('y', foundationY);
  foundation.setAttribute('width', foundationWidth);
  foundation.setAttribute('height', totalFoundationHeight);
  foundation.setAttribute('fill', '#7f8c8d');
  foundation.setAttribute('stroke', '#2c3e50');
  foundation.setAttribute('stroke-width', '2');
  svg.appendChild(foundation);

  // Hatch pattern on foundation (clipped)
  const hatchGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  hatchGroup.setAttribute('clip-path', 'url(#foundation-clip)');

  const hatchSpacing = 10;
  const hatchExtent = foundationWidth + totalFoundationHeight + 20;

  for (let i = -hatchExtent; i < hatchExtent; i += hatchSpacing) {
    const hatch = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    hatch.setAttribute('x1', foundationX + i);
    hatch.setAttribute('y1', foundationY);
    hatch.setAttribute('x2', foundationX + i + totalFoundationHeight);
    hatch.setAttribute('y2', foundationY + totalFoundationHeight);
    hatch.setAttribute('stroke', 'rgba(44, 62, 80, 0.3)');
    hatch.setAttribute('stroke-width', '1');
    hatchGroup.appendChild(hatch);
  }
  svg.appendChild(hatchGroup);

  // Foundation border (on top of hatch)
  const foundationBorder = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  foundationBorder.setAttribute('x', foundationX);
  foundationBorder.setAttribute('y', foundationY);
  foundationBorder.setAttribute('width', foundationWidth);
  foundationBorder.setAttribute('height', totalFoundationHeight);
  foundationBorder.setAttribute('fill', 'none');
  foundationBorder.setAttribute('stroke', '#2c3e50');
  foundationBorder.setAttribute('stroke-width', '2');
  svg.appendChild(foundationBorder);

  // Draw effective width indicator (b')
  if (bPrime < b * 0.99) {
    const effX = toSvgX(-bPrime / 2);
    const effWidth = bPrime * scale;
    const effY = groundY + 8;

    const effLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    effLine.setAttribute('x1', effX);
    effLine.setAttribute('y1', effY);
    effLine.setAttribute('x2', effX + effWidth);
    effLine.setAttribute('y2', effY);
    effLine.setAttribute('stroke', '#e74c3c');
    effLine.setAttribute('stroke-width', '2');
    svg.appendChild(effLine);

    // Tick marks
    [effX, effX + effWidth].forEach(x => {
      const tick = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      tick.setAttribute('x1', x);
      tick.setAttribute('y1', effY - 4);
      tick.setAttribute('x2', x);
      tick.setAttribute('y2', effY + 4);
      tick.setAttribute('stroke', '#e74c3c');
      tick.setAttribute('stroke-width', '2');
      svg.appendChild(tick);
    });

    const effLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    effLabel.setAttribute('x', toSvgX(0));
    effLabel.setAttribute('y', effY + 18);
    effLabel.setAttribute('text-anchor', 'middle');
    effLabel.setAttribute('fill', '#e74c3c');
    effLabel.setAttribute('font-size', '11');
    effLabel.setAttribute('font-weight', 'bold');
    effLabel.textContent = `b' = ${bPrime.toFixed(2)} m`;
    svg.appendChild(effLabel);
  }

  // Draw load arrow (V)
  if (V > 0) {
    const arrowX = toSvgX(0);
    const arrowTopY = foundationY - 30;
    const arrowBottomY = foundationY - 3;

    // Arrow line
    const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    arrow.setAttribute('x1', arrowX);
    arrow.setAttribute('y1', arrowTopY);
    arrow.setAttribute('x2', arrowX);
    arrow.setAttribute('y2', arrowBottomY);
    arrow.setAttribute('stroke', '#3498db');
    arrow.setAttribute('stroke-width', '3');
    arrow.setAttribute('marker-end', 'url(#arrowhead)');
    svg.appendChild(arrow);

    // V label (to the right of arrow)
    const vLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    vLabel.setAttribute('x', arrowX + 10);
    vLabel.setAttribute('y', arrowTopY + 5);
    vLabel.setAttribute('fill', '#3498db');
    vLabel.setAttribute('font-size', '12');
    vLabel.setAttribute('font-weight', 'bold');
    vLabel.textContent = `V = ${V} kN`;
    svg.appendChild(vLabel);
  }

  // Draw width dimension (b) - at bottom of foundation
  const dimY = groundY + totalFoundationHeight + 12;
  drawDimension(svg, foundationX, dimY, foundationX + foundationWidth, dimY,
    `b = ${b.toFixed(2)} m`, 'below');

  // Draw depth dimension (d)
  const dimX = foundationX - 12;
  drawDimension(svg, dimX, groundY, dimX, groundY + foundationHeight,
    `d = ${d.toFixed(2)} m`, 'left');

  // Draw horizontal load arrow (H) if present
  if (H > 0) {
    const arrowY = foundationY - 15;
    const arrowStartX = foundationX - 40;
    const arrowEndX = foundationX - 8;

    const hArrow = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    hArrow.setAttribute('x1', arrowStartX);
    hArrow.setAttribute('y1', arrowY);
    hArrow.setAttribute('x2', arrowEndX);
    hArrow.setAttribute('y2', arrowY);
    hArrow.setAttribute('stroke', '#f39c12');
    hArrow.setAttribute('stroke-width', '2');
    hArrow.setAttribute('marker-end', 'url(#arrowhead-h)');
    svg.appendChild(hArrow);

    const hLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    hLabel.setAttribute('x', arrowStartX - 5);
    hLabel.setAttribute('y', arrowY + 4);
    hLabel.setAttribute('text-anchor', 'end');
    hLabel.setAttribute('fill', '#f39c12');
    hLabel.setAttribute('font-size', '11');
    hLabel.setAttribute('font-weight', 'bold');
    hLabel.textContent = `H = ${H} kN`;
    svg.appendChild(hLabel);
  }

  // Clear container and add SVG
  container.innerHTML = '';
  container.appendChild(svg);
}

/**
 * Draw a dimension line with label
 */
function drawDimension(svg, x1, y1, x2, y2, label, position) {
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  group.setAttribute('class', 'dimension');

  // Main line
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', x1);
  line.setAttribute('y1', y1);
  line.setAttribute('x2', x2);
  line.setAttribute('y2', y2);
  line.setAttribute('stroke', '#7f8c8d');
  line.setAttribute('stroke-width', '1');
  group.appendChild(line);

  // Tick marks
  const tickSize = 5;
  const isHorizontal = Math.abs(y2 - y1) < Math.abs(x2 - x1);

  [[x1, y1], [x2, y2]].forEach(([x, y]) => {
    const tick = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    if (isHorizontal) {
      tick.setAttribute('x1', x);
      tick.setAttribute('y1', y - tickSize);
      tick.setAttribute('x2', x);
      tick.setAttribute('y2', y + tickSize);
    } else {
      tick.setAttribute('x1', x - tickSize);
      tick.setAttribute('y1', y);
      tick.setAttribute('x2', x + tickSize);
      tick.setAttribute('y2', y);
    }
    tick.setAttribute('stroke', '#7f8c8d');
    tick.setAttribute('stroke-width', '1');
    group.appendChild(tick);
  });

  // Label
  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  text.setAttribute('font-size', '11');
  text.setAttribute('fill', '#2c3e50');
  text.textContent = label;

  if (isHorizontal) {
    text.setAttribute('x', (x1 + x2) / 2);
    text.setAttribute('y', position === 'above' ? y1 - 5 : y1 + 14);
    text.setAttribute('text-anchor', 'middle');
  } else {
    text.setAttribute('x', position === 'left' ? x1 - 8 : x1 + 8);
    text.setAttribute('y', (y1 + y2) / 2 + 4);
    text.setAttribute('text-anchor', position === 'left' ? 'end' : 'start');
  }

  group.appendChild(text);
  svg.appendChild(group);
}

/**
 * Create SVG definitions (patterns, markers, clipPaths)
 */
function createDefs(foundationX, foundationY, foundationWidth, foundationHeight) {
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

  // ClipPath for foundation hatching
  const clipPath = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
  clipPath.setAttribute('id', 'foundation-clip');

  const clipRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  clipRect.setAttribute('x', foundationX);
  clipRect.setAttribute('y', foundationY);
  clipRect.setAttribute('width', foundationWidth);
  clipRect.setAttribute('height', foundationHeight);
  clipPath.appendChild(clipRect);
  defs.appendChild(clipPath);

  // Arrow marker for vertical load
  const arrowhead = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
  arrowhead.setAttribute('id', 'arrowhead');
  arrowhead.setAttribute('markerWidth', '10');
  arrowhead.setAttribute('markerHeight', '7');
  arrowhead.setAttribute('refX', '9');
  arrowhead.setAttribute('refY', '3.5');
  arrowhead.setAttribute('orient', 'auto');

  const arrowPath = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  arrowPath.setAttribute('points', '0 0, 10 3.5, 0 7');
  arrowPath.setAttribute('fill', '#3498db');
  arrowhead.appendChild(arrowPath);
  defs.appendChild(arrowhead);

  // Arrow marker for horizontal load
  const arrowheadH = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
  arrowheadH.setAttribute('id', 'arrowhead-h');
  arrowheadH.setAttribute('markerWidth', '10');
  arrowheadH.setAttribute('markerHeight', '7');
  arrowheadH.setAttribute('refX', '9');
  arrowheadH.setAttribute('refY', '3.5');
  arrowheadH.setAttribute('orient', 'auto');

  const arrowPathH = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  arrowPathH.setAttribute('points', '0 0, 10 3.5, 0 7');
  arrowPathH.setAttribute('fill', '#f39c12');
  arrowheadH.appendChild(arrowPathH);
  defs.appendChild(arrowheadH);

  return defs;
}
