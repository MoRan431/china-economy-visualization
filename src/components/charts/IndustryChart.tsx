import ReactECharts from 'echarts-for-react';
import { chartStyle, optionBase, palette } from '../../config/chart';
import { metricSeries, nationalYears } from './nationalMetrics';

export function IndustryChart() {
  const option = {
    ...optionBase,
    tooltip: { trigger: 'axis', valueFormatter: (value: number) => `${value}%` },
    legend: { top: 0, data: ['第一产业', '第二产业', '第三产业'] },
    xAxis: { type: 'category', boundaryGap: false, data: nationalYears },
    yAxis: { type: 'value', max: 100, name: '%', splitLine: { lineStyle: { color: palette.line } } },
    series: [
      {
        name: '第一产业',
        type: 'line',
        stack: 'share',
        areaStyle: {},
        smooth: true,
        data: metricSeries('primary_share'),
        color: '#5c8a3a',
      },
      {
        name: '第二产业',
        type: 'line',
        stack: 'share',
        areaStyle: {},
        smooth: true,
        data: metricSeries('secondary_share'),
        color: '#c5892f',
      },
      {
        name: '第三产业',
        type: 'line',
        stack: 'share',
        areaStyle: {},
        smooth: true,
        data: metricSeries('tertiary_share'),
        color: '#0f766e',
      },
    ],
  };

  return <ReactECharts option={option} className="chart" style={chartStyle} />;
}
