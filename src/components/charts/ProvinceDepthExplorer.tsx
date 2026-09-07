import ReactECharts from 'echarts-for-react';
import { chartStyle, optionBase, palette } from '../../config/chart';
import { formatCny100m } from '../../utils/format';
import { formatMetricValue, provinceAnnualRecords } from '../../lib/data';

const richProvinceYears = [...new Set(provinceAnnualRecords.map((row) => row.year))].sort((a, b) => a - b);
const latestRichProvinceYear = richProvinceYears[richProvinceYears.length - 1];
const latestRichPerCapitaYear = [...new Set(
  provinceAnnualRecords
    .filter((row) => row.gdpPerCapitaCny !== undefined)
    .map((row) => row.year),
)].sort((a, b) => a - b).at(-1);

function LatestProvinceQuality() {
  const year = latestRichPerCapitaYear ?? 2024;
  const rows = provinceAnnualRecords.filter(
    (row) => row.year === year && row.gdpCny100m !== undefined && row.gdpPerCapitaCny !== undefined,
  );
  const data = rows.map((row) => ({
    name: row.regionName,
    value: [row.gdpPerCapitaCny, row.gdpCny100m, row.rankGdpCny],
    itemStyle: { color: (row.rankGdpCny ?? 99) <= 5 ? palette.red : palette.teal },
  }));
  const option = {
    ...optionBase,
    tooltip: {
      formatter: (params: any) =>
        `${params.name}<br />人均 GDP：${formatMetricValue(params.value[0], '元人民币')}<br />GDP 总量：${formatCny100m(params.value[1])}<br />总量排名：第 ${params.value[2]} 位`,
    },
    xAxis: { type: 'value', name: '人均 GDP（元）', splitLine: { lineStyle: { color: palette.line } } },
    yAxis: { type: 'value', name: 'GDP（亿元）', splitLine: { lineStyle: { color: palette.line } } },
    series: [
      {
        type: 'scatter',
        data,
        symbolSize: (value: number[]) => Math.max(8, Math.min(30, Math.sqrt(value[1] ?? 0) / 14)),
        label: {
          show: true,
          formatter: (params: any) => ((params.value[2] ?? 99) <= 8 ? params.name : ''),
          position: 'right',
          color: palette.ink,
          fontSize: 11,
        },
        emphasis: { scale: 1.2 },
      },
    ],
  };

  return <ReactECharts option={option} className="chart richChart" style={chartStyle} />;
}

function LatestGrowthShare() {
  const rows = provinceAnnualRecords
    .filter((row) => row.year === latestRichProvinceYear && row.gdpRealGrowthPct !== undefined && row.mainlandSharePct !== undefined)
    .sort((a, b) => (b.gdpRealGrowthPct ?? 0) - (a.gdpRealGrowthPct ?? 0))
    .slice(0, 12);
  const option = {
    ...optionBase,
    tooltip: {
      trigger: 'axis',
      formatter: (params: any[]) =>
        `${params[0].name}<br />实际增速：${formatMetricValue(params[0].value, '%')}<br />占大陆 GDP：${formatMetricValue(params[1].value, '%')}`,
    },
    legend: { top: 0 },
    xAxis: { type: 'category', data: rows.map((row) => row.regionName) },
    yAxis: [
      { type: 'value', name: '实际增速 %', splitLine: { lineStyle: { color: palette.line } } },
      { type: 'value', name: '占比 %', splitLine: { show: false } },
    ],
    series: [
      {
        name: '实际增速',
        type: 'bar',
        data: rows.map((row) => row.gdpRealGrowthPct),
        color: palette.gold,
        barMaxWidth: 24,
      },
      {
        name: 'GDP 占比',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        data: rows.map((row) => row.mainlandSharePct),
        color: palette.red,
      },
    ],
  };

  return <ReactECharts option={option} className="chart richChart" style={chartStyle} />;
}

export function ProvinceDepthExplorer() {
  return (
    <section className="dashboardGrid richDataGrid">
      <article className="panel">
        <div className="panelHeader">
          <div>
            <span className="sectionKicker">区域分化</span>
            <h2>{latestRichPerCapitaYear} 年总量与人均分布</h2>
          </div>
          <p>气泡大小代表 GDP 总量，标签优先显示总量排名靠前地区。</p>
        </div>
        <LatestProvinceQuality />
      </article>

      <article className="panel">
        <div className="panelHeader">
          <div>
            <span className="sectionKicker">增长结构</span>
            <h2>{latestRichProvinceYear} 年增速与份额</h2>
          </div>
          <p>展示实际增速前 12 位地区及其 GDP 占比。</p>
        </div>
        <LatestGrowthShare />
      </article>
    </section>
  );
}
