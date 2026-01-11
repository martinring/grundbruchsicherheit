/**
 * Help Tooltip Component
 * Kontexthilfe für Eingabefelder
 */

const tooltipTexts = {
  'alpha': `<strong>Sohlneigung α</strong><br>
Neigung der Fundamentsohle gegen die Horizontale in Grad.<br>
Positiv = Sohle fällt in Lastrichtung ab.<br>
<em>Typisch: 0° für horizontale Sohlen</em>`,

  'beta': `<strong>Geländeneigung β</strong><br>
Neigung des Geländes vor dem Fundament in Grad.<br>
Positiv = Gelände fällt vom Fundament weg ab.<br>
<em>Einschränkung: β ≤ φ' erforderlich</em>`,

  'phi': `<strong>Reibungswinkel φ'</strong><br>
Effektiver Reibungswinkel des Bodens in Grad.<br>
<em>Typische Werte:</em><br>
• Sand locker: 30°<br>
• Sand dicht: 35°<br>
• Ton steif: 20-25°`,

  'c': `<strong>Kohäsion c'</strong><br>
Effektive Kohäsion des Bodens in kN/m².<br>
<em>Typische Werte:</em><br>
• Sand: 0 kN/m²<br>
• Schluff: 5 kN/m²<br>
• Ton steif: 25 kN/m²`,

  'gamma': `<strong>Wichte γ</strong><br>
Bodenwichte oberhalb des Grundwassers in kN/m³.<br>
<em>Typische Werte: 17-21 kN/m³</em>`,

  'gammaPrime': `<strong>Wichte unter Auftrieb γ'</strong><br>
Bodenwichte unter Grundwasser in kN/m³.<br>
<em>Typisch: γ' = γ - 10 kN/m³</em>`,

  'ecc': `<strong>Lastexzentrizität</strong><br>
Abstand der Lastresultierenden von der Fundamentmitte.<br>
Reduziert die effektive Fundamentfläche A'.`,

  'designSituation': `<strong>Bemessungssituation</strong><br>
• <strong>BS-P</strong>: Ständig (γ<sub>R,v</sub> = 1,4)<br>
• <strong>BS-T</strong>: Vorübergehend (γ<sub>R,v</sub> = 1,3)<br>
• <strong>BS-A</strong>: Außergewöhnlich (γ<sub>R,v</sub> = 1,2)`
};

let activeTooltip = null;

/**
 * Initialize help tooltips
 */
export function initHelpTooltips() {
  document.querySelectorAll('.help-icon').forEach(icon => {
    icon.addEventListener('mouseenter', showTooltip);
    icon.addEventListener('mouseleave', hideTooltip);
    icon.addEventListener('click', toggleTooltip);
  });

  // Close tooltip on outside click
  document.addEventListener('click', (e) => {
    if (activeTooltip && !e.target.closest('.help-icon') && !e.target.closest('.tooltip')) {
      hideTooltip();
    }
  });
}

/**
 * Show tooltip
 */
function showTooltip(e) {
  const icon = e.target;
  const key = icon.dataset.help || getHelpKeyFromContext(icon);
  const text = tooltipTexts[key] || icon.getAttribute('title');

  if (!text) return;

  // Remove title to prevent browser tooltip
  if (icon.hasAttribute('title')) {
    icon.dataset.originalTitle = icon.getAttribute('title');
    icon.removeAttribute('title');
  }

  // Create tooltip
  const tooltip = document.createElement('div');
  tooltip.className = 'tooltip';
  tooltip.innerHTML = text;

  // Position tooltip
  const rect = icon.getBoundingClientRect();
  tooltip.style.position = 'fixed';
  tooltip.style.left = `${rect.left - 10}px`;
  tooltip.style.top = `${rect.bottom + 8}px`;
  tooltip.style.zIndex = '1000';

  document.body.appendChild(tooltip);
  activeTooltip = tooltip;

  // Adjust if off-screen
  const tooltipRect = tooltip.getBoundingClientRect();
  if (tooltipRect.right > window.innerWidth - 10) {
    tooltip.style.left = `${window.innerWidth - tooltipRect.width - 10}px`;
  }
  if (tooltipRect.bottom > window.innerHeight - 10) {
    tooltip.style.top = `${rect.top - tooltipRect.height - 8}px`;
  }
}

/**
 * Hide tooltip
 */
function hideTooltip() {
  if (activeTooltip) {
    activeTooltip.remove();
    activeTooltip = null;
  }
}

/**
 * Toggle tooltip (for mobile)
 */
function toggleTooltip(e) {
  e.stopPropagation();
  if (activeTooltip) {
    hideTooltip();
  } else {
    showTooltip(e);
  }
}

/**
 * Get help key from element context
 */
function getHelpKeyFromContext(icon) {
  const label = icon.closest('label');
  if (!label) return null;

  const text = label.textContent.toLowerCase();
  if (text.includes('sohlneigung') || text.includes('α')) return 'alpha';
  if (text.includes('geländeneigung') || text.includes('β')) return 'beta';
  if (text.includes('reibungswinkel') || text.includes('φ')) return 'phi';
  if (text.includes('kohäsion') || text.includes('c\'')) return 'c';
  if (text.includes('γ\'') || text.includes('auftrieb')) return 'gammaPrime';
  if (text.includes('wichte') || text.includes('γ')) return 'gamma';
  if (text.includes('exzentrizität')) return 'ecc';

  return null;
}
