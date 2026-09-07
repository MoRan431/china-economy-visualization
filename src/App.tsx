import { useCallback, useEffect, useState } from 'react';
import metadata from './data/metadata.json';
import richDataSourcesUrl from './data/rich-data-sources.csv?url';
import { MetricCard } from './components/common/MetricCard';
import {
  DevelopmentIndicatorsChart,
  IndustryChart,
  ProvinceDepthExplorer,
  ProvinceGdp3DMap,
  ProvinceGdpRace,
  RegionalScatter,
  TimelineSnapshot,
  TrendChart,
  WorldComparison,
  nationalYears,
} from './components/charts/EconomyCharts';
import {
  ChinaInteractiveMap,
  allMapYears,
  closestAvailableYear,
  provinceYears,
} from './components/map/ChinaInteractiveMap';
import { useYearPlayer } from './hooks/useYearPlayer';
import { formatMetricValue, nationalMetrics, provinceMetrics, valueFor } from './lib/data';
import type { Metadata } from './types';
import provinceWorkbookUrl from '../outputs/中国省级经济数据汇总报表_1952-2025.xlsx?url';

const typedMetadata = metadata as Metadata;

function App() {
  const { selectedYear, setYearIndex, playing, setPlaying } = useYearPlayer(provinceYears);
  const [selectedRegionCode, setSelectedRegionCode] = useState('GD');
  const [mapYear, setMapYear] = useState(() => closestAvailableYear(allMapYears, selectedYear));

  useEffect(() => {
    setMapYear(closestAvailableYear(allMapYears, selectedYear));
  }, [selectedYear]);

  const handleRegionSelect = useCallback((region: { code: string }) => {
    setSelectedRegionCode(region.code);
  }, []);

  const latestNationalYear = nationalYears[nationalYears.length - 1];
  const latestGdp = valueFor(nationalMetrics, latestNationalYear, 'gdp_current_cny_billion');
  const latestPerCapita = valueFor(nationalMetrics, latestNationalYear, 'gdp_per_capita_cny');
  const latestGrowth = valueFor(nationalMetrics, latestNationalYear, 'gdp_growth_real');
  const taiwan = provinceMetrics.find(
    (row) =>
      row.year === mapYear &&
      row.regionCode === 'TW' &&
      row.metric === 'gdp_current_usd_billion',
  );

  return (
    <main>
      <section className="hero">
        <div className="heroText">
          <p className="eyebrow">1949 至今 · 全国趋势 · 省级差异 · 台湾地区 · 国际排名</p>
          <h1>中国经济发展可视化</h1>
          <p>
            以权威统计来源整理关键年份数据，用趋势线、结构面积图、交互地图、动态排行榜和国际对比展示经济规模、结构转型和区域分化。
          </p>
        </div>
        <div className="heroPanel">
          <MetricCard
            label={`${latestNationalYear} GDP`}
            value={formatMetricValue(latestGdp, '十亿元人民币')}
            hint="大陆现价 GDP，总量口径"
          />
          <MetricCard
            label={`${latestNationalYear} 人均 GDP`}
            value={formatMetricValue(latestPerCapita, '元人民币')}
            hint="按年均人口计算"
          />
          <MetricCard
            label={`${latestNationalYear} 实际增速`}
            value={formatMetricValue(latestGrowth, '%')}
            hint="剔除价格因素后的增长"
          />
        </div>
      </section>

      <nav className="pageNav" aria-label="页面章节导航">
        <a href="#timeline">时间快照</a>
        <a href="#trend">全国趋势</a>
        <a href="#map">区域地图</a>
        <a href="#race">动态排行</a>
        <a href="#quality">区域分化</a>
        <a href="#international">国际对比</a>
        <a href="#sources">数据说明</a>
      </nav>

      <section className="timelineSection" id="timeline">
        <div className="timelinePanel">
          <div className="timelineHeader">
            <div>
              <span className="sectionKicker">时间动画</span>
              <h2>{selectedYear} 年区域经济快照</h2>
            </div>
            <div className="timelineControls">
              <button type="button" onClick={() => setPlaying(!playing)}>
                {playing ? '暂停' : '播放'}
              </button>
              <span>{selectedYear}</span>
            </div>
          </div>
          <TimelineSnapshot year={selectedYear} />
          <div className="timelineSteps" aria-label="时间轴年份">
            {provinceYears.map((year, index) => (
              <button
                key={year}
                type="button"
                className={year === selectedYear ? 'active' : ''}
                onClick={() => setYearIndex(index)}
              >
                <span>{year}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="dashboardGrid trendGrid" id="trend">
        <article className="panel wide">
          <div className="panelHeader">
            <div>
              <span className="sectionKicker">全国趋势</span>
              <h2>经济总量、人均水平和增速</h2>
            </div>
            <p>主图从 1952 年开始；1949-1951 年作为历史背景说明。</p>
          </div>
          <TrendChart />
        </article>

        <article className="panel wide">
          <div className="panelHeader">
            <div>
              <span className="sectionKicker">结构转型</span>
              <h2>三次产业占比变化</h2>
            </div>
          </div>
          <IndustryChart />
        </article>
      </section>

      <section className="dashboardGrid mapGrid" id="map">
        <article className="panel mapPanel">
          <div className="panelHeader">
            <div>
              <span className="sectionKicker">区域地图</span>
              <h2>点击省份查看经济指标</h2>
            </div>
            <div className="mapPanelTools">
              <label className="mapYearSelect">
                <span>地图年份</span>
                <select value={mapYear} onChange={(event) => setMapYear(Number(event.target.value))}>
                  {allMapYears.map((itemYear) => (
                    <option key={itemYear} value={itemYear}>
                      {itemYear}
                    </option>
                  ))}
                </select>
              </label>
              {taiwan && <p>台湾地区：{formatMetricValue(taiwan.value, taiwan.unit)}，以美元口径单列。</p>}
            </div>
          </div>
          <ChinaInteractiveMap
            year={mapYear}
            selectedCode={selectedRegionCode}
            onSelect={handleRegionSelect}
          />
        </article>
      </section>

      <section className="dashboardGrid mapGrid">
        <article className="panel threeDPanel">
          <div className="panelHeader">
            <div>
              <span className="sectionKicker">3D 可视化</span>
              <h2>省级 GDP 3D 交互地图</h2>
            </div>
            <p>点击地图省份后升起 GDP 柱体并展示指标；台湾地区以美元口径单列提示。</p>
          </div>
          <ProvinceGdp3DMap year={mapYear} years={allMapYears} onYearChange={setMapYear} />
        </article>
      </section>

      <section className="dashboardGrid insightGrid" id="race">
        <article className="panel wide racePanel">
          <div className="panelHeader">
            <div>
              <span className="sectionKicker">动态排行</span>
              <h2>省级 GDP 排名时间动画</h2>
            </div>
            <p>模仿 D3 Bar Chart Race，使用 Excel 省级年度长表展示 1978-2025 年 GDP 排名变化。</p>
          </div>
          <ProvinceGdpRace />
        </article>

        <article className="panel wide qualityPanel">
          <div className="panelHeader">
            <div>
              <span className="sectionKicker">发展质量</span>
              <h2>总量与人均水平</h2>
            </div>
            <p>展示 2024 年有内置人均数据的代表性地区。</p>
          </div>
          <RegionalScatter />
        </article>
      </section>

      <div id="quality">
        <ProvinceDepthExplorer />
      </div>

      <section className="dashboardGrid">
        <article className="panel">
          <div className="panelHeader">
            <div>
              <span className="sectionKicker">长期发展指标</span>
              <h2>城镇化、开放度、消费与投资结构</h2>
            </div>
            <p>数据来自 World Bank WDI，展示 1960-2024 年长期可比指标。</p>
          </div>
          <DevelopmentIndicatorsChart />
        </article>
      </section>

      <section className="dashboardGrid" id="international">
        <article className="panel internationalPanel">
          <div className="panelHeader">
            <div>
              <span className="sectionKicker">国际视角</span>
              <h2>中国与主要经济体 GDP 对比</h2>
            </div>
            <p>美元现价口径，历史段参考 World Bank，近年参考 IMF WEO。</p>
          </div>
          <WorldComparison year={selectedYear} />
        </article>
      </section>

      <section className="sourcePanel" id="sources">
        <div>
          <span className="sectionKicker">数据说明</span>
          <h2>来源、口径与限制</h2>
          <p>{typedMetadata.note}</p>
        </div>
        <div className="sourceGrid">
          {typedMetadata.sources.map((source) => (
            <a key={source.id} href={source.url} target="_blank" rel="noreferrer">
              <strong>{source.id}</strong>
              <span>{source.publisher}</span>
              <small>{source.title}</small>
            </a>
          ))}
        </div>
        <div className="downloadActions" aria-label="数据下载">
          <a href={provinceWorkbookUrl} download>
            下载省级经济数据 Excel
          </a>
          <a href={richDataSourcesUrl} download>
            下载数据来源清单 CSV
          </a>
        </div>
        <ul>
          {typedMetadata.caveats.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}

export default App;
