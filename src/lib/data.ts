import { csvParse } from 'd3';
import type { DevelopmentIndicator, MetricKey, ProvinceAnnualRecord, TaiwanAnnualRecord, YearlyMetric } from '../types';
import nationalCsv from '../data/national-yearly.csv?raw';
import provinceCsv from '../data/province-yearly.csv?raw';
import worldCsv from '../data/world-gdp-ranking.csv?raw';
import developmentCsv from '../data/china-development-indicators.csv?raw';
import provinceAnnualRichCsv from '../data/province-annual-rich.csv?raw';
import taiwanAnnualImfCsv from '../data/taiwan-annual-imf.csv?raw';

const optionalNumber = (value: unknown): number | undefined => {
  const normalized = String(value ?? '').trim();
  if (!normalized) return undefined;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : undefined;
};

const parseMetrics = (csv: string): YearlyMetric[] =>
  csvParse(csv, (row) => ({
    year: Number(row.year),
    regionCode: String(row.regionCode),
    regionName: String(row.regionName),
    metric: String(row.metric) as MetricKey,
    value: Number(row.value),
    unit: String(row.unit),
    source: String(row.source),
  })).filter((row) => Number.isFinite(row.year) && Number.isFinite(row.value));

const parseDevelopmentIndicators = (csv: string): DevelopmentIndicator[] =>
  csvParse(csv, (row) => ({
    year: Number(row.year),
    regionCode: String(row.regionCode),
    regionName: String(row.regionName),
    metric: String(row.metric),
    label: String(row.label),
    value: Number(row.value),
    unit: String(row.unit),
    source: String(row.source),
  })).filter((row) => Number.isFinite(row.year) && Number.isFinite(row.value));

const parseProvinceAnnualRecords = (csv: string): ProvinceAnnualRecord[] =>
  csvParse(csv, (row) => ({
    year: Number(row.year),
    regionCode: String(row.region_code),
    regionName: String(row.region_name),
    gdpCny100m: optionalNumber(row.gdp_cny_100m),
    gdpUsd100m: optionalNumber(row.gdp_usd_100m),
    gdpPppIntl100m: optionalNumber(row.gdp_ppp_intl_100m),
    gdpRealGrowthPct: optionalNumber(row.gdp_real_growth_pct),
    gdpPerCapitaCny: optionalNumber(row.gdp_per_capita_cny),
    gdpPerCapitaUsd: optionalNumber(row.gdp_per_capita_usd),
    gdpPerCapitaPppIntl: optionalNumber(row.gdp_per_capita_ppp_intl),
    mainlandSharePct: optionalNumber(row.mainland_share_pct),
    nominalGrowthPct: optionalNumber(row.nominal_growth_pct),
    rankGdpCny: optionalNumber(row.rank_gdp_cny),
    sourceId: String(row.source_id),
  })).filter((row) => Number.isFinite(row.year) && row.regionCode.length > 0);

const parseTaiwanAnnualRecords = (csv: string): TaiwanAnnualRecord[] =>
  csvParse(csv, (row) => ({
    year: Number(row.year),
    gdpPppUsdBillion: optionalNumber(row.gdp_ppp_usd_billion),
    gdpPerCapitaPppUsd: optionalNumber(row.gdp_per_capita_ppp_usd),
    gdpNominalUsdBillion: optionalNumber(row.gdp_nominal_usd_billion),
    gdpPerCapitaNominalUsd: optionalNumber(row.gdp_per_capita_nominal_usd),
    gdpRealGrowthPct: optionalNumber(row.gdp_real_growth_pct),
    inflationPct: optionalNumber(row.inflation_pct),
    unemploymentPct: optionalNumber(row.unemployment_pct),
    governmentDebtPctGdp: optionalNumber(row.government_debt_pct_gdp),
    sourceId: String(row.source_id),
  })).filter((row) => Number.isFinite(row.year));

export const nationalMetrics = parseMetrics(nationalCsv);
export const provinceMetrics = parseMetrics(provinceCsv);
export const worldMetrics = parseMetrics(worldCsv);
export const developmentIndicators = parseDevelopmentIndicators(developmentCsv);
export const provinceAnnualRecords = parseProvinceAnnualRecords(provinceAnnualRichCsv);
export const taiwanAnnualRecords = parseTaiwanAnnualRecords(taiwanAnnualImfCsv);

export const availableYears = (rows: YearlyMetric[], metric?: MetricKey): number[] => {
  const years = rows
    .filter((row) => !metric || row.metric === metric)
    .map((row) => row.year);
  return [...new Set(years)].sort((a, b) => a - b);
};

export const byYearMetric = (
  rows: YearlyMetric[],
  year: number,
  metric: MetricKey,
): YearlyMetric[] => rows.filter((row) => row.year === year && row.metric === metric);

export const valueFor = (
  rows: YearlyMetric[],
  year: number,
  metric: MetricKey,
  regionCode = 'CN',
): number | undefined =>
  rows.find((row) => row.year === year && row.metric === metric && row.regionCode === regionCode)
    ?.value;

export const rankByValue = (
  rows: YearlyMetric[],
  year: number,
  metric: MetricKey,
  limit = rows.length,
): YearlyMetric[] =>
  byYearMetric(rows, year, metric)
    .filter((row) => Number.isFinite(row.value))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);

export const formatMetricValue = (value: number | undefined, unit = ''): string => {
  if (value === undefined || !Number.isFinite(value)) return '暂无数据';
  if (unit.includes('十亿美元')) return `${(value / 1000).toLocaleString('zh-CN', { maximumFractionDigits: 2 })} 万亿美元`;
  if (unit.includes('十亿元')) return `${(value / 1000).toLocaleString('zh-CN', { maximumFractionDigits: 2 })} 万亿元`;
  if (unit.includes('亿元')) return `${value.toLocaleString('zh-CN', { maximumFractionDigits: 1 })} 亿元`;
  if (unit.includes('%')) return `${value.toLocaleString('zh-CN', { maximumFractionDigits: 1 })}%`;
  return `${value.toLocaleString('zh-CN', { maximumFractionDigits: 0 })} ${unit}`.trim();
};

export const metricLabel: Record<MetricKey, string> = {
  gdp_current_cny_billion: 'GDP 总量（现价人民币）',
  gdp_current_usd_billion: 'GDP 总量（现价美元）',
  gdp_per_capita_cny: '人均 GDP（人民币）',
  gdp_per_capita_usd: '人均 GDP（美元）',
  gdp_growth_real: '实际 GDP 增速',
  primary_share: '第一产业占比',
  secondary_share: '第二产业占比',
  tertiary_share: '第三产业占比',
};
