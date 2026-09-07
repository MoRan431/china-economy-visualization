import type { RegionMeta } from '../../types';
import { ChinaMapCanvas } from './ChinaMapCanvas';
import { ProvinceDetail } from './ProvinceDetail';

export { allMapYears, closestAvailableYear, provinceYears } from './mapMetrics';

export function ChinaInteractiveMap({
  year,
  selectedCode,
  onSelect,
}: {
  year: number;
  selectedCode: string;
  onSelect: (region: RegionMeta) => void;
}) {
  return (
    <div className="interactiveMapLayout">
      <ChinaMapCanvas year={year} selectedCode={selectedCode} onSelect={onSelect} />
      <ProvinceDetail selectedCode={selectedCode} year={year} />
    </div>
  );
}
