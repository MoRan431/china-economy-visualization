export const palette = {
  red: '#b42318',
  gold: '#c5892f',
  teal: '#0f766e',
  green: '#2f7d32',
  ink: '#18212f',
  muted: '#667085',
  line: '#e5e7eb',
  panel: '#ffffff',
  warm: '#fff8ed',
};

export const optionBase = {
  animation: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  animationDuration: 320,
  aria: { enabled: true },
  color: [palette.teal, palette.red, '#9a712f', '#54738d', '#706485'],
  tooltip: { confine: true },
  animationEasing: 'cubicOut',
  textStyle: {
    fontFamily:
      '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
    color: palette.ink,
  },
  grid: { left: 16, right: 22, top: 42, bottom: 42, containLabel: true },
};

export const chartStyle = { height: 'var(--chart-height)', width: '100%' };

