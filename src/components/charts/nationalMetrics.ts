import { availableYears, nationalMetrics, valueFor } from '../../lib/data';
import type { MetricKey } from '../../types';

export const nationalYears = availableYears(nationalMetrics, 'gdp_current_cny_billion');

export function metricSeries(metric: MetricKey) {
  return nationalYears.map((year) => valueFor(nationalMetrics, year, metric));
}
