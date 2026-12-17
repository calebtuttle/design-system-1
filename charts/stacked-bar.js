import {
  DS_COLORS,
  DS_CHART_SERIES,
  DS_CHART_FONTS,
  escapeHtml,
  formatCompactCurrency,
  formatCurrency,
  ensureChartStage,
  positionTooltip
} from './tokens.js';

/**
 * Stacked bar chart using the ordered CVD-safe palette (#162C4E -> #2848A9 -> #287980 -> #BDAE9B),
 * mandatory 1px #FFFFFF segment separator strokes, and floating white card hover tooltip.
 */
export function mountStackedBarChart(container, initialConfig) {
  let config = initialConfig;
  let cleanupFns = [];

  function clearListeners() {
    cleanupFns.forEach((fn) => fn());
    cleanupFns = [];
  }

  function render(cfg) {
    clearListeners();
    config = cfg;

    const {
      data = [],
      series = [], // [{ key, label, color? }]
      labelKey = 'label',
      width = 640,
      height = 245,
      padding = { top: 14, right: 14, bottom: 28, left: 48 },
      ySteps = 4,
      yMax = null,
      barWidth = null,
      yFormat = formatCompactCurrency,
      valueFormat = (v) => formatCurrency(v, 0),
      ariaLabel = 'Stacked bar chart'
    } = cfg;

    const { svg, tooltip } = ensureChartStage(container, { width, height, ariaLabel });
    if (!data.length || !series.length) {
      svg.innerHTML = '';
      tooltip.style.display = 'none';
      return;
    }

    const resolvedSeries = series.map((s, idx) => ({
      ...s,
      color: s.color || DS_CHART_SERIES[idx % DS_CHART_SERIES.length]
    }));

    const cw = width - padding.left - padding.right;
    const ch = height - padding.top - padding.bottom;
    const totals = data.map((d) => resolvedSeries.reduce((acc, s) => acc + (Number(d[s.key]) || 0), 0));
    const maxTotal = Math.max(...totals, 1);
    const step = maxTotal >= 1e5 ? 25e3 : maxTotal >= 1e4 ? 2500 : maxTotal >= 1e3 ? 1000 : 100;
    const maxV = yMax ?? Math.ceil((maxTotal * 1.08) / step) * step;

    const y = (v) => padding.top + ch - (v / maxV) * ch;

    let out = '';
    for (let s = 0; s <= ySteps; s++) {
      const val = (maxV * s) / ySteps;
      const yy = y(val);
      out += `<line x1="${padding.left}" y1="${yy.toFixed(1)}" x2="${width - padding.right}" y2="${yy.toFixed(1)}" stroke="${DS_COLORS.gridline}" stroke-width="1"/>`;
      out += `<text x="${padding.left - 8}" y="${(yy + 4).toFixed(1)}" text-anchor="end" font-family="${DS_CHART_FONTS.mono}" font-size="10" fill="${DS_COLORS.fgMuted}">${escapeHtml(yFormat(val))}</text>`;
    }

    const slot = cw / data.length;
    const bw = barWidth ?? Math.max(12, Math.min(34, slot * 0.6));

    // Subtle column hover band behind bars
    out += `<rect data-role="col-hi" x="0" y="${padding.top}" width="${(slot - 2).toFixed(1)}" height="${ch}" rx="3" fill="${DS_COLORS.muted}" fill-opacity="0.55" style="display:none"/>`;

    data.forEach((d, i) => {
      const bx = padding.left + i * slot + (slot - bw) / 2;
      let cursorY = padding.top + ch;
      const tot = totals[i];

      resolvedSeries.forEach((s, si) => {
        const val = Number(d[s.key]) || 0;
        const h = (val / maxV) * ch;
        cursorY -= h;
        const isTop = si === resolvedSeries.length - 1;
        out += `<rect x="${bx.toFixed(1)}" y="${cursorY.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" fill="${s.color}" stroke="#FFFFFF" stroke-width="1"${isTop ? ' rx="2"' : ''}><title>${escapeHtml(d[labelKey])} ${escapeHtml(s.label)}: ${escapeHtml(valueFormat(val))} (Total ${escapeHtml(valueFormat(tot))})</title></rect>`;
      });

      out += `<text x="${(bx + bw / 2).toFixed(1)}" y="${height - 7}" text-anchor="middle" font-family="${DS_CHART_FONTS.mono}" font-size="10" fill="${DS_COLORS.fgMuted}">${escapeHtml(d[labelKey])}</text>`;
      out += `<rect data-idx="${i}" x="${(padding.left + i * slot).toFixed(1)}" y="${padding.top}" width="${slot.toFixed(1)}" height="${ch}" fill="transparent" style="cursor:pointer"/>`;
    });

    svg.innerHTML = out;

    const colHi = svg.querySelector('[data-role="col-hi"]');
    const hide = () => {
      colHi.style.display = 'none';
      tooltip.style.display = 'none';
    };

    svg.querySelectorAll('rect[data-idx]').forEach((zone) => {
      const onEnter = () => {
        const i = Number(zone.dataset.idx);
        const d = data[i];
        const tot = totals[i];
        const cx = padding.left + i * slot + slot / 2;

        colHi.setAttribute('x', (padding.left + i * slot + 1).toFixed(1));
        colHi.style.display = 'block';

        const rows = [...resolvedSeries].reverse().map((s) => {
          const val = Number(d[s.key]) || 0;
          const border = s.color.toUpperCase() === DS_COLORS.stone ? `border:1px solid ${DS_COLORS.stoneBorder};` : '';
          return `<div class="ds-tooltip-row"><span class="ds-tooltip-key"><span class="ds-tooltip-dot" style="background:${s.color};${border}"></span>${escapeHtml(s.label)}</span><strong>${escapeHtml(valueFormat(val))}</strong></div>`;
        }).join('');

        tooltip.innerHTML = `<div class="ds-tooltip-head"><span>${escapeHtml(d[labelKey])}</span><span style="font-family:${DS_CHART_FONTS.mono};font-size:11px;color:${DS_COLORS.primary}">${escapeHtml(valueFormat(tot))}</span></div>${rows}`;
        tooltip.style.display = 'block';
        positionTooltip(container, tooltip, cx, width, 12);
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
