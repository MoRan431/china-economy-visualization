import { useEffect, useMemo, useRef, useState } from 'react';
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
const marginTop = 24;
const marginRight = 150;
const marginBottom = 12;
const marginLeft = 12;
const barSize = 52;
const chartWidth = 1180;
const chartHeight = marginTop + barSize * topCount + marginBottom;

const raceColors = d3.scaleOrdinal<string, string>()
  .domain(['东部', '中部', '西部', '东北'])
  .range(['#b42318', '#c5892f', '#0f766e', '#6b7280']);

const regionGroup = (name: string) => {
  if (['北京', '天津', '河北', '上海', '江苏', '浙江', '福建', '山东', '广东', '海南'].includes(name)) return '东部';
  if (['山西', '安徽', '江西', '河南', '湖北', '湖南'].includes(name)) return '中部';
  if (['内蒙古', '广西', '重庆', '四川', '贵州', '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆'].includes(name)) return '西部';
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
          names,
        ),
      ]);
    }
  }
  const finalYear = years[years.length - 1];
  keyframes.push([
    finalYear,
    rank((name) => valueByYearName.get(`${finalYear}-${name}`) ?? 0, names),
  ]);

  return { keyframes, names, years };
}

export function ProvinceGdpRace() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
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

  useEffect(() => {
    if (!svgRef.current || !currentFrame) return;
    const svg = d3.select(svgRef.current);
    const [year, data] = currentFrame;
    const topData = data.slice(0, topCount);
    const x = d3
      .scaleLinear([0, topData[0]?.value ?? 1], [marginLeft, chartWidth - marginRight]);
    const y = d3
      .scaleBand<number>()
      .domain(d3.range(topCount + 1))
      .rangeRound([marginTop, marginTop + barSize * (topCount + 1)])
      .padding(0.16);
    const axis = d3
      .axisTop(x)
      .ticks(chartWidth / 160)
      .tickSizeOuter(0)
      .tickSizeInner(-barSize * (topCount + y.padding()));

    svg.interrupt();
    svg.selectAll('*').remove();
    svg
      .attr('viewBox', `0 0 ${chartWidth} ${chartHeight}`)
      .attr('width', chartWidth)
      .attr('height', chartHeight)
      .attr('role', 'img')
      .attr('aria-label', `1978 至 2025 年省级 GDP 排名变化动画，当前 ${Math.round(year)} 年`);

    const axisGroup = svg.append('g').attr('transform', `translate(0,${marginTop})`).call(axis as any);
    axisGroup.select('.domain').remove();
    axisGroup.selectAll('.tick line').attr('stroke', '#e5e7eb');
    axisGroup.selectAll('.tick text').attr('fill', '#667085').attr('font-size', 13);

    svg
      .append('g')
      .attr('fill-opacity', 0.82)
      .selectAll('rect')
      .data(topData)
      .join('rect')
      .attr('fill', (datum) => raceColors(regionGroup(datum.name)))
      .attr('height', y.bandwidth())
      .attr('x', x(0))
      .attr('y', (datum) => y(datum.rank) ?? 0)
      .attr('width', (datum) => Math.max(0, x(datum.value) - x(0)));

    const labels = svg
      .append('g')
      .style('font', '800 17px Inter, system-ui, sans-serif')
      .style('font-variant-numeric', 'tabular-nums')
      .attr('text-anchor', 'end')
      .selectAll('text')
      .data(topData)
      .join('text')
      .attr('transform', (datum) => `translate(${x(datum.value)},${(y(datum.rank) ?? 0) + y.bandwidth() / 2})`)
      .attr('x', -6)
      .attr('dy', '-0.25em')
      .attr('fill', '#18212f')
      .text((datum) => datum.name);

    labels
      .append('tspan')
      .attr('fill', '#667085')
      .attr('font-size', 14)
      .attr('font-weight', 600)
      .attr('x', -6)
      .attr('dy', '1.15em')
      .text((datum) => formatCny100m(datum.value));

    svg
      .append('text')
      .attr('class', 'raceTicker')
      .attr('text-anchor', 'end')
      .attr('x', chartWidth - 8)
      .attr('y', chartHeight - 20)
      .text(String(Math.round(year)));
  }, [currentFrame]);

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
          <span>{currentYear} 年 · Top {topCount} · {names.length} 个省级行政区</span>
          <input
            type="range"
            min={0}
            max={Math.max(0, keyframes.length - 1)}
            value={frameIndex}
            onChange={(event) => {
              setPlaying(false);
              setFrameIndex(Number(event.target.value));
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
      <svg ref={svgRef} className="raceChart" />
    </div>
  );
}
