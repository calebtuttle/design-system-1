import {
  DS_COLORS,
  DS_CHART_ALERT,
  DS_CHART_FONTS,
  escapeHtml,
  formatCompactCurrency,
  formatCurrency,
  smoothPath,
  ensureChartStage,
  positionTooltip
} from './tokens.js';

let uidSeq = 0;

/**
 * Smooth line chart with optional p10-p90 confidence band, dashed threshold target,
 * crossing milestone marker, and floating white card tooltip.
 */
export function mountLineBandChart(container, initialConfig) {
  let config = initialConfig;
  let cleanupFns = [];
  const gradId = `ds-lb-grad-${++uidSeq}`;

  function clearListeners() {
    cleanupFns.forEach((fn) => fn());
    cleanupFns = [];
  }

  function render(cfg) {
    clearListeners();
    config = cfg;

    const {
      data = [],
      width = 960,
      height = 255,
      padding = { top: 20, right: 28, bottom: 30, left: 56 },
      lineColor = DS_COLORS.cobalt,
      bandColor = DS_COLORS.teal,
      target = null,
      milestone = null,
      autoMilestone = true,
      ySteps = 4,
      yMax = null,
      xTickEvery = 1,
      yFormat = formatCompactCurrency,
      valueFormat = (v) => formatCurrency(v, 0),
      labels = { p50: 'Median (p50)', p90: 'Upper (p90)', p10: 'Lower (p10)' },
      tooltipTitle = (d) => `${d.x}`,
      tooltipMeta = null,
      ariaLabel = 'Line and confidence band chart'
    } = cfg;

    const { svg, tooltip } = ensureChartStage(container, { width, height, ariaLabel });
    if (!data.length) {
      svg.innerHTML = '';
      tooltip.style.display = 'none';
      return;
    }

    const cw = width - padding.left - padding.right;
    const ch = height - padding.top - padding.bottom;
    const hasBand = data.some((d) => typeof d.p10 === 'number' && typeof d.p90 === 'number');

    const rawMax = Math.max(
      ...data.map((d) => Math.max(d.p50 ?? 0, d.p90 ?? 0)),
      target ? target.value * 1.2 : 0,
      1
    );
    const niceStep = rawMax >= 1e6 ? 5e5 : rawMax >= 1e5 ? 2.5e4 : rawMax >= 1e4 ? 5e3 : 1e3;
    const maxV = yMax ?? Math.ceil((rawMax * 1.06) / niceStep) * niceStep;

    const x = (i) => padding.left + (data.length > 1 ? (i / (data.length - 1)) * cw : cw / 2);
    const y = (v) => padding.top + ch - Math.max(0, Math.min(1, v / maxV)) * ch;

    let out = `<defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${lineColor}" stop-opacity="0.09"/>
        <stop offset="100%" stop-color="${lineColor}" stop-opacity="0"/>
      </linearGradient>
    </defs>`;

    // Horizontal warm gridlines + mono Y labels
    for (let s = 0; s <= ySteps; s++) {
      const val = (maxV * s) / ySteps;
      const yy = y(val);
      out += `<line x1="${padding.left}" y1="${yy.toFixed(1)}" x2="${width - padding.right}" y2="${yy.toFixed(1)}" stroke="${DS_COLORS.gridline}" stroke-width="1"/>`;
      out += `<text x="${padding.left - 10}" y="${(yy + 4).toFixed(1)}" text-anchor="end" font-family="${DS_CHART_FONTS.mono}" font-size="10.5" fill="${DS_COLORS.fgMuted}">${escapeHtml(yFormat(val))}</text>`;
    }

    const midCoords = data.map((d, i) => [x(i), y(d.p50)]);
    const midPath = smoothPath(midCoords);

    if (hasBand) {
      const topCoords = data.map((d, i) => [x(i), y(d.p90 ?? d.p50)]);
      const botCoords = data.map((d, i) => [x(i), y(d.p10 ?? d.p50)]);
      const topPath = smoothPath(topCoords);
      const botPath = smoothPath(botCoords);
      const botRev = smoothPath([...botCoords].reverse()).replace(/^M /, 'L ');

      out += `<path d="${topPath} ${botRev} Z" fill="${bandColor}" fill-opacity="0.10"/>`;
      out += `<path d="${topPath}" fill="none" stroke="${bandColor}" stroke-width="1.15" stroke-opacity="0.48" stroke-linecap="round"/>`;
      out += `<path d="${botPath}" fill="none" stroke="${bandColor}" stroke-width="1.15" stroke-opacity="0.48" stroke-linecap="round"/>`;
    }

    // Subtle vertical wash under primary line
    out += `<path d="${midPath} L ${x(data.length - 1).toFixed(1)} ${(padding.top + ch).toFixed(1)} L ${x(0).toFixed(1)} ${(padding.top + ch).toFixed(1)} Z" fill="url(#${gradId})"/>`;
    out += `<path d="${midPath}" fill="none" stroke="${lineColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;

    // Dashed alert/threshold line + direct typographic SVG label (no pill)
    if (target && typeof target.value === 'number') {
      const ty = y(target.value);
      const tColor = target.color || DS_CHART_ALERT;
      out += `<line x1="${padding.left}" y1="${ty.toFixed(1)}" x2="${width - padding.right}" y2="${ty.toFixed(1)}" stroke="${tColor}" stroke-width="1.3" stroke-dasharray="4 4" stroke-opacity="0.85"/>`;
      if (target.label) {
        out += `<text x="${padding.left + 8}" y="${(ty - 7).toFixed(1)}" font-family="${DS_CHART_FONTS.mono}" font-size="10.5" font-weight="500" fill="${tColor}">${escapeHtml(target.label)}</text>`;
      }
    }

    // Milestone crossing marker
    let hitIdx = milestone?.index ?? -1;
    if (hitIdx < 0 && milestone?.x !== undefined) {
      hitIdx = data.findIndex((d) => String(d.x) === String(milestone.x));
    }
    if (hitIdx < 0 && autoMilestone && target && typeof target.value === 'number') {
      hitIdx = data.findIndex((d) => d.p50 >= target.value);
    }
    if (hitIdx >= 0 && hitIdx < data.length) {
      const hx = x(hitIdx);
      const hy = y(data[hitIdx].p50);
      const mLabel = milestone?.label ?? `Target Hit · ${data[hitIdx].x}`;
      const alignRight = hx > width * 0.78;
      out += `<line x1="${hx.toFixed(1)}" y1="${padding.top}" x2="${hx.toFixed(1)}" y2="${(padding.top + ch).toFixed(1)}" stroke="${DS_COLORS.primary}" stroke-opacity="0.22" stroke-width="1" stroke-dasharray="2 3"/>`;
      out += `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="5" fill="${DS_COLORS.primary}" stroke="${DS_COLORS.surface}" stroke-width="2.5"/>`;
      out += `<text x="${(alignRight ? hx - 9 : hx + 9).toFixed(1)}" y="${(padding.top + 13).toFixed(1)}" text-anchor="${alignRight ? 'end' : 'start'}" font-family="${DS_CHART_FONTS.mono}" font-size="10.5" font-weight="600" fill="${DS_COLORS.primary}">${escapeHtml(mLabel)}</text>`;
    }

    // X-axis mono labels
    data.forEach((d, i) => {
      if (i % xTickEvery === 0 || i === data.length - 1) {
        out += `<text x="${x(i).toFixed(1)}" y="${height - 8}" text-anchor="middle" font-family="${DS_CHART_FONTS.mono}" font-size="10.5" fill="${DS_COLORS.fgMuted}">${escapeHtml(d.x)}</text>`;
      }
    });

    // Interactive crosshair + focus dots
    out += `<line data-role="cross" x1="0" y1="${padding.top}" x2="0" y2="${(padding.top + ch).toFixed(1)}" stroke="${DS_COLORS.slate}" stroke-width="1" stroke-dasharray="2 2" style="display:none"/>`;
    out += `<circle data-role="dot-mid" r="4.5" fill="${lineColor}" stroke="${DS_COLORS.surface}" stroke-width="2" style="display:none"/>`;
    if (hasBand) {
      out += `<circle data-role="dot-hi" r="3.2" fill="${bandColor}" stroke="${DS_COLORS.surface}" stroke-width="1.5" style="display:none"/>`;
      out += `<circle data-role="dot-lo" r="3.2" fill="${bandColor}" stroke="${DS_COLORS.surface}" stroke-width="1.5" style="display:none"/>`;
    }

    const segW = data.length > 1 ? cw / (data.length - 1) : cw;
    data.forEach((_, i) => {
      out += `<rect data-idx="${i}" x="${(x(i) - segW / 2).toFixed(1)}" y="${padding.top}" width="${segW.toFixed(1)}" height="${ch}" fill="transparent" style="cursor:crosshair"/>`;
    });

    svg.innerHTML = out;

    const cross = svg.querySelector('[data-role="cross"]');
    const dotMid = svg.querySelector('[data-role="dot-mid"]');
    const dotHi = svg.querySelector('[data-role="dot-hi"]');
    const dotLo = svg.querySelector('[data-role="dot-lo"]');

    const hide = () => {
      cross.style.display = 'none';
      dotMid.style.display = 'none';
      if (dotHi) dotHi.style.display = 'none';
      if (dotLo) dotLo.style.display = 'none';
      tooltip.style.display = 'none';
    };

    svg.querySelectorAll('rect[data-idx]').forEach((zone) => {
      const onEnter = () => {
        const i = Number(zone.dataset.idx);
        const d = data[i];
        const cx = x(i);

        cross.setAttribute('x1', cx);
        cross.setAttribute('x2', cx);
        cross.style.display = 'block';
        dotMid.setAttribute('cx', cx);
        dotMid.setAttribute('cy', y(d.p50));
        dotMid.style.display = 'block';

        if (hasBand && dotHi && dotLo) {
          dotHi.setAttribute('cx', cx);
          dotHi.setAttribute('cy', y(d.p90 ?? d.p50));
          dotHi.style.display = 'block';
          dotLo.setAttribute('cx', cx);
          dotLo.setAttribute('cy', y(d.p10 ?? d.p50));
          dotLo.style.display = 'block';
        }

        let metaHtml = '';
        if (typeof tooltipMeta === 'function') {
          metaHtml = tooltipMeta(d, i) || '';
        } else if (target && typeof target.value === 'number') {
          const diff = d.p50 - target.value;
          const color = diff >= 0 ? DS_COLORS.teal : DS_COLORS.plumSoft;
          const sign = diff >= 0 ? '+' : '-';
          metaHtml = `<span style="font-family:${DS_CHART_FONTS.mono};font-size:11px;color:${color}">${sign}${escapeHtml(formatCompactCurrency(Math.abs(diff)))} vs goal</span>`;
        }

        let rows = `<div class="ds-tooltip-row"><span class="ds-tooltip-key"><span class="ds-tooltip-dot" style="background:${lineColor}"></span>${escapeHtml(labels.p50 || 'Value')}</span><strong>${escapeHtml(valueFormat(d.p50))}</strong></div>`;
        if (hasBand) {
          rows += `<div class="ds-tooltip-row"><span class="ds-tooltip-key"><span class="ds-tooltip-dot" style="background:${bandColor}"></span>${escapeHtml(labels.p90 || 'Upper (p90)')}</span><strong>${escapeHtml(valueFormat(d.p90))}</strong></div>`;
          rows += `<div class="ds-tooltip-row"><span class="ds-tooltip-key"><span class="ds-tooltip-dot" style="background:${DS_COLORS.plumSoft}"></span>${escapeHtml(labels.p10 || 'Lower (p10)')}</span><strong>${escapeHtml(valueFormat(d.p10))}</strong></div>`;
        }

        tooltip.innerHTML = `<div class="ds-tooltip-head"><span>${escapeHtml(tooltipTitle(d, i))}</span>${metaHtml}</div>${rows}`;
        tooltip.style.display = 'block';
        positionTooltip(container, tooltip, cx, width, 14);
      };

      zone.addEventListener('mouseenter', onEnter);
      cleanupFns.push(() => zone.removeEventListener('mouseenter', onEnter));
    });

    svg.addEventListener('mouseleave', hide);
    cleanupFns.push(() => svg.removeEventListener('mouseleave', hide));
  }

  render(initialConfig);

  return {
    update(nextConfig) {
      render({ ...config, ...nextConfig });
    },
    destroy() {
      clearListeners();
    }
  };
}
