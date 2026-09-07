import { motion } from 'framer-motion';

export function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <motion.article className="metricCard" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </motion.article>
  );
}

