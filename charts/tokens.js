/**
 * dayfox-ds · Shared CVD-Safe Chart Palette, Typography & Geometry Helpers
 * Ordered series verified across Deuteranopia, Protanopia, Tritanopia, and grayscale L* ladder.
 */

export const DS_COLORS = Object.freeze({
  bg: '#F8F6F3',
  surface: '#FFFFFF',
  surfaceSubtle: '#FCFBF9',
  muted: '#F1ECE6',
  border: '#E4DDD4',
  borderStrong: '#CFC7BD',
  gridline: '#EFEAE3',
  fg: '#1C1A24',
  fgMuted: '#686272',
  primary: '#162C4E',
  primaryHover: '#1E3B68',
  cobalt: '#2848A9',
  teal: '#287980',
  stone: '#BDAE9B',
  stoneBorder: '#9E8F7C',
  crimson: '#A5222F',
  plum: '#3D2B5A',
  plumSoft: '#643F61',
  slate: '#485E7D'
});

export const DS_CHART_SERIES = Object.freeze([
  DS_COLORS.primary, // 1. Navy (L* 18)
  DS_COLORS.cobalt,  // 2. Cobalt (L* 34)
  DS_COLORS.teal,    // 3. Teal (L* 47)
  DS_COLORS.stone    // 4. Warm Stone (L* 72 — graphical fills ONLY)
]);

export const DS_CHART_ALERT = DS_COLORS.crimson;

export const DS_CHART_FONTS = Object.freeze({
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  sans: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif'
});

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatCompactCurrency(val) {
  const sign = val < 0 ? '-' : '';
  const abs = Math.abs(val);
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(abs >= 1e7 ? 1 : 2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}k`;
  return `${sign}$${Math.round(abs).toLocaleString()}`;
}

export function formatCurrency(val, digits = 0) {
  const sign = val < 0 ? '-' : '';
  return `${sign}$${Math.abs(val).toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })}`;
}

/**
 * Catmull-Rom smooth SVG path through [x, y] points.
 */
export function smoothPath(points) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * Ensures container has an SVG stage + floating .ds-tooltip node.
 */
export function ensureChartStage(container, { width, height, ariaLabel = 'Chart' }) {
  if (!container) throw new Error('dayfox-ds chart: container element is required');
  container.classList.add('ds-chart-stage');

  let svg = container.querySelector(':scope > svg.ds-chart-svg');
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('ds-chart-svg');
    svg.setAttribute('role', 'img');
    container.prepend(svg);
  }
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('aria-label', ariaLabel);

  let tooltip = container.querySelector(':scope > .ds-tooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.className = 'ds-tooltip';
    container.appendChild(tooltip);
  }

  return { svg, tooltip };
}

export function positionTooltip(stage, tooltip, svgX, svgWidth, topPx = 14) {
  const box = stage.getBoundingClientRect();
  const px = (svgX / svgWidth) * box.width;
  const ttW = Math.max(tooltip.offsetWidth || 200, 196);
  const left = px > box.width * 0.68 ? Math.max(8, px - ttW - 14) : Math.min(box.width - ttW - 8, px + 14);
  tooltip.style.left = `${Math.max(8, left)}px`;
  tooltip.style.top = `${topPx}px`;
}
