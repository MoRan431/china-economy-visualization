import ReactECharts from 'echarts-for-react';
import { chartStyle, optionBase, palette } from '../../config/chart';
import { availableYears, formatMetricValue, rankByValue, worldMetrics } from '../../lib/data';

const worldYears = availableYears(worldMetrics, 'gdp_current_usd_billion');

function closestYear(preferredYear: number) {
  return worldYears.reduce((closest, current) =>
    Math.abs(current - preferredYear) < Math.abs(closest - preferredYear) ? current : closest,
  );
}

export function WorldComparison({ year }: { year: number }) {
  const displayYear = worldYears.includes(year) ? year : closestYear(year);
  const rows = rankByValue(worldMetrics, displayYear, 'gdp_current_usd_billion', 8);
  const option = {
    ...optionBase,
    tooltip: {
      trigger: 'axis',
      valueFormatter: (value: number) => formatMetricValue(value, '十亿美元'),
    },
    legend: { top: 0 },
    xAxis: { type: 'category', data: worldYears },
    yAxis: { type: 'value', name: '十亿美元', splitLine: { lineStyle: { color: palette.line } } },
    series: ['美国', '中国', '日本', '德国', '印度'].map((name) => ({
      name,
      type: 'line',
      smooth: true,
      symbolSize: 7,
      data: worldYears.map(
        (itemYear) =>
          worldMetrics.find(
            (row) =>
              row.year === itemYear &&
              row.metric === 'gdp_current_usd_billion' &&
              row.regionName === name,
          )?.value,
      ),
    })),
  };

  const rankOption = {
    ...optionBase,
    tooltip: { trigger: 'axis', valueFormatter: (value: number) => formatMetricValue(value, '十亿美元') },
    grid: { ...optionBase.grid, right: 54 },
    xAxis: { type: 'value', splitLine: { lineStyle: { color: palette.line } } },
    yAxis: { type: 'category', inverse: true, data: rows.map((row) => row.regionName) },
    series: [
      {
        type: 'bar',
        data: rows.map((row) => ({
          value: row.value,
          itemStyle: { color: row.regionCode === 'CN' ? palette.red : palette.teal },
        })),
        barMaxWidth: 22,
        label: { show: true, position: 'right', formatter: ({ value }: any) => Number(value).toFixed(0) },
      },
    ],
  };

  return (
    <>
      <div className="chartNotice">
        {displayYear === year ? `${year} 年主要经济体 GDP 排名` : `当前快照为 ${year} 年，可比排名采用 ${displayYear} 年数据`}
      </div>
      <div className="splitCharts">
        <ReactECharts option={option} className="chart" style={chartStyle} />
        <ReactECharts option={rankOption} className="chart" style={chartStyle} />
      </div>
    </>
  );
}
