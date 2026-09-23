import { prefersReducedMotion } from '../../core/ui/motion';
import { CHART, GRADE_BAND_AXIS, GRADE_BAND_LABELS, escapeHtml, formatNumber, shortDate, withAlpha } from './chart-theme';

export interface ChartDatum {
  label: string;
  value: number;
}

export interface DonutSlice {
  name: string;
  value: number;
  color: string;
}

export interface StackSeries {
  name: string;
  values: number[];
  color: string;
}

export interface ReferenceLine {
  value: number;
  label: string;
}

type Option = Record<string, unknown>;

const tooltipBase = {
  backgroundColor: CHART.surface,
  borderColor: CHART.grid,
  borderWidth: 1,
  padding: [8, 12],
  extraCssText: 'border-radius:12px;box-shadow:0 14px 30px -16px rgba(20,63,45,0.35);',
  textStyle: { color: CHART.ink, fontFamily: CHART.font, fontSize: 12 },
};

const axisLabel = { color: CHART.muted, fontFamily: CHART.font, fontSize: 11 };

const cleanInterval = (max?: number): number | undefined => {
  if (max === 100) {
    return 25;
  }
  if (max === 20) {
    return 5;
  }
  return undefined;
};

const valueAxis = (unit: string, min?: number, max?: number) => ({
  type: 'value',
  min,
  max,
  interval: cleanInterval(max),
  splitNumber: 4,
  axisLine: { show: false },
  axisTick: { show: false },
  splitLine: { lineStyle: { color: CHART.grid, width: 1, type: 'solid' } },
  axisLabel: { ...axisLabel, formatter: (value: number) => `${formatNumber(value, 0)}${unit}` },
});

const categoryAxis = (labels: string[]) => ({
  type: 'category',
  data: labels,
  axisLine: { lineStyle: { color: CHART.baseline } },
  axisTick: { show: false },
  axisLabel: { ...axisLabel, interval: 0, hideOverlap: true, lineHeight: 14 },
});

const tooltipRow = (color: string, name: string, value: string): string =>
  `<div style="display:flex;align-items:center;gap:8px;margin-top:2px">` +
  `<span style="display:inline-block;width:12px;height:2px;border-radius:2px;background:${color}"></span>` +
  `<strong style="font-weight:600;color:${CHART.ink}">${escapeHtml(value)}</strong>` +
  `<span style="color:${CHART.secondary}">${escapeHtml(name)}</span></div>`;

const tooltipTitle = (title: string): string =>
  `<div style="color:${CHART.muted};font-size:11px;margin-bottom:2px">${escapeHtml(title)}</div>`;

const referenceMarkLine = (reference?: ReferenceLine, horizontal = false) =>
  reference
    ? {
        silent: true,
        symbol: 'none',
        lineStyle: { color: CHART.secondary, width: 1, type: 'dashed', opacity: 0.6 },
        label: {
          formatter: reference.label,
          color: CHART.secondary,
          fontFamily: CHART.font,
          fontSize: 10,
          position: horizontal ? 'end' : 'insideEndTop',
        },
        data: [horizontal ? { xAxis: reference.value } : { yAxis: reference.value }],
      }
    : undefined;

export const trendLineOption = (config: {
  points: ChartDatum[];
  name: string;
  unit?: string;
  min?: number;
  max?: number;
  color?: string;
  reference?: ReferenceLine;
  dateLabels?: boolean;
}): Option => {
  const unit = config.unit ?? '';
  const color = config.color ?? CHART.series[0];
  const labels = config.points.map((point) =>
    config.dateLabels === false ? point.label : shortDate(point.label),
  );
  const values = config.points.map((point) => point.value);
  const lastIndex = values.length - 1;
  const motion = !prefersReducedMotion();

  const series: Option[] = [
    {
      type: 'line',
      name: config.name,
      data: values,
      smooth: 0.3,
      showSymbol: false,
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: { width: 2, color, cap: 'round', join: 'round' },
      itemStyle: { color, borderColor: CHART.surface, borderWidth: 2 },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: withAlpha(color, 0.16) },
            { offset: 1, color: withAlpha(color, 0.01) },
          ],
        },
      },
      endLabel: {
        show: values.length > 0,
        formatter: ({ value }: { value: number }) => `${formatNumber(value)}${unit}`,
        color: CHART.ink,
        fontFamily: CHART.font,
        fontWeight: 600,
        fontSize: 12,
        distance: 10,
      },
      emphasis: { focus: 'none', scale: 1.4 },
      markLine: referenceMarkLine(config.reference),
      animationDuration: 1400,
      animationEasing: 'cubicOut',
    },
  ];

  if (lastIndex >= 0) {
    series.push({
      type: motion ? 'effectScatter' : 'scatter',
      data: [[lastIndex, values[lastIndex]]],
      symbolSize: 9,
      rippleEffect: { brushType: 'stroke', scale: 3.4, period: 3.2, number: 2 },
      itemStyle: { color, borderColor: CHART.surface, borderWidth: 2 },
      tooltip: { show: false },
      silent: true,
      z: 5,
    });
  }

  return {
    animationDuration: 1200,
    grid: { left: 4, right: 44, top: 18, bottom: 4, containLabel: true },
    tooltip: {
      ...tooltipBase,
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: CHART.baseline, width: 1 } },
      formatter: (params: { dataIndex: number; value: number; seriesType: string }[]) => {
        const point = params.find((item) => item.seriesType === 'line');
        if (!point) {
          return '';
        }
        return (
          tooltipTitle(labels[point.dataIndex]) +
          tooltipRow(color, config.name, `${formatNumber(point.value)}${unit}`)
        );
      },
    },
    xAxis: { ...categoryAxis(labels), boundaryGap: false },
    yAxis: valueAxis(unit, config.min, config.max),
    series,
  };
};

export const barOption = (config: {
  points: ChartDatum[];
  name: string;
  unit?: string;
  horizontal?: boolean;
  max?: number;
  decimals?: number;
  colors?: string[];
  categoryLabels?: string[];
  tooltipLabels?: string[];
  reference?: ReferenceLine;
}): Option => {
  const unit = config.unit ?? '';
  const horizontal = config.horizontal ?? false;
  const labels = config.points.map((point, index) => config.tooltipLabels?.[index] ?? point.label);
  const axisLabels = config.categoryLabels ?? labels;
  const decimals = config.decimals ?? 1;
  const baseColor = CHART.series[0];

  const data = config.points.map((point, index) => ({
    value: point.value,
    itemStyle: {
      color: config.colors?.[index] ?? baseColor,
      borderRadius: horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0],
    },
  }));

  const category = horizontal
    ? { ...categoryAxis(axisLabels), inverse: true, axisLine: { show: false } }
    : categoryAxis(axisLabels);
  const value = valueAxis(unit, 0, config.max);

  return {
    grid: { left: 4, right: horizontal ? 40 : 8, top: horizontal && config.reference ? 26 : 18, bottom: 4, containLabel: true },
    tooltip: {
      ...tooltipBase,
      trigger: 'item',
      formatter: (params: { dataIndex: number; value: number; color: string }) =>
        tooltipTitle(labels[params.dataIndex]) +
        tooltipRow(params.color, config.name, `${formatNumber(params.value, decimals)}${unit}`),
    },
    xAxis: horizontal ? value : category,
    yAxis: horizontal ? category : value,
    series: [
      {
        type: 'bar',
        name: config.name,
        data,
        barMaxWidth: 24,
        barCategoryGap: '38%',
        showBackground: true,
        backgroundStyle: { color: 'rgba(47,133,90,0.04)', borderRadius: 4 },
        label: {
          show: true,
          position: horizontal ? 'right' : 'top',
          color: CHART.ink,
          fontFamily: CHART.font,
          fontSize: 11,
          fontWeight: 600,
          formatter: ({ value }: { value: number }) => `${formatNumber(value, decimals)}${unit}`,
        },
        emphasis: {
          itemStyle: { shadowBlur: 14, shadowColor: 'rgba(20,63,45,0.28)', opacity: 0.92 },
        },
        markLine: referenceMarkLine(config.reference, horizontal),
        animationDuration: 1100,
        animationEasing: 'cubicOut',
        animationDelay: (index: number) => index * 70,
      },
    ],
  };
};

export const gradeBandsOption = (points: ChartDatum[], name = 'Calificaciones'): Option => {
  const order = ['C', 'B', 'A', 'AD'];
  const sorted = order.map((band) => points.find((point) => point.label === band) ?? { label: band, value: 0 });
  return barOption({
    points: sorted,
    name,
    decimals: 0,
    colors: [...CHART.ordinal],
    categoryLabels: sorted.map((point) => GRADE_BAND_AXIS[point.label] ?? point.label),
    tooltipLabels: sorted.map((point) => GRADE_BAND_LABELS[point.label] ?? point.label),
  });
};

export const donutOption = (config: {
  slices: DonutSlice[];
  centerValue: string;
  centerLabel: string;
  unit?: string;
}): Option => {
  const total = config.slices.reduce((sum, slice) => sum + slice.value, 0);
  return {
    tooltip: {
      ...tooltipBase,
      trigger: 'item',
      formatter: (params: { name: string; value: number; color: string; percent: number }) =>
        tooltipRow(
          params.color,
          params.name,
          `${formatNumber(params.value, 0)}${config.unit ?? ''} · ${formatNumber(params.percent)}%`,
        ),
    },
    legend: {
      bottom: 0,
      icon: 'roundRect',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 14,
      textStyle: { color: CHART.secondary, fontFamily: CHART.font, fontSize: 11 },
      formatter: (name: string) => {
        const slice = config.slices.find((item) => item.name === name);
        return `${name}  ${slice ? formatNumber(slice.value, 0) : ''}`;
      },
    },
    graphic: [
      {
        type: 'text',
        left: 'center',
        top: '36%',
        style: {
          text: config.centerValue,
          fill: CHART.ink,
          font: `600 22px ${CHART.font}`,
          textAlign: 'center',
        },
      },
      {
        type: 'text',
        left: 'center',
        top: '50%',
        style: {
          text: config.centerLabel,
          fill: CHART.muted,
          font: `400 11px ${CHART.font}`,
          textAlign: 'center',
        },
      },
    ],
    series: [
      {
        type: 'pie',
        radius: ['58%', '78%'],
        center: ['50%', '44%'],
        padAngle: total > 0 ? 2 : 0,
        itemStyle: { borderRadius: 4 },
        label: { show: false },
        labelLine: { show: false },
        emphasis: { scale: true, scaleSize: 6 },
        animationType: 'expansion',
        animationDuration: 1200,
        animationEasing: 'cubicOut',
        data: config.slices.map((slice) => ({
          name: slice.name,
          value: slice.value,
          itemStyle: { color: slice.color },
        })),
      },
    ],
  };
};

export const stackedBarOption = (config: {
  categories: string[];
  series: StackSeries[];
  horizontal?: boolean;
  unit?: string;
}): Option => {
  const horizontal = config.horizontal ?? true;
  const unit = config.unit ?? '';
  const category = horizontal
    ? { ...categoryAxis(config.categories), inverse: true, axisLine: { show: false } }
    : categoryAxis(config.categories);
  const value = { ...valueAxis(unit, 0), minInterval: 1 };

  return {
    legend: {
      top: 0,
      left: 0,
      icon: 'roundRect',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 14,
      textStyle: { color: CHART.secondary, fontFamily: CHART.font, fontSize: 11 },
    },
    grid: { left: 4, right: 12, top: 34, bottom: 4, containLabel: true },
    tooltip: {
      ...tooltipBase,
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(47,133,90,0.05)' } },
      formatter: (params: { dataIndex: number; seriesName: string; value: number; color: string }[]) =>
        tooltipTitle(config.categories[params[0]?.dataIndex ?? 0] ?? '') +
        params
          .map((item) => tooltipRow(item.color, item.seriesName, `${formatNumber(item.value, 0)}${unit}`))
          .join(''),
    },
    xAxis: horizontal ? value : category,
    yAxis: horizontal ? category : value,
    series: config.series.map((serie, index) => ({
      type: 'bar',
      name: serie.name,
      stack: 'total',
      data: serie.values,
      barMaxWidth: 20,
      itemStyle: {
        color: serie.color,
        borderColor: CHART.surface,
        borderWidth: 2,
        borderRadius: index === config.series.length - 1 ? (horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]) : 0,
      },
      emphasis: { focus: 'series' },
      animationDuration: 1100,
      animationDelay: (dataIndex: number) => dataIndex * 60 + index * 120,
    })),
  };
};

export const shareBarOption = (slices: DonutSlice[], unit = ''): Option => {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  return {
    legend: {
      bottom: 0,
      left: 0,
      icon: 'roundRect',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 14,
      textStyle: { color: CHART.secondary, fontFamily: CHART.font, fontSize: 11 },
      formatter: (name: string) => {
        const slice = slices.find((item) => item.name === name);
        return slice ? `${name}  ${formatNumber((slice.value / total) * 100)}%` : name;
      },
    },
    grid: { left: 0, right: 0, top: 8, bottom: 34 },
    tooltip: {
      ...tooltipBase,
      trigger: 'item',
      formatter: (params: { seriesName: string; value: number; color: string }) =>
        tooltipRow(params.color, params.seriesName, `${formatNumber(params.value, 0)}${unit}`),
    },
    xAxis: { type: 'value', max: total, show: false },
    yAxis: { type: 'category', data: [''], show: false },
    series: slices.map((slice, index) => ({
      type: 'bar',
      name: slice.name,
      stack: 'share',
      data: [slice.value],
      barWidth: 22,
      itemStyle: {
        color: slice.color,
        borderColor: CHART.surface,
        borderWidth: 2,
        borderRadius:
          slices.length === 1 ? 4 : index === 0 ? [4, 0, 0, 4] : index === slices.length - 1 ? [0, 4, 4, 0] : 0,
      },
      animationDuration: 1000,
      animationDelay: index * 160,
    })),
  };
};
