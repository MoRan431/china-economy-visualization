import { describe, expect, it } from 'vitest';
import {
  availableYears,
  byYearMetric,
  developmentIndicators,
  formatMetricValue,
  provinceAnnualRecords,
  provinceMetrics,
  rankByValue,
  taiwanAnnualRecords,
  valueFor,
} from './data';
import type { YearlyMetric } from '../types';

const rows: YearlyMetric[] = [
  { year: 2020, regionCode: 'A', regionName: '甲', metric: 'gdp_current_cny_billion', value: 10, unit: '十亿元人民币', source: 'test' },
  { year: 2020, regionCode: 'B', regionName: '乙', metric: 'gdp_current_cny_billion', value: 30, unit: '十亿元人民币', source: 'test' },
  { year: 2024, regionCode: 'A', regionName: '甲', metric: 'gdp_current_cny_billion', value: 20, unit: '十亿元人民币', source: 'test' },
  { year: 2024, regionCode: 'A', regionName: '甲', metric: 'gdp_growth_real', value: 5.2, unit: '%', source: 'test' },
];

describe('data utilities', () => {
  it('lists sorted available years for a metric', () => {
    expect(availableYears(rows, 'gdp_current_cny_billion')).toEqual([2020, 2024]);
  });

  it('finds one metric value for a region and year', () => {
    expect(valueFor(rows, 2024, 'gdp_growth_real', 'A')).toBe(5.2);
    expect(valueFor(rows, 2024, 'gdp_growth_real', 'B')).toBeUndefined();
  });

  it('ranks values descending and applies a limit', () => {
    expect(rankByValue(rows, 2020, 'gdp_current_cny_billion', 1)[0].regionCode).toBe('B');
  });

  it('formats missing values and percentage values', () => {
    expect(formatMetricValue(undefined, '%')).toBe('暂无数据');
    expect(formatMetricValue(5.234, '%')).toBe('5.2%');
  });

  it('formats large GDP units using familiar Chinese display units', () => {
    expect(formatMetricValue(6469.7, '十亿元人民币')).toBe('6.47 万亿元');
    expect(formatMetricValue(18929, '十亿美元')).toBe('18.93 万亿美元');
  });

  it('pairs 2024 regional GDP totals with per-capita GDP values', () => {
    const totals = byYearMetric(provinceMetrics, 2024, 'gdp_current_cny_billion');
    const perCapitaCodes = new Set(
      byYearMetric(provinceMetrics, 2024, 'gdp_per_capita_cny').map((row) => row.regionCode),
    );
    const paired = totals.filter((row) => perCapitaCodes.has(row.regionCode));

    expect(paired.length).toBeGreaterThanOrEqual(30);
  });

  it('loads long-run World Bank development indicators', () => {
    const metrics = new Set(developmentIndicators.map((row) => row.metric));

    expect(metrics.has('urbanization_rate')).toBe(true);
    expect(metrics.has('trade_share_gdp')).toBe(true);
    expect(developmentIndicators.some((row) => row.year === 2024)).toBe(true);
  });

  it('has complete regional GDP coverage for selectable map years', () => {
    const requiredRegionCodes = [
      'BJ',
      'TJ',
      'HE',
      'SX',
      'NM',
      'LN',
      'JL',
      'HL',
      'SH',
      'JS',
      'ZJ',
      'AH',
      'FJ',
      'JX',
      'SD',
      'HA',
      'HB',
      'HN',
      'GD',
      'GX',
      'HI',
      'CQ',
      'SC',
      'GZ',
      'YN',
      'XZ',
      'SN',
      'GS',
      'QH',
      'NX',
      'XJ',
      'TW',
    ];
    for (const year of [2000, 2010, 2020, 2024]) {
      const coveredCodes = new Set(
        provinceMetrics
          .filter(
            (row) =>
              row.year === year &&
              (row.metric === 'gdp_current_cny_billion' || row.metric === 'gdp_current_usd_billion'),
          )
          .map((row) => row.regionCode),
      );

      expect(requiredRegionCodes.every((code) => coveredCodes.has(code))).toBe(true);
    }
  });

  it('loads the rich province Excel-derived annual dataset across all mainland provinces', () => {
    const years = new Set(provinceAnnualRecords.map((row) => row.year));
    const rows2025 = provinceAnnualRecords.filter((row) => row.year === 2025 && row.gdpCny100m !== undefined);
    const rows1978 = provinceAnnualRecords.filter((row) => row.year === 1978 && row.gdpCny100m !== undefined);

    expect(years.has(1952)).toBe(true);
    expect(years.has(2025)).toBe(true);
    expect(rows2025).toHaveLength(31);
    expect(rows1978).toHaveLength(31);
    expect(rows2025.find((row) => row.regionName === '广东')?.rankGdpCny).toBe(1);
  });

  it('loads Taiwan IMF annual indicators for the comparison panel', () => {
    const latestActual = taiwanAnnualRecords
      .filter((row) => row.year <= 2025 && row.gdpNominalUsdBillion !== undefined)
      .at(-1);

    expect(taiwanAnnualRecords.some((row) => row.year === 1980)).toBe(true);
    expect(latestActual?.year).toBe(2025);
    expect(latestActual?.gdpNominalUsdBillion).toBeGreaterThan(900);
  });
});
