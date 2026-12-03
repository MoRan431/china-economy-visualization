import { useEffect, useMemo, useState } from 'react';
import * as d3 from 'd3';
import { provinceAnnualRecords } from '../../lib/data';
import { formatCny100m } from '../../utils/format';

type RaceDatum = {
  name: string;
  value: number;
  rank: number;
};

const topCount = 12;
const keyframeSteps = 10;
const raceColors = d3
  .scaleOrdinal<string, string>()
  .domain(['东部', '中部', '西部', '东北'])
  .range(['#b42318', '#c5892f', '#0f766e', '#6b7280']);

const regionGroup = (name: string) => {
  if (['北京', '天津', '河北', '上海', '江苏', '浙江', '福建', '山东', '广东', '海南'].includes(name))
    return '东部';
  if (['山西', '安徽', '江西', '河南', '湖北', '湖南'].includes(name)) return '中部';
  if (
    ['内蒙古', '广西', '重庆', '四川', '贵州', '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆'].includes(
      name
    )
  )
    return '西部';
  return '东北';
};

function rank(value: (name: string) => number, names: string[]): RaceDatum[] {
  return names
    .map((name) => ({ name, value: value(name), rank: 0 }))
    .sort((a, b) => d3.descending(a.value, b.value))
    .map((datum, index) => ({ ...datum, rank: Math.min(topCount, index) }));
}

function buildKeyframes() {
  const rows = provinceAnnualRecords.filter((row) => row.year >= 1978 && row.gdpCny100m !== undefined);
  const years = [...new Set(rows.map((row) => row.year))].sort((a, b) => a - b);
  const names = [...new Set(rows.map((row) => row.regionName))].sort(d3.ascending);
  const valueByYearName = new Map(rows.map((row) => [`${row.year}-${row.regionName}`, row.gdpCny100m ?? 0]));

  const keyframes: Array<[number, RaceDatum[]]> = [];
  for (const [startYear, endYear] of d3.pairs(years)) {
    for (let step = 0; step < keyframeSteps; step += 1) {
      const t = step / keyframeSteps;
      const year = startYear * (1 - t) + endYear * t;
      keyframes.push([
        year,
        rank(
          (name) =>
            (valueByYearName.get(`${startYear}-${name}`) ?? 0) * (1 - t) +
            (valueByYearName.get(`${endYear}-${name}`) ?? 0) * t,
          names
        ),
      ]);
    }
  }
  const finalYear = years[years.length - 1];
  keyframes.push([finalYear, rank((name) => valueByYearName.get(`${finalYear}-${name}`) ?? 0, names)]);

  return { keyframes, names, years };
}

export function ProvinceGdpRace() {
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(180);
  const { keyframes, names, years } = useMemo(buildKeyframes, []);
  const currentFrame = keyframes[frameIndex] ?? keyframes[0];
  const currentYear = currentFrame ? Math.round(currentFrame[0]) : years[0];

  useEffect(() => {
    if (!playing || keyframes.length === 0) return;
    const timer = window.setInterval(() => {
      setFrameIndex((index) => (index + 1) % keyframes.length);
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [keyframes.length, playing, speedMs]);

  const leaders = currentFrame?.[1].slice(0, topCount) ?? [];
  const maxValue = leaders[0]?.value || 1;

  return (
    <div className="raceChartWrap">
      <div className="raceToolbar">
        <div className="raceButtons">
          <button type="button" onClick={() => setPlaying((value) => !value)}>
            {playing ? '暂停' : '播放'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setFrameIndex(0);
            }}
          >
            回到 1978
          </button>
        </div>
        <label className="raceScrubber">
          <span>
            {currentYear} 年 · 前 {topCount} 名 · {names.length} 个省级行政区
          </span>
          <input
            type="range"
            aria-label="排行榜年份"
            min={years[0]}
            max={years.at(-1)}
            value={currentYear}
            onChange={(event) => {
              setPlaying(false);
              setFrameIndex(years.indexOf(Number(event.target.value)) * keyframeSteps);
            }}
          />
        </label>
        <label className="raceSpeed">
          <span>速度</span>
          <select value={speedMs} onChange={(event) => setSpeedMs(Number(event.target.value))}>
            <option value={260}>慢</option>
            <option value={180}>标准</option>
            <option value={90}>快</option>
          </select>
        </label>
      </div>
      <div className="raceLegend">
        {raceColors.domain().map((group) => (
          <span key={group}>
            <i style={{ background: raceColors(group) }} />
            {group}
          </span>
        ))}
      </div>
      <ol className="raceList" aria-label={`${currentYear} 年省级 GDP 排行`}>
        {leaders.map((row, index) => (
          <li key={row.name}>
            <span className="rankNumber" aria-hidden="true">
              {index + 1}
            </span>
            <span>{row.name}</span>
            <span className="barTrack" aria-hidden="true">
              <i
                style={{
                  width: `${(row.value / maxValue) * 100}%`,
                  backgroundColor: raceColors(regionGroup(row.name)),
                }}
              />
            </span>
            <b>{formatCny100m(row.value)}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}
