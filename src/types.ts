export type MetricKey =
  | 'gdp_current_cny_billion'
  | 'gdp_current_usd_billion'
  | 'gdp_per_capita_cny'
  | 'gdp_per_capita_usd'
  | 'gdp_growth_real'
  | 'primary_share'
  | 'secondary_share'
  | 'tertiary_share';

export interface YearlyMetric {
  year: number;
  regionCode: string;
  regionName: string;
  metric: MetricKey;
  value: number;
  unit: string;
  source: string;
}

export interface RegionMeta {
  code: string;
  name: string;
  geoName: string;
  type: 'province' | 'municipality' | 'autonomous' | 'special';
  x: number;
  y: number;
}

export interface SourceMeta {
  id: string;
  title: string;
  publisher: string;
  url: string;
}

export interface DevelopmentIndicator {
  year: number;
  regionCode: string;
  regionName: string;
  metric: string;
  label: string;
  value: number;
  unit: string;
  source: string;
}

export interface ProvinceAnnualRecord {
  year: number;
  regionCode: string;
  regionName: string;
  gdpCny100m?: number;
  gdpUsd100m?: number;
  gdpPppIntl100m?: number;
  gdpRealGrowthPct?: number;
  gdpPerCapitaCny?: number;
  gdpPerCapitaUsd?: number;
  gdpPerCapitaPppIntl?: number;
  mainlandSharePct?: number;
  nominalGrowthPct?: number;
  rankGdpCny?: number;
  sourceId: string;
}

export interface TaiwanAnnualRecord {
  year: number;
  gdpPppUsdBillion?: number;
  gdpPerCapitaPppUsd?: number;
  gdpNominalUsdBillion?: number;
  gdpPerCapitaNominalUsd?: number;
  gdpRealGrowthPct?: number;
  inflationPct?: number;
  unemploymentPct?: number;
  governmentDebtPctGdp?: number;
  sourceId: string;
}

export interface Metadata {
  accessedAt: string;
  note: string;
  sources: SourceMeta[];
  caveats: string[];
}
