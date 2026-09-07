import { regions } from '../../data/regions';
import { availableYears, provinceMetrics, rankByValue } from '../../lib/data';
import type { MetricKey, YearlyMetric } from '../../types';

export const geoRegionByName = new Map(regions.map((region) => [region.geoName, region]));
export const provinceYears = availableYears(provinceMetrics, 'gdp_current_cny_billion');

export const gdpPieces = [
  { min: 10000, label: '10 万亿元以上', color: '#8f1712' },
  { min: 5000, max: 9999.999, label: '5-10 万亿元', color: '#c43c2c' },
  { min: 3000, max: 4999.999, label: '3-5 万亿元', color: '#e56b3f' },
  { min: 1000, max: 2999.999, label: '1-3 万亿元', color: '#f2a65a' },
  { min: 500, max: 999.999, label: '0.5-1 万亿元', color: '#f7d08a' },
  { min: 0, max: 499.999, label: '0.5 万亿元以下', color: '#fff2db' },
];

export const colorForGdpValue = (value: number | undefined) => {
  if (value === undefined || !Number.isFinite(value)) return '#d8dee6';
  return gdpPieces.find((piece) => value >= piece.min && (piece.max === undefined || value <= piece.max))?.color ?? '#fff2db';
};

export const findRegionMetric = (
  regionCode: string,
  year: number,
  metric: MetricKey,
): YearlyMetric | undefined =>
  provinceMetrics.find(
    (row) => row.regionCode === regionCode && row.year === year && row.metric === metric,
  );

export const getRegionDisplayMetric = (regionCode: string, year: number): YearlyMetric | undefined => {
  if (regionCode === 'TW') {
    return findRegionMetric(regionCode, year, 'gdp_current_usd_billion');
  }

  return findRegionMetric(regionCode, year, 'gdp_current_cny_billion');
};

export function regionRank(row: YearlyMetric | undefined): number | undefined {
  if (!row || row.metric !== 'gdp_current_cny_billion') return undefined;
  return rankByValue(provinceMetrics, row.year, 'gdp_current_cny_billion').findIndex((item) => item.regionCode === row.regionCode) + 1;
}

function mapAvailableYears(): number[] {
  const requiredRegionCodes = regions
    .filter((region) => region.type !== 'special' || region.code === 'TW')
    .map((region) => region.code);
  const candidateYears = [
    ...new Set(
      provinceMetrics
        .filter((row) => row.metric === 'gdp_current_cny_billion' || row.metric === 'gdp_current_usd_billion')
        .map((row) => row.year),
    ),
  ];

  return candidateYears
    .filter((year) => {
      const coveredCodes = new Set(
        provinceMetrics
          .filter(
            (row) =>
              row.year === year &&
              (row.metric === 'gdp_current_cny_billion' || row.metric === 'gdp_current_usd_billion'),
          )
          .map((row) => row.regionCode),
      );
      return requiredRegionCodes.every((code) => coveredCodes.has(code));
    })
    .sort((a, b) => a - b);
}

export const allMapYears = mapAvailableYears();

export function closestAvailableYear(years: number[], preferredYear: number): number {
  if (years.length === 0) return preferredYear;
  if (years.includes(preferredYear)) return preferredYear;
  return years.reduce((closest, current) =>
    Math.abs(current - preferredYear) < Math.abs(closest - preferredYear) ? current : closest,
  );
}
