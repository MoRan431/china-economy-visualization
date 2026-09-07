import ReactECharts from 'echarts-for-react';
import { chartStyle, optionBase, palette } from '../../config/chart';
import { developmentIndicators } from '../../lib/data';

export function DevelopmentIndicatorsChart() {
  const metrics = [
    'urbanization_rate',
    'trade_share_gdp',
    'consumption_share_gdp',
    'capital_formation_share_gdp',
    'fdi_share_gdp',
  ];
  const years = [
    ...new Set(
      developmentIndicators
        .filter((row) => metrics.includes(row.metric))
        .map((row) => row.year),
    ),
  ].sort((a, b) => a - b);
  const labelByMetric = new Map(developmentIndicators.map((row) => [row.metric, row.label]));
  const valueByMetricYear = new Map(
    developmentIndicators.map((row) => [`${row.metric}-${row.year}`, row.value]),
  );

  const option = {
    ...optionBase,
    tooltip: {
      trigger: 'axis',
      valueFormatter: (value: number) => `${Number(value).toFixed(1)}%`,
    },
    legend: { top: 0, type: 'scroll' },
    xAxis: { type: 'category', data: years },
    yAxis: {
      type: 'value',
      name: '%',
      splitLine: { lineStyle: { color: palette.line } },
    },
    series: metrics.map((metric) => ({
      name: labelByMetric.get(metric) ?? metric,
      type: 'line',
      smooth: true,
      symbol: 'none',
      data: years.map((year) => valueByMetricYear.get(`${metric}-${year}`)),
      lineStyle: { width: metric === 'urbanization_rate' ? 3 : 2 },
    })),
  };

  return <ReactECharts option={option} className="chart developmentChart" style={chartStyle} />;
}
