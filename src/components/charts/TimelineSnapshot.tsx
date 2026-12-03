import {
  byYearMetric,
  formatMetricValue,
  nationalMetrics,
  provinceMetrics,
  rankByValue,
  valueFor,
} from '../../lib/data';

export function TimelineSnapshot({ year }: { year: number }) {
  const provinceCount = byYearMetric(provinceMetrics, year, 'gdp_current_cny_billion').length;
  const leaders = rankByValue(provinceMetrics, year, 'gdp_current_cny_billion', 3);
  return (
    <div className="timelineSnapshot">
      <dl className="snapshotFacts">
        <div>
          <dt>全国 GDP</dt>
          <dd>{formatMetricValue(valueFor(nationalMetrics, year, 'gdp_current_cny_billion'), '十亿元人民币')}</dd>
        </div>
        <div>
          <dt>人均 GDP</dt>
          <dd>{formatMetricValue(valueFor(nationalMetrics, year, 'gdp_per_capita_cny'), '元人民币')}</dd>
        </div>
        <div>
          <dt>实际增速</dt>
          <dd>{formatMetricValue(valueFor(nationalMetrics, year, 'gdp_growth_real'), '%')}</dd>
        </div>
      </dl>
      <div className="snapshotRank">
        <span>有数据的 {provinceCount} 个地区中，GDP 居前的有</span>
        <ol>
          {leaders.map((row) => (
            <li key={row.regionCode}>{row.regionName}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
