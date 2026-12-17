import {
  DS_COLORS,
  DS_CHART_FONTS,
  escapeHtml,
  formatCompactCurrency,
  formatCurrency,
  ensureChartStage,
  positionTooltip
} from './tokens.js';

/**
 * Cash-flow waterfall chart with dashed endpoint connectors, direct typographic mono labels,
 * CVD-safe Dayfox palette, and floating card hover tooltip.
 */
export function mountWaterfallChart(container, initialConfig) {
  let config = initialConfig;
  let cleanupFns = [];

  function clearListeners() {
    cleanupFns.forEach((fn) => fn());
    cleanupFns = [];
  }

  function normalizeItems(items) {
    let running = 0;
    return items.map((item, idx) => {
      let start;
      let end;
      let delta;

      if (typeof item.start === 'number' && typeof item.end === 'number') {
        start = item.start;
        end = item.end;
        delta = item.kind === 'total' || item.kind === 'start' ? end - start : end - start;
        running = end;
      } else {
        const val = Number(item.value) || 0;
        if (item.kind === 'total' || (idx === 0 && item.kind !== 'delta')) {
          start = 0;
          end = item.kind === 'total' && item.value === undefined ? running : val;
          delta = end;
          running = end;
        } else {
          start = running;
          end = running + val;
          delta = val;
          running = end;
        }
      }

      const defaultColor = item.kind === 'total'
        ? (end >= 0 ? DS_COLORS.teal : DS_COLORS.crimson)
        : idx === 0 && start === 0
          ? DS_COLORS.primary
          : delta < 0
            ? DS_COLORS.crimson
            : DS_COLORS.cobalt;

      return {
        label: item.label,
        start,
        end,
        delta,
        kind: item.kind || (idx === 0 ? 'start' : 'delta'),
        color: item.color || defaultColor,
        displayValue: item.displayValue || null,
        note: item.note || ''
      };
    });
  }

  function render(cfg) {
    clearListeners();
    config = cfg;

    const {
      items = [],
      width = 520,
      height = 220,
      padding = { top: 24, right: 16, bottom: 30, left: 48 },
      ySteps = 4,
      yMax = null,
      barWidth = null,
      yFormat = formatCompactCurrency,
      valueFormat = (v) => formatCurrency(v, 0),
      labelFormat = (item) => {
        if (item.displayValue) return item.displayValue;
        const sign = item.kind === 'delta' && item.delta > 0 ? '+' : '';
        return `${sign}${formatCompactCurrency(item.delta)}`;
      },
      ariaLabel = 'Cash flow waterfall chart'
    } = cfg;

    const { svg, tooltip } = ensureChartStage(container, { width, height, ariaLabel });
    const rows = normalizeItems(items);
    if (!rows.length) {
      svg.innerHTML = '';
      tooltip.style.display = 'none';
      return;
    }

    const cw = width - padding.left - padding.right;
    const ch = height - padding.top - padding.bottom;
    const peak = Math.max(...rows.map((r) => Math.max(r.start, r.end, 0)), 1);
    const step = peak >= 1e5 ? 5e4 : peak >= 1e4 ? 1e4 : peak >= 1e3 ? 1e3 : 50;
    const maxV = yMax ?? Math.ceil((peak * 1.1) / step) * step;

    const y = (v) => padding.top + ch - (Math.max(0, v) / maxV) * ch;

    let out = '';
    for (let s = 0; s <= ySteps; s++) {
      const val = (maxV * s) / ySteps;
      const yy = y(val);
      out += `<line x1="${padding.left}" y1="${yy.toFixed(1)}" x2="${width - padding.right}" y2="${yy.toFixed(1)}" stroke="${DS_COLORS.gridline}" stroke-width="1"/>`;
      out += `<text x="${padding.left - 8}" y="${(yy + 3.5).toFixed(1)}" text-anchor="end" font-family="${DS_CHART_FONTS.mono}" font-size="10" fill="${DS_COLORS.fgMuted}">${escapeHtml(yFormat(val))}</text>`;
    }

    const slot = cw / rows.length;
    const bw = barWidth ?? Math.max(24, Math.min(54, slot * 0.56));

    out += `<rect data-role="col-hi" x="0" y="${padding.top}" width="${(slot - 2).toFixed(1)}" height="${ch}" rx="3" fill="${DS_COLORS.muted}" fill-opacity="0.5" style="display:none"/>`;

    rows.forEach((it, i) => {
      const bx = padding.left + i * slot + (slot - bw) / 2;
      const yTop = y(Math.max(it.start, it.end));
      const yBot = y(Math.min(it.start, it.end));
      const barH = Math.max(2, yBot - yTop);
      const valText = labelFormat(it);

      out += `<rect x="${bx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${bw.toFixed(1)}" height="${barH.toFixed(1)}" rx="2" fill="${it.color}"><title>${escapeHtml(it.label)}: ${escapeHtml(valText)}</title></rect>`;
      out += `<text x="${(bx + bw / 2).toFixed(1)}" y="${(yTop - 6).toFixed(1)}" text-anchor="middle" font-family="${DS_CHART_FONTS.mono}" font-size="10.5" font-weight="600" fill="${it.color}">${escapeHtml(valText)}</text>`;
      out += `<text x="${(bx + bw / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle" font-family="${DS_CHART_FONTS.sans}" font-size="11" fill="${DS_COLORS.fgMuted}">${escapeHtml(it.label)}</text>`;

      if (i < rows.length - 1) {
        const nextX = padding.left + (i + 1) * slot + (slot - bw) / 2;
        const cy = y(it.end);
        out += `<line x1="${(bx + bw).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${nextX.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${DS_COLORS.borderStrong}" stroke-width="1" stroke-dasharray="2 2"/>`;
      }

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
        const it = rows[i];
        const cx = padding.left + i * slot + slot / 2;

        colHi.setAttribute('x', (padding.left + i * slot + 1).toFixed(1));
        colHi.style.display = 'block';

        const sign = it.kind === 'delta' && it.delta > 0 ? '+' : '';
        const noteRow = it.note ? `<div class="ds-tooltip-row"><span>Note</span><span>${escapeHtml(it.note)}</span></div>` : '';

        tooltip.innerHTML = `
          <div class="ds-tooltip-head">
            <span>${escapeHtml(it.label)}</span>
            <span style="font-family:${DS_CHART_FONTS.mono};font-size:11px;color:${it.color}">${sign}${escapeHtml(valueFormat(it.delta))}</span>
          </div>
          <div class="ds-tooltip-row"><span class="ds-tooltip-key"><span class="ds-tooltip-dot" style="background:${it.color}"></span>Running Balance</span><strong>${escapeHtml(valueFormat(it.end))}</strong></div>
          ${noteRow}
        `;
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
