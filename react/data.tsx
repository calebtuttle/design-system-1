import type React from 'react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { cx } from './utils.js';

export interface TabItem {
  value: string;
  label: React.ReactNode;
  panel?: React.ReactNode;
}

export interface TabsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  items: TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  ariaLabel?: string;
}

export function Tabs({
  items,
  value,
  defaultValue,
  onValueChange,
  ariaLabel,
  className,
  ...props
}: TabsProps) {
  const baseId = useId();
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.value ?? '');
  const active = value ?? internal;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const select = (next: string, focusIdx?: number) => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
    if (focusIdx !== undefined) tabRefs.current[focusIdx]?.focus();
  };

  const hasPanels = items.some((it) => it.panel !== undefined);

  return (
    <div className={className} {...props}>
      <div className="ds-tabs" role="tablist" aria-label={ariaLabel}>
        {items.map((item, idx) => {
          const isSelected = item.value === active;
          return (
            <button
              key={item.value}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.value}`}
              aria-selected={isSelected}
              aria-controls={hasPanels ? `${baseId}-panel-${item.value}` : undefined}
              tabIndex={isSelected ? 0 : -1}
              className={cx('ds-tab', isSelected && 'is-active')}
              onClick={() => select(item.value)}
              onKeyDown={(e) => {
                let nextIdx = -1;
                if (e.key === 'ArrowRight') nextIdx = (idx + 1) % items.length;
                else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + items.length) % items.length;
                else if (e.key === 'Home') nextIdx = 0;
                else if (e.key === 'End') nextIdx = items.length - 1;
                if (nextIdx !== -1) {
                  e.preventDefault();
                  select(items[nextIdx].value, nextIdx);
                }
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {hasPanels &&
        items.map((item) => (
          <div
            key={item.value}
            role="tabpanel"
            id={`${baseId}-panel-${item.value}`}
            aria-labelledby={`${baseId}-tab-${item.value}`}
            className="ds-tabpanel"
            hidden={item.value !== active}
          >
            {item.panel}
          </div>
        ))}
    </div>
  );
}

export interface TableColumn<T> {
  key: string;
  header: React.ReactNode;
  numeric?: boolean;
  sortable?: boolean;
  sortBy?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

export interface TableProps<T> extends React.TableHTMLAttributes<HTMLTableElement> {
  columns?: TableColumn<T>[];
  rows?: T[];
  rowKey?: (row: T, index: number) => string | number;
  footer?: React.ReactNode;
}

export function Table<T>({
  columns,
  rows,
  rowKey,
  footer,
  className,
  children,
  ...props
}: TableProps<T>) {
  const [sort, setSort] = useState<{ key: string; dir: 'ascending' | 'descending' } | null>(null);

  const sortedRows = useMemo(() => {
    if (!rows || !columns || !sort) return rows ?? [];
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return rows;
    return [...rows].sort((a, b) => {
      const av = col.sortBy ? col.sortBy(a) : (a as Record<string, unknown>)[col.key];
      const bv = col.sortBy ? col.sortBy(b) : (b as Record<string, unknown>)[col.key];
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av ?? '').localeCompare(String(bv ?? ''));
      return sort.dir === 'ascending' ? cmp : -cmp;
    });
  }, [rows, columns, sort]);

  const toggleSort = (key: string) => {
    setSort((prev) =>
      prev && prev.key === key
        ? { key, dir: prev.dir === 'ascending' ? 'descending' : 'ascending' }
        : { key, dir: 'ascending' }
    );
  };

  return (
    <div className="ds-table-wrap">
      <table className={cx('ds-table', className)} {...props}>
        {columns && rows ? (
          <>
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={col.numeric ? 'is-num' : undefined}
                    aria-sort={sort?.key === col.key ? sort.dir : undefined}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        className="ds-sort-btn"
                        onClick={() => toggleSort(col.key)}
                      >
                        {col.header}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row, idx) => (
                <tr key={rowKey ? rowKey(row, idx) : idx}>
                  {columns.map((col) => (
                    <td key={col.key} className={col.numeric ? 'is-num' : undefined}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {footer && <tfoot>{footer}</tfoot>}
          </>
        ) : (
          children
        )}
      </table>
    </div>
  );
}

export interface DetailsProps extends React.DetailsHTMLAttributes<HTMLDetailsElement> {
  summary: React.ReactNode;
  closedLabel?: string;
  openLabel?: string;
}

export function Details({
  summary,
  closedLabel = 'Show',
  openLabel = 'Hide',
  className,
  children,
  ...props
}: DetailsProps) {
  return (
    <details className={cx('ds-details', className)} {...props}>
      <summary>
        <span className="ds-details-label">{summary}</span>
        <span className="ds-details-toggle" aria-hidden="true">
          <span className="ds-state-closed">{closedLabel}</span>
          <span className="ds-state-open">{openLabel}</span>
        </span>
      </summary>
      <div className="ds-details-body">{children}</div>
    </details>
  );
}

export interface DialogProps extends Omit<React.DialogHTMLAttributes<HTMLDialogElement>, 'open' | 'title'> {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  footer,
  className,
  children,
  ...props
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={cx('ds-dialog', className)}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      {...props}
    >
      {(title || description) && (
        <div className="ds-dialog-head">
          <div>
            {title && <h2 className="ds-card-title">{title}</h2>}
            {description && <p className="ds-card-desc">{description}</p>}
          </div>
          <button
            type="button"
            className="ds-btn ds-btn-ghost ds-btn-sm"
            aria-label="Close dialog"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      )}
      <div className="ds-dialog-body">{children}</div>
      {footer && <div className="ds-dialog-foot">{footer}</div>}
    </dialog>
  );
}

export interface TooltipProps extends React.HTMLAttributes<HTMLDivElement> {
  heading?: React.ReactNode;
  meta?: React.ReactNode;
}

export function Tooltip({ heading, meta, className, children, ...props }: TooltipProps) {
  return (
    <div className={cx('ds-tooltip', className)} {...props}>
      {(heading || meta) && (
        <div className="ds-tooltip-head">
          <span>{heading}</span>
          {meta}
        </div>
      )}
      {children}
    </div>
  );
}
