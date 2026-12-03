import { geoPath, geoTransform } from 'd3';
import type { FeatureCollection } from 'geojson';
import geography from '../../data/china-geo.json';
import { formatMetricValue, provinceMetrics, rankByValue } from '../../lib/data';
import { allMapYears, geoRegionByName } from './mapMetrics';

const year = allMapYears[allMapYears.length - 1];
const rows = rankByValue(provinceMetrics, year, 'gdp_current_cny_billion');
const byCode = new Map(rows.map((row) => [row.regionCode, row]));
const largest = rows[0];
const project = (longitude: number, latitude: number) => [
  (longitude - 73) * 5.75 + 41,
  (54 - latitude) * 6.6 + 14,
];
const path = geoPath(
  geoTransform({
    point(longitude, latitude) {
      const [x, y] = project(longitude, latitude);
      this.stream.point(x, y);
    },
  })
);
const provinces = (geography as unknown as FeatureCollection).features.map((feature) => {
  const name = String(feature.properties?.name ?? '');
  const region = geoRegionByName.get(name);
  const point = feature.properties?.centroid ?? feature.properties?.center;
  return {
    name,
    outline: path(feature) ?? '',
    center: point ? project(point[0], point[1]) : undefined,
    row: region ? byCode.get(region.code) : undefined,
  };
});
const pins = provinces
  .flatMap(({ name, center, row }) => (center && row ? [{ name, center, row }] : []))
  .sort((a, b) => b.row.value - a.row.value);

export function AtlasPreview({ onOpen }: { onOpen: (year: number, code: string) => void }) {
  return (
    <a
      className="atlasPreview"
      href="#map"
      onClick={() => onOpen(year, largest.regionCode)}
      aria-label={`查看 ${year} 年区域地图，探索各省 GDP`}
    >
      <div className="atlasHeading">
        <strong>省域经济分布</strong>
        <span>{year} 年</span>
      </div>
      <svg
        viewBox="0 0 450 265"
        className="atlasMap"
        role="img"
        aria-label={`${year} 年大陆省级 GDP 分布，圆点面积与地区 GDP 成正比。`}
      >
        <defs>
          <clipPath id="mainland-frame">
            <rect width="450" height="258" />
          </clipPath>
          <clipPath id="islands-frame">
            <rect x="66" y="173" width="46" height="55" rx="2" />
          </clipPath>
          <g id="province-outlines">
            {provinces.map((province) => (
              <path key={province.name} d={province.outline} />
            ))}
          </g>
        </defs>
        <g
          clipPath="url(#mainland-frame)"
          fill="#c6d9cb"
          stroke="#739081"
          strokeWidth=".68"
          strokeLinejoin="round"
        >
          <use href="#province-outlines" />
        </g>
        <rect x="66" y="173" width="46" height="55" rx="2" fill="#e8efe6" stroke="#9cb4a5" />
        <g clipPath="url(#islands-frame)">
          <use
            href="#province-outlines"
            transform="translate(-46 66) scale(.48)"
            fill="#c6d9cb"
            stroke="#739081"
            strokeWidth="1.4"
          />
        </g>
        <text x="89" y="241" textAnchor="middle" fill="#4c6958" fontSize="13">
          南海诸岛
        </text>
        {pins.map(({ name, center, row }) => (
          <circle
            key={name}
            cx={center[0]}
            cy={center[1]}
            r={9 * Math.sqrt(row.value / largest.value)}
            fill="#9e3b28"
            fillOpacity=".75"
            stroke="#fff6e2"
            strokeWidth="1"
          />
        ))}
        {pins.slice(0, 3).map(({ name, center, row }, index) => {
          const x = center[0],
            y = center[1];
          const endY = y + [18, 6, -12][index];
          return (
            <g key={name} className="atlasCallout">
              <path
                d={`M${x + 5},${y}l12,${endY - y}H${Math.max(x + 29, 355)}`}
                fill="none"
                stroke="#795d49"
                strokeWidth=".9"
              />
              <text x={Math.max(x + 33, 359)} y={endY + 4}>
                {row.regionName}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="atlasLegend">
        <i aria-hidden="true" />
        圆点面积表示 GDP 总量
      </div>
      <div className="atlasFooter">
        <span>
          {largest.regionName} <b>{formatMetricValue(largest.value, largest.unit)}</b>
        </span>
        <span>
          查看地图 <span aria-hidden="true">↗</span>
        </span>
      </div>
    </a>
  );
}
