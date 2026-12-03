import { lazy, Suspense, useCallback, useState } from 'react';
import metadata from './data/metadata.json';
import richDataSourcesUrl from './data/rich-data-sources.csv?url';
import { AtlasPreview } from './components/map/AtlasPreview';
import { ChapterNav } from './components/common/ChapterNav';
import { regions } from './data/regions';
import { MetricCard } from './components/common/MetricCard';
import {
  DevelopmentIndicatorsChart,
  IndustryChart,
  ProvinceDepthExplorer,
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

const ProvinceGdp3DMap = lazy(() =>
  import('./components/charts/ProvinceGdp3DMap').then((module) => ({ default: module.ProvinceGdp3DMap }))
);

const typedMetadata = metadata as Metadata;

function App() {
  const { selectedYear, setYearIndex, playing, setPlaying } = useYearPlayer(provinceYears);
  const [selectedRegionCode, setSelectedRegionCode] = useState('GD');
  const [mapOverride, setMapOverride] = useState<number>();
  const [show3D, setShow3D] = useState(false);
  const mapYear = mapOverride ?? closestAvailableYear(allMapYears, selectedYear);
  const setMapYear = (year: number) => {
    setPlaying(false);
    setMapOverride(year);
  };

  const handleRegionSelect = useCallback((region: { code: string }) => {
    setSelectedRegionCode(region.code);
  }, []);

  const latestNationalYear = nationalYears[nationalYears.length - 1];
  const latestGdp = valueFor(nationalMetrics, latestNationalYear, 'gdp_current_cny_billion');
  const latestPerCapita = valueFor(nationalMetrics, latestNationalYear, 'gdp_per_capita_cny');
  const latestGrowth = valueFor(nationalMetrics, latestNationalYear, 'gdp_growth_real');
  const taiwan = provinceMetrics.find(
    (row) => row.year === mapYear && row.regionCode === 'TW' && row.metric === 'gdp_current_usd_billion'
  );

  return (
    <>
      <a className="skipLink" href="#overview">
        跳到主要内容
      </a>
      <ChapterNav />
      <main>
        <section className="hero" id="overview" tabIndex={-1}>
          <div className="heroText">
            <h1>
              中国经济
              <br />
              发展可视化
            </h1>
            <p>
              沿着 {nationalYears[0]} 至 {latestNationalYear}{' '}
              年的关键数据，观察中国经济的增长、产业结构的变化，以及不同地区的发展轨迹。
            </p>
            <div className="heroActions">
              <a className="primaryLink" href="#timeline">
                探索年度快照
              </a>
              <a className="textLink" href="#trend">
                查看全国趋势
              </a>
            </div>
          </div>
          <AtlasPreview
            onOpen={(year, code) => {
              setMapYear(year);
              setSelectedRegionCode(code);
            }}
          />
        </section>
        <section className="nationalSummary" aria-label={`${latestNationalYear} 年全国经济指标`}>
          <div className="summaryDate">
            <strong>{latestNationalYear}</strong>
            <span>全国经济指标</span>
          </div>
          <dl className="heroPanel">
            <MetricCard
              label="国内生产总值"
              value={
                latestGdp === undefined
                  ? '暂无数据'
                  : (latestGdp / 1000).toLocaleString('zh-CN', { maximumFractionDigits: 2 })
              }
              unit="万亿元"
              hint="大陆现价人民币"
            />
            <MetricCard
              label="人均 GDP"
              value={latestPerCapita?.toLocaleString('zh-CN') ?? '暂无数据'}
              unit="元"
              hint="按年均人口计算"
            />
            <MetricCard
              label="GDP 实际增速"
              value={latestGrowth?.toLocaleString('zh-CN') ?? '暂无数据'}
              unit="%"
              hint="剔除价格因素"
            />
          </dl>
        </section>

        <section className="timelineSection" id="timeline">
          <div className="timelinePanel">
            <div className="timelineHeader">
              <div>
                <h2>{selectedYear} 年区域经济快照</h2>
              </div>
              <div className="timelineControls">
                <button
                  type="button"
                  onClick={() => {
                    setMapOverride(undefined);
                    setPlaying(!playing);
                  }}
                >
                  {playing ? '暂停播放' : '播放年份'}
                </button>
              </div>
            </div>
            <div className="timelineSteps" role="group" aria-label="时间轴年份">
              {provinceYears.map((year, index) => (
                <button
                  key={year}
                  type="button"
                  className={year === selectedYear ? 'active' : ''}
                  aria-pressed={year === selectedYear}
                  onClick={() => {
                    setPlaying(false);
                    setMapOverride(undefined);
                    setYearIndex(index);
                  }}
                >
                  <span>{year}</span>
                </button>
              ))}
            </div>
            <TimelineSnapshot year={selectedYear} />
          </div>
        </section>

        <section className="dashboardGrid trendGrid" id="trend">
          <article className="panel wide">
            <div className="panelHeader">
              <div>
                <h2>经济总量、人均水平和增速</h2>
              </div>
              <p>1952–2025 年 · 全国关键年份</p>
            </div>
            <TrendChart />
          </article>

          <article className="panel wide">
            <div className="panelHeader">
              <div>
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
                <h2>省级经济地图</h2>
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
                <label className="mapYearSelect">
                  <span>选择地区</span>
                  <select
                    value={selectedRegionCode}
                    onChange={(event) => setSelectedRegionCode(event.target.value)}
                  >
                    {regions.map((region) => (
                      <option key={region.code} value={region.code}>
                        {region.name}
                      </option>
                    ))}
                  </select>
                </label>
                {taiwan && <p>台湾地区：{formatMetricValue(taiwan.value, taiwan.unit)}，以美元口径单列。</p>}
              </div>
            </div>
            {mapOverride === undefined && mapYear !== selectedYear && (
              <p className="chartNotice">
                当前快照为 {selectedYear} 年，地图采用最近的完整年份 {mapYear} 年。
              </p>
            )}
            <ChinaInteractiveMap year={mapYear} selectedCode={selectedRegionCode} onSelect={handleRegionSelect} />
          </article>
        </section>

        <section className="dashboardGrid mapGrid">
          <article className="panel threeDPanel">
            <div className="panelHeader">
              <div>
                <h2>省级 GDP 3D 交互地图</h2>
              </div>
              <p>点击地图省份后升起 GDP 柱体并展示指标；台湾地区以美元口径单列提示。</p>
            </div>
            <button
              className="secondaryButton"
              type="button"
              aria-expanded={show3D}
              aria-controls="three-d-view"
              onClick={() => setShow3D((open) => !open)}
            >
              {show3D ? '收起 3D 地图' : '打开 3D 地图'}
            </button>
            <div id="three-d-view">
              {show3D && (
                <Suspense fallback={<p role="status">正在加载 3D 地图…</p>}>
                  <ProvinceGdp3DMap
                    year={mapYear}
                    years={allMapYears}
                    onYearChange={setMapYear}
                    selectedCode={selectedRegionCode}
                    onRegionChange={setSelectedRegionCode}
                  />
                </Suspense>
              )}
            </div>
          </article>
        </section>

        <section className="dashboardGrid insightGrid" id="race">
          <article className="panel wide racePanel">
            <div className="panelHeader">
              <div>
                <h2>省级 GDP 排名时间动画</h2>
              </div>
              <p>播放或拖动年份，查看 1978–2025 年各地 GDP 排名前十二位的变化。</p>
            </div>
            <ProvinceGdpRace />
          </article>

          <article className="panel wide qualityPanel">
            <div className="panelHeader">
              <div>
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
                <h2>中国与主要经济体 GDP 对比</h2>
              </div>
              <p>美元现价口径，历史段参考 World Bank，近年参考 IMF WEO。</p>
            </div>
            <WorldComparison year={selectedYear} />
          </article>
        </section>

        <section className="sourcePanel" id="sources">
          <div>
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
    </>
  );
}

export default App;
