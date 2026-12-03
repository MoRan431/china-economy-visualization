import ReactECharts from 'echarts-for-react';
import { chartStyle, optionBase, palette } from '../../config/chart';
import { byYearMetric, formatMetricValue, provinceMetrics } from '../../lib/data';

export function RegionalScatter() {
  const totalRows = byYearMetric(provinceMetrics, 2024, 'gdp_current_cny_billion');
  const perRows = byYearMetric(provinceMetrics, 2024, 'gdp_per_capita_cny');
  const perMap = new Map(perRows.map((row) => [row.regionCode, row]));
  const data = totalRows
    .map((row) => {
      const per = perMap.get(row.regionCode);
      if (!per) return undefined;
      return {
        name: row.regionName,
        value: [per.value, row.value],
        source: row.source,
      };
    })
    .filter(Boolean);

  if (data.length === 0) {
    return <div className="emptyState">暂无可用于展示的人均 GDP 与 GDP 总量配对数据。</div>;
  }

  const option = {
    ...optionBase,
    grid: { left: 48, right: 30, top: 44, bottom: 76, containLabel: true },
    tooltip: {
      formatter: (params: any) =>
        `${params.name}<br />人均：${formatMetricValue(params.value[0], '元人民币')}<br />总量：${formatMetricValue(params.value[1], '十亿元人民币')}`,
    },
    xAxis: {
      type: 'value',
      name: '人均 GDP（万元）',
      nameLocation: 'middle',
      nameGap: 48,
      axisLabel: {
        formatter: (value: number) => `${Math.round(value / 10000)}`,
      },
      splitLine: { lineStyle: { color: palette.line } },
    },
    yAxis: {
      type: 'value',
      name: 'GDP 总量（万亿元）',
      nameLocation: 'middle',
      nameGap: 43,
      axisLabel: {
        formatter: (value: number) => `${Number((value / 1000).toFixed(1))}`,
      },
      splitLine: { lineStyle: { color: palette.line } },
    },
    series: [
      {
        type: 'scatter',
        data,
        symbolSize: 18,
        color: palette.teal,
        label: {
          show: true,
          formatter: '{b}',
          position: 'right',
          color: palette.ink,
          fontSize: 11,
        },
        labelLayout: { hideOverlap: true },
        emphasis: { scale: 1.18 },
      },
    ],
  };

  return <ReactECharts option={option} className="chart" style={chartStyle} />;
}
