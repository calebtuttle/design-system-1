import { DS_COLORS, escapeHtml, smoothPath } from './tokens.js';

/**
 * Renders a lightweight inline SVG sparkline string (0 runtime overhead).
 */
export function renderSparkline(values = [], options = {}) {
  const {
    width = 96,
    height = 26,
    color = DS_COLORS.cobalt,
    fillOpacity = 0.1,
    strokeWidth = 1.75,
    smooth = true,
    showEndDot = true,
    ariaLabel = 'Sparkline trend'
  } = options;

  if (!values.length) {
    return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"></svg>`;
  }

  const padX = showEndDot ? 4 : 2;
  const padY = 4;
  const cw = width - padX * 2;
  const ch = height - padY * 2;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const pts = values.map((v, i) => [
    padX + (values.length > 1 ? (i / (values.length - 1)) * cw : cw / 2),
    padY + ch - ((v - min) / span) * ch
  ]);

  const line = smooth
    ? smoothPath(pts)
    : pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

  const last = pts[pts.length - 1];
  const first = pts[0];
  const area = fillOpacity > 0
    ? `<path d="${line} L ${last[0].toFixed(1)} ${(height - padY).toFixed(1)} L ${first[0].toFixed(1)} ${(height - padY).toFixed(1)} Z" fill="${color}" fill-opacity="${fillOpacity}"/>`
    : '';
  const dot = showEndDot
    ? `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2.5" fill="${color}" stroke="${DS_COLORS.surface}" stroke-width="1.2"/>`
    : '';

  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeHtml(ariaLabel)}" style="display:inline-block;vertical-align:middle;overflow:visible">${area}<path d="${line}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>${dot}</svg>`;
}

export function mountSparkline(container, values, options = {}) {
  if (!container) return;
  container.innerHTML = renderSparkline(values, options);
}
