import type React from 'react';
import { DS_CHART_SERIES } from '../charts/index.js';
import { cx } from './utils.js';

export type DeltaTone = 'teal' | 'plum' | 'red' | 'muted';

export interface DeltaProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: DeltaTone;
}

export function Delta({ tone = 'muted', className, ...props }: DeltaProps) {
  return <span className={cx('ds-delta', `ds-delta-${tone}`, className)} {...props} />;
}

export type TagVariant = 'default' | 'teal' | 'plum' | 'red';

export interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: TagVariant;
}

export function Tag({ variant = 'default', className, ...props }: TagProps) {
  return (
    <span
      className={cx('ds-tag', variant !== 'default' && `ds-tag-${variant}`, className)}
      {...props}
    />
  );
}

export type StatusTone = 'teal' | 'cobalt' | 'plum' | 'red' | 'muted';

export interface StatusProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: StatusTone;
}

export function Status({ tone = 'muted', className, children, ...props }: StatusProps) {
  return (
    <span className={cx('ds-status', `ds-status-${tone}`, className)} {...props}>
      <span className="ds-status-sq" aria-hidden="true" />
      {children}
    </span>
  );
}

export interface CategorySegment {
  label: string;
  value: number;
  color?: string;
}

export interface CategoryBarProps extends React.HTMLAttributes<HTMLDivElement> {
  segments: CategorySegment[];
}

export function CategoryBar({ segments, className, title, ...props }: CategoryBarProps) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0) || 1;
  const computedTitle =
    title ??
    segments.map((s) => `${s.label} ${Math.round((s.value / total) * 100)}%`).join(' · ');

  return (
    <div className={cx('ds-cat-bar', className)} title={computedTitle} {...props}>
      {segments.map((seg, idx) => (
        <div
          key={seg.label}
          style={{
            width: `${(Math.max(0, seg.value) / total) * 100}%`,
            background: seg.color || DS_CHART_SERIES[idx % DS_CHART_SERIES.length]
          }}
        />
      ))}
    </div>
  );
}

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  color?: string;
}

export function Progress({ value, max = 100, color, className, ...props }: ProgressProps) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  return (
    <div
      className={cx('ds-progress', className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      {...props}
    >
      <div
        className="ds-progress-fill"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  );
}

export interface KpiCardProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  value: React.ReactNode;
  delta?: React.ReactNode;
  deltaTone?: DeltaTone;
  sub?: React.ReactNode;
  segments?: CategorySegment[];
}

export function KpiCard({
  label,
  value,
  delta,
  deltaTone = 'muted',
  sub,
  segments,
  className,
  children,
  ...props
}: KpiCardProps) {
  return (
    <div className={cx('ds-card', 'ds-kpi', className)} {...props}>
      <div className="ds-kpi-top">
        <span className="ds-kpi-label">{label}</span>
        {delta !== undefined &&
          (typeof delta === 'string' || typeof delta === 'number' ? (
            <Delta tone={deltaTone}>{delta}</Delta>
          ) : (
            delta
          ))}
      </div>
      <div className="ds-kpi-val">{value}</div>
      {segments && segments.length > 0 && <CategoryBar segments={segments} />}
      {children}
      {sub && <div className="ds-kpi-sub">{sub}</div>}
    </div>
  );
}
