import { useEffect, useRef } from 'react';
import {
  DS_COLORS,
  smoothPath,
  mountLineBandChart,
  mountStackedBarChart,
  mountWaterfallChart,
  type LineBandConfig,
  type StackedBarConfig,
  type WaterfallConfig,
  type SparklineOptions,
  type ChartHandle
} from '../charts/index.js';
import { cx } from './utils.js';

export interface LineBandChartProps extends LineBandConfig {
  className?: string;
}

export function LineBandChart({ className, ...config }: LineBandChartProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<ChartHandle<LineBandConfig> | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (!handleRef.current) {
      handleRef.current = mountLineBandChart(el, config);
    } else {
      handleRef.current.update(config);
    }
  });

  useEffect(() => {
    return () => {
      handleRef.current?.destroy();
      handleRef.current = null;
    };
  }, []);

  return <div ref={hostRef} className={cx('ds-chart-stage', className)} />;
}

export interface StackedBarChartProps<T extends Record<string, unknown> = Record<string, unknown>>
  extends StackedBarConfig<T> {
  className?: string;
}

export function StackedBarChart<T extends Record<string, unknown> = Record<string, unknown>>({
  className,
  ...config
}: StackedBarChartProps<T>) {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<ChartHandle<StackedBarConfig<T>> | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (!handleRef.current) {
      handleRef.current = mountStackedBarChart(el, config);
    } else {
      handleRef.current.update(config);
    }
  });

  useEffect(() => {
    return () => {
      handleRef.current?.destroy();
      handleRef.current = null;
    };
  }, []);

  return <div ref={hostRef} className={cx('ds-chart-stage', className)} />;
}

export interface WaterfallChartProps extends WaterfallConfig {
  className?: string;
}

export function WaterfallChart({ className, ...config }: WaterfallChartProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<ChartHandle<WaterfallConfig> | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (!handleRef.current) {
      handleRef.current = mountWaterfallChart(el, config);
    } else {
      handleRef.current.update(config);
    }
  });

  useEffect(() => {
    return () => {
      handleRef.current?.destroy();
      handleRef.current = null;
    };
  }, []);

  return <div ref={hostRef} className={cx('ds-chart-stage', className)} />;
}

export interface SparklineProps extends SparklineOptions {
  values: number[];
  className?: string;
}

export function Sparkline({
  values,
  width = 96,
  height = 26,
  color = DS_COLORS.cobalt,
  fillOpacity = 0.1,
  strokeWidth = 1.75,
  smooth = true,
  showEndDot = true,
  ariaLabel = 'Sparkline trend',
  className
}: SparklineProps) {
  if (!values.length) {
    return <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true" className={className} />;
  }

  const padX = showEndDot ? 4 : 2;
  const padY = 4;
  const cw = width - padX * 2;
  const ch = height - padY * 2;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const pts: Array<[number, number]> = values.map((v, i) => [
    padX + (values.length > 1 ? (i / (values.length - 1)) * cw : cw / 2),
    padY + ch - ((v - min) / span) * ch
  ]);

  const line = smooth
    ? smoothPath(pts)
    : pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const last = pts[pts.length - 1];
  const first = pts[0];
  const area = `${line} L ${last[0].toFixed(1)} ${(height - padY).toFixed(1)} L ${first[0].toFixed(1)} ${(height - padY).toFixed(1)} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={ariaLabel}
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', overflow: 'visible' }}
    >
      {fillOpacity > 0 && <path d={area} fill={color} fillOpacity={fillOpacity} />}
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {showEndDot && (
        <circle
          cx={last[0]}
          cy={last[1]}
          r={2.5}
          fill={color}
          stroke={DS_COLORS.surface}
          strokeWidth={1.2}
        />
      )}
    </svg>
  );
}
