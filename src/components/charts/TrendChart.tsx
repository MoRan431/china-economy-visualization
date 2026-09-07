import ReactECharts from 'echarts-for-react';
import { chartStyle, optionBase, palette } from '../../config/chart';
import { metricSeries, nationalYears } from './nationalMetrics';

export function TrendChart() {
  const eventMarks = [
    { name: '改革开放', xAxis: 1978 },
    { name: '加入 WTO', xAxis: 2001 },
    { name: '全球金融危机', xAxis: 2008 },
    { name: '疫情冲击', xAxis: 2020 },
  ];
  const option = {
    ...optionBase,
    tooltip: { trigger: 'axis' },
    legend: { top: 0, data: ['GDP 总量', '人均 GDP', '实际增速'] },
    xAxis: { type: 'category', data: nationalYears },
    yAxis: [
      { type: 'value', name: '十亿元 / 元', splitLine: { lineStyle: { color: palette.line } } },
      { type: 'value', name: '%', splitLine: { show: false } },
    ],
    series: [
      {
        name: 'GDP 总量',
        type: 'line',
        smooth: true,
        symbolSize: 7,
        data: metricSeries('gdp_current_cny_billion'),
        color: palette.red,
        markLine: {
          symbol: 'none',
          label: { formatter: '{b}', color: palette.muted, fontSize: 11 },
          lineStyle: { color: palette.line, type: 'dashed' },
          data: eventMarks,
        },
      },
      {
        name: '人均 GDP',
        type: 'line',
        smooth: true,
        symbolSize: 7,
        data: metricSeries('gdp_per_capita_cny'),
        color: palette.teal,
      },
      {
        name: '实际增速',
        type: 'bar',
        yAxisIndex: 1,
        data: metricSeries('gdp_growth_real'),
        color: palette.gold,
        barMaxWidth: 22,
      },
    ],
  };

  return <ReactECharts option={option} className="chart" style={chartStyle} />;
}
