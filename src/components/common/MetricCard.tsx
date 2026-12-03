type MetricCardProps = {
  label: string;
  value: string;
  unit: string;
  hint: string;
};

export function MetricCard({ label, value, unit, hint }: MetricCardProps) {
  return (
    <div className="metricCard">
      <dt>{label}</dt>
      <dd>
        <strong>{value}</strong>
        <span>{unit}</span>
        <small>{hint}</small>
      </dd>
    </div>
  );
}
