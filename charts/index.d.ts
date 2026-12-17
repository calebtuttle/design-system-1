export interface DsColors {
  readonly bg: string;
  readonly surface: string;
  readonly surfaceSubtle: string;
  readonly muted: string;
  readonly border: string;
  readonly borderStrong: string;
  readonly gridline: string;
  readonly fg: string;
  readonly fgMuted: string;
  readonly primary: string;
  readonly primaryHover: string;
  readonly cobalt: string;
  readonly teal: string;
  readonly stone: string;
  readonly stoneBorder: string;
  readonly crimson: string;
  readonly plum: string;
  readonly plumSoft: string;
  readonly slate: string;
}

export const DS_COLORS: DsColors;
export const DS_CHART_SERIES: readonly [string, string, string, string];
export const DS_CHART_ALERT: string;
export const DS_CHART_FONTS: { readonly mono: string; readonly sans: string };

export function formatCompactCurrency(val: number): string;
export function formatCurrency(val: number, digits?: number): string;
export function smoothPath(points: ReadonlyArray<readonly [number, number]>): string;

export interface ChartPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ChartHandle<TConfig> {
  update(nextConfig: Partial<TConfig>): void;
  destroy(): void;
}

export interface LineBandPoint {
  x: string | number;
  p50: number;
  p10?: number;
  p90?: number;
}

export interface LineBandTarget {
  value: number;
  label?: string;
  color?: string;
}

export interface LineBandMilestone {
  index?: number;
  x?: string | number;
  label?: string;
}

export interface LineBandConfig {
  data: LineBandPoint[];
  width?: number;
  height?: number;
  padding?: ChartPadding;
  lineColor?: string;
  bandColor?: string;
  target?: LineBandTarget | null;
  milestone?: LineBandMilestone | null;
  autoMilestone?: boolean;
  ySteps?: number;
  yMax?: number | null;
  xTickEvery?: number;
  yFormat?: (val: number) => string;
  valueFormat?: (val: number) => string;
  labels?: { p50?: string; p90?: string; p10?: string };
  tooltipTitle?: (d: LineBandPoint, index: number) => string;
  tooltipMeta?: ((d: LineBandPoint, index: number) => string) | null;
  ariaLabel?: string;
}

export interface StackedBarSeries {
  key: string;
  label: string;
  color?: string;
}

export interface StackedBarConfig<T extends Record<string, unknown> = Record<string, unknown>> {
  data: T[];
  series: StackedBarSeries[];
  labelKey?: string;
  width?: number;
  height?: number;
  padding?: ChartPadding;
  ySteps?: number;
  yMax?: number | null;
  barWidth?: number | null;
  yFormat?: (val: number) => string;
  valueFormat?: (val: number) => string;
  ariaLabel?: string;
}

export interface WaterfallItem {
  label: string;
  value?: number;
  start?: number;
  end?: number;
  kind?: 'start' | 'delta' | 'total';
  color?: string;
  displayValue?: string;
  note?: string;
}

export interface WaterfallConfig {
  items: WaterfallItem[];
  width?: number;
  height?: number;
  padding?: ChartPadding;
  ySteps?: number;
  yMax?: number | null;
  barWidth?: number | null;
  yFormat?: (val: number) => string;
  valueFormat?: (val: number) => string;
  labelFormat?: (item: WaterfallItem & { start: number; end: number; delta: number }) => string;
  ariaLabel?: string;
}

export interface SparklineOptions {
  width?: number;
  height?: number;
  color?: string;
  fillOpacity?: number;
  strokeWidth?: number;
  smooth?: boolean;
  showEndDot?: boolean;
  ariaLabel?: string;
}

export function mountLineBandChart(container: HTMLElement, config: LineBandConfig): ChartHandle<LineBandConfig>;
export function mountStackedBarChart<T extends Record<string, unknown> = Record<string, unknown>>(
  container: HTMLElement,
  config: StackedBarConfig<T>
): ChartHandle<StackedBarConfig<T>>;
export function mountWaterfallChart(container: HTMLElement, config: WaterfallConfig): ChartHandle<WaterfallConfig>;
export function renderSparkline(values: number[], options?: SparklineOptions): string;
export function mountSparkline(container: HTMLElement, values: number[], options?: SparklineOptions): void;
