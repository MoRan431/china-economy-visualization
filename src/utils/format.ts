export const formatCny100m = (value: number | undefined): string => {
  if (value === undefined || !Number.isFinite(value)) return '暂无数据';
  if (Math.abs(value) >= 10000) {
    return `${(value / 10000).toLocaleString('zh-CN', { maximumFractionDigits: 2 })} 万亿元`;
  }
  return `${value.toLocaleString('zh-CN', { maximumFractionDigits: 0 })} 亿元`;
};

