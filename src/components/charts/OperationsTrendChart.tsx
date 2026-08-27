import ReactECharts from 'echarts-for-react';
import { chartColors, baseChartTextStyle, darkTooltip } from '../../styles/echartsTheme';
import type { OperationsTrendPoint } from '../../types/dashboard';

type OperationsTrendChartProps = {
  data: OperationsTrendPoint[];
};

export function OperationsTrendChart({ data }: OperationsTrendChartProps) {
  const option = {
    color: [chartColors.green, chartColors.red, chartColors.amber],
    tooltip: darkTooltip,
    legend: {
      top: 0,
      right: 0,
      textStyle: { ...baseChartTextStyle, fontSize: 11 },
    },
    grid: { left: 32, right: 12, top: 32, bottom: 22 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.map((item) => item.time),
      axisLine: { lineStyle: { color: chartColors.grid } },
      axisTick: { show: false },
      axisLabel: { color: chartColors.muted, fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: chartColors.grid } },
      axisLabel: { color: chartColors.muted, fontSize: 10 },
    },
    series: [
      { name: '任务完成', type: 'line', smooth: true, symbolSize: 5, areaStyle: { opacity: 0.12 }, data: data.map((item) => item.tasks) },
      { name: '告警数', type: 'line', smooth: true, symbolSize: 5, data: data.map((item) => item.alerts) },
      { name: '响应 min', type: 'line', smooth: true, symbolSize: 5, data: data.map((item) => item.response) },
    ],
  };

  return <ReactECharts option={option} className="chart chart--trend" />;
}
