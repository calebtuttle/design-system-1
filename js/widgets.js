/**
 * dayfox-ds · Tiny progressive enhancers (<2 KB gzipped).
 * Native <details>, <dialog>, Popover API, and form controls work with 0 KB JS.
 * These helpers add WAI-ARIA tab keyboard navigation, declarative dialog triggers,
 * sortable financial tables, and density toggling.
 */

export function initTabs(root = document) {
  const lists = root.querySelectorAll('.ds-tabs, [role="tablist"][data-ds-tabs]');
  lists.forEach((list) => {
    if (list.dataset.dsTabsInit === '1') return;
    list.dataset.dsTabsInit = '1';
    if (!list.hasAttribute('role')) list.setAttribute('role', 'tablist');

    const tabs = () => Array.from(list.querySelectorAll('.ds-tab, [role="tab"]'));

    const activate = (tab, focus = false) => {
      const all = tabs();
      all.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        t.setAttribute('tabindex', active ? '0' : '-1');
        const panelId = t.getAttribute('aria-controls');
        if (panelId) {
          const panel = document.getElementById(panelId);
          if (panel) panel.hidden = !active;
        }
      });
      if (focus) tab.focus();
      const value = tab.dataset.value ?? tab.dataset.tab ?? tab.textContent?.trim() ?? '';
      list.dispatchEvent(new CustomEvent('ds:tab-change', {
        bubbles: true,
        detail: { value, tab }
      }));
    };

    const initial = tabs().find((t) => t.classList.contains('is-active') || t.getAttribute('aria-selected') === 'true') || tabs()[0];
    if (initial) {
      tabs().forEach((t) => {
        const active = t === initial;
        t.setAttribute('role', 'tab');
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
        t.setAttribute('tabindex', active ? '0' : '-1');
        const panelId = t.getAttribute('aria-controls');
        if (panelId) {
          const panel = document.getElementById(panelId);
          if (panel) panel.hidden = !active;
        }
      });
    }

    list.addEventListener('click', (e) => {
      const tab = e.target.closest('.ds-tab, [role="tab"]');
      if (tab && list.contains(tab)) activate(tab, false);
    });

    list.addEventListener('keydown', (e) => {
      const all = tabs();
      const idx = all.indexOf(document.activeElement);
      if (idx === -1) return;
      let next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % all.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + all.length) % all.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = all.length - 1;
      if (next !== -1) {
        e.preventDefault();
        activate(all[next], true);
      }
    });
  });
}

export function openDialog(target) {
  const dlg = typeof target === 'string' ? document.getElementById(target) : target;
  if (dlg && typeof dlg.showModal === 'function' && !dlg.open) dlg.showModal();
  return dlg;
}

export function closeDialog(target, returnValue) {
  const dlg = typeof target === 'string' ? document.getElementById(target) : target;
  if (dlg && typeof dlg.close === 'function' && dlg.open) dlg.close(returnValue);
  return dlg;
}

export function initDialogs(root = document) {
  root.querySelectorAll('[data-ds-dialog-open]').forEach((btn) => {
    if (btn.dataset.dsDlgInit === '1') return;
    btn.dataset.dsDlgInit = '1';
    btn.addEventListener('click', () => openDialog(btn.dataset.dsDialogOpen));
  });

  root.querySelectorAll('dialog.ds-dialog').forEach((dlg) => {
    if (dlg.dataset.dsDlgInit === '1') return;
    dlg.dataset.dsDlgInit = '1';
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close('backdrop');
      if (e.target.closest('[data-ds-dialog-close]')) dlg.close('dismiss');
    });
  });
}

function parseCellValue(cell) {
  const raw = cell.dataset.sortValue ?? cell.textContent?.trim() ?? '';
  const cleaned = raw.replace(/[$,%\s,]/g, '');
  const mult = /k$/i.test(cleaned) ? 1e3 : /m$/i.test(cleaned) ? 1e6 : 1;
  const num = Number(cleaned.replace(/[km]$/i, '')) * mult;
  return Number.isFinite(num) && cleaned !== '' ? num : raw.toLowerCase();
}

export function initSortableTables(root = document) {
  root.querySelectorAll('table.ds-table[data-ds-sortable]').forEach((table) => {
    if (table.dataset.dsSortInit === '1') return;
    table.dataset.dsSortInit = '1';
    const headers = Array.from(table.querySelectorAll('thead th'));

    headers.forEach((th, colIdx) => {
      const btn = th.querySelector('.ds-sort-btn');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const nextDir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
        headers.forEach((h) => h.removeAttribute('aria-sort'));
        th.setAttribute('aria-sort', nextDir);

        const tbody = table.tBodies[0];
        if (!tbody) return;
        const rows = Array.from(tbody.rows);
        rows.sort((a, b) => {
          const av = parseCellValue(a.cells[colIdx]);
          const bv = parseCellValue(b.cells[colIdx]);
          const cmp = typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv));
          return nextDir === 'ascending' ? cmp : -cmp;
        });
        rows.forEach((r) => tbody.appendChild(r));
      });
    });
  });
}

export function setDensity(density, target = document.documentElement) {
  if (density === 'compact') {
    target.setAttribute('data-density', 'compact');
  } else {
    target.removeAttribute('data-density');
  }
  document.querySelectorAll('[data-ds-density]').forEach((btn) => {
    const active = btn.dataset.dsDensity === (density === 'compact' ? 'compact' : 'medium');
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

export function initDensityToggles(root = document, target = document.documentElement) {
  root.querySelectorAll('[data-ds-density]').forEach((btn) => {
    if (btn.dataset.dsDensInit === '1') return;
    btn.dataset.dsDensInit = '1';
    btn.addEventListener('click', () => setDensity(btn.dataset.dsDensity, target));
  });
}

export function initWidgets(root = document) {
  initTabs(root);
  initDialogs(root);
  initSortableTables(root);
  initDensityToggles(root);
}
