import { motion } from 'framer-motion';
import { byYearMetric, formatMetricValue, nationalMetrics, provinceMetrics, rankByValue, valueFor } from '../../lib/data';
import { nationalYears } from './nationalMetrics';

export function TimelineSnapshot({ year }: { year: number }) {
  const nationalYear = nationalYears.includes(year) ? year : nationalYears[nationalYears.length - 1];
  const gdp = valueFor(nationalMetrics, nationalYear, 'gdp_current_cny_billion');
  const perCapita = valueFor(nationalMetrics, nationalYear, 'gdp_per_capita_cny');
  const growth = valueFor(nationalMetrics, nationalYear, 'gdp_growth_real');
  const provinceCount = byYearMetric(provinceMetrics, year, 'gdp_current_cny_billion').length;
  const topRegions = rankByValue(provinceMetrics, year, 'gdp_current_cny_billion', 3);
  const maxGdp = Math.max(...nationalYears.map((itemYear) => valueFor(nationalMetrics, itemYear, 'gdp_current_cny_billion') ?? 0));
  const gdpPercent = gdp && maxGdp ? Math.max(4, (gdp / maxGdp) * 100) : 0;
  const growthPercent = growth ? Math.min(100, Math.max(4, (growth / 12) * 100)) : 4;

  return (
    <motion.div
      key={year}
      className="timelineSnapshot"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="snapshotMain">
        <span>{year}</span>
        <strong>{formatMetricValue(gdp, '十亿元人民币')}</strong>
        <small>全国 GDP 总量</small>
      </div>
      <div className="snapshotBars">
        <div>
          <span>规模扩张</span>
          <i style={{ width: `${gdpPercent}%` }} />
        </div>
        <div>
          <span>实际增速</span>
          <i style={{ width: `${growthPercent}%` }} />
          <b>{formatMetricValue(growth, '%')}</b>
        </div>
        <div>
          <span>人均 GDP</span>
          <i style={{ width: `${Math.min(100, Math.max(4, ((perCapita ?? 0) / 100000) * 100))}%` }} />
          <b>{formatMetricValue(perCapita, '元人民币')}</b>
        </div>
      </div>
      <div className="snapshotRank">
        <span>区域数据：{provinceCount} 个地区</span>
        <strong>{topRegions.map((row) => row.regionName).join(' / ') || '暂无'}</strong>
      </div>
    </motion.div>
  );
}
