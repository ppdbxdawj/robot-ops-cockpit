export const chartColors = {
  cyan: '#00eaff',
  blue: '#2f7dff',
  green: '#20e3b2',
  amber: '#ffd166',
  red: '#ff4d6d',
  purple: '#9b5cff',
  muted: 'rgba(206, 234, 255, 0.62)',
  grid: 'rgba(79, 195, 247, 0.15)',
  panel: 'rgba(8, 28, 58, 0.88)',
};

export const baseChartTextStyle = {
  color: '#cfeaff',
  fontFamily: 'Rajdhani, DIN Alternate, PingFang SC, Microsoft YaHei, sans-serif',
};

export const darkTooltip = {
  trigger: 'axis' as const,
  backgroundColor: 'rgba(5, 18, 38, 0.94)',
  borderColor: 'rgba(0, 234, 255, 0.45)',
  textStyle: baseChartTextStyle,
};
