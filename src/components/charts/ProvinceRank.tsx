import ReactECharts from 'echarts-for-react';
import { chartStyle, optionBase, palette } from '../../config/chart';
import { formatMetricValue, metricLabel, provinceMetrics, rankByValue } from '../../lib/data';

export function ProvinceRank({ year }: { year: number }) {
  const rows = rankByValue(provinceMetrics, year, 'gdp_current_cny_billion', 12);
  const option = {
    ...optionBase,
    animationDurationUpdate: 650,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      valueFormatter: (value: number) => formatMetricValue(value, '十亿元人民币'),
    },
    xAxis: { type: 'value', splitLine: { lineStyle: { color: palette.line } } },
    yAxis: { type: 'category', inverse: true, data: rows.map((row) => row.regionName) },
    series: [
      {
        name: metricLabel.gdp_current_cny_billion,
        type: 'bar',
        realtimeSort: true,
        data: rows.map((row) => row.value),
        color: palette.red,
        barMaxWidth: 18,
        label: { show: true, position: 'right', formatter: ({ value }: any) => Number(value).toFixed(0) },
      },
    ],
  };

  return <ReactECharts key={`rank-${year}`} option={option} className="chart compactChart" style={chartStyle} notMerge />;
}
