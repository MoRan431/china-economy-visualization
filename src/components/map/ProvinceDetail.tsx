import { regions } from '../../data/regions';
import { formatMetricValue, nationalMetrics, valueFor } from '../../lib/data';
import { findRegionMetric, getRegionDisplayMetric, regionRank } from './mapMetrics';

export function ProvinceDetail({ selectedCode, year }: { selectedCode: string; year: number }) {
  const selectedRegion = regions.find((region) => region.code === selectedCode) ?? regions[0];
  const selectedMetric = getRegionDisplayMetric(selectedRegion.code, year);
  const selectedPerCapita =
    selectedRegion.code === 'TW'
      ? findRegionMetric(selectedRegion.code, year, 'gdp_per_capita_usd')
      : findRegionMetric(selectedRegion.code, year, 'gdp_per_capita_cny');
  const rank = regionRank(selectedMetric);
  const nationalGdp =
    selectedMetric?.metric === 'gdp_current_cny_billion'
      ? valueFor(nationalMetrics, selectedMetric.year, 'gdp_current_cny_billion')
      : undefined;
  const nationalShare =
    selectedMetric && nationalGdp ? `${((selectedMetric.value / nationalGdp) * 100).toFixed(1)}%` : '不适用';

  return (
    <aside className="provinceDetail">
      <div className="provinceDetailHeader">
        <div>
          <span className="sectionKicker">已选地区</span>
          <h3 aria-live="polite">{selectedRegion.name}</h3>
        </div>
      </div>
      <dl>
        <div>
          <dt>统计年份</dt>
          <dd>{selectedMetric?.year ?? year}</dd>
        </div>
        <div>
          <dt>GDP 总量</dt>
          <dd>{formatMetricValue(selectedMetric?.value, selectedMetric?.unit)}</dd>
        </div>
        <div>
          <dt>人均 GDP</dt>
          <dd>{formatMetricValue(selectedPerCapita?.value, selectedPerCapita?.unit)}</dd>
        </div>
        <div>
          <dt>大陆省级排名</dt>
          <dd>{rank ? `第 ${rank} 位` : '不参与人民币口径排序'}</dd>
        </div>
        <div>
          <dt>占大陆 GDP</dt>
          <dd>{nationalShare}</dd>
        </div>
        <div>
          <dt>数据来源</dt>
          <dd>{selectedMetric?.source ?? '暂无内置数据'}</dd>
        </div>
      </dl>
      <p>
        点击地图中的省级行政区可切换详情。台湾地区以美元口径单列，不与大陆人民币口径直接相加或排名。
      </p>
    </aside>
  );
}
