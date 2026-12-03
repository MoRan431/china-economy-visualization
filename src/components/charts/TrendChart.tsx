import { useState } from 'react';
import ReactECharts from 'echarts-for-react';
import { chartStyle, optionBase, palette } from '../../config/chart';
import { metricSeries, nationalYears } from './nationalMetrics';

const measures = [
  { key: 'gdp_current_cny_billion', name: 'GDP 总量', unit: '万亿元', divisor: 1000, color: palette.red },
  { key: 'gdp_per_capita_cny', name: '人均 GDP', unit: '元人民币', divisor: 1, color: palette.teal },
  { key: 'gdp_growth_real', name: '实际增速', unit: '%', divisor: 1, color: palette.gold },
] as const;
const history = [
  [1978, '改革开放'],
  [2001, '加入 WTO'],
  [2008, '全球金融危机'],
  [2020, '疫情冲击'],
] as const;
const numberFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });

export function TrendChart() {
  const [selected, setSelected] = useState(0);
  const measure = measures[selected];
  const values = metricSeries(measure.key).map((value, index) => [
    nationalYears[index],
    value === undefined ? null : value / measure.divisor,
  ]);
  const option = {
    ...optionBase,
    aria: {
      enabled: true,
      label: { description: `全国${measure.name}按实际年份间距绘制，单位${measure.unit}。下方可查看数据表。` },
    },
    grid: { left: 8, right: 18, top: 36, bottom: 28, containLabel: true },
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: ({ data }: { data: [number, number] }) =>
        `${data[0]} 年<br/>${measure.name}　${numberFormat.format(data[1])} ${measure.unit}`,
    },
    xAxis: {
      type: 'value',
      min: nationalYears[0],
      max: nationalYears.at(-1),
      axisLabel: { formatter: '{value}', hideOverlap: true },
      splitLine: { show: false },
    },
    yAxis: {
      type: 'value',
      name: measure.unit,
      nameLocation: 'end',
      nameGap: 12,
      nameTextStyle: { align: 'left' },
      splitLine: { lineStyle: { color: palette.line } },
    },
    series: [
      {
        type: 'line',
        name: measure.name,
        data: values,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 3 },
        itemStyle: { color: measure.color },
        areaStyle: { opacity: 0.07 },
        markLine: {
          symbol: 'none',
          silent: true,
          lineStyle: { color: '#b4bcb7', type: 'dotted' },
          label: { show: false },
          data: history.map(([year]) => ({ xAxis: year })),
        },
      },
    ],
  };
  return (
    <>
      <div className="measureSwitch" role="group" aria-label="全国趋势指标">
        {measures.map((item, index) => (
          <button
            type="button"
            key={item.key}
            aria-pressed={index === selected}
            onClick={() => setSelected(index)}
          >
            {item.name}
          </button>
        ))}
      </div>
      <ReactECharts option={option} className="chart" style={chartStyle} />
      <p className="historyNote">
        {history.map(([year, name]) => (
          <span key={year}>
            {year} {name}
          </span>
        ))}
      </p>
      <details className="chartData">
        <summary>查看{measure.name}数据表</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">年份</th>
              <th scope="col">
                {measure.name}（{measure.unit}）
              </th>
            </tr>
          </thead>
          <tbody>
            {values.map(([year, value]) => (
              <tr key={year}>
                <th scope="row">{year}</th>
                <td>{value === null ? '暂无数据' : numberFormat.format(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
