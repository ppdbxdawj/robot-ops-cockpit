import ReactECharts from 'echarts-for-react';
import { chartColors, baseChartTextStyle, darkTooltip } from '../../styles/echartsTheme';
import type { TaskStatistic } from '../../types/dashboard';

type TaskStatisticsChartProps = {
  data: TaskStatistic[];
};

export function TaskStatisticsChart({ data }: TaskStatisticsChartProps) {
  const option = {
    color: [chartColors.cyan, chartColors.amber, chartColors.red],
    tooltip: darkTooltip,
    legend: {
      top: 0,
      right: 0,
      textStyle: { ...baseChartTextStyle, fontSize: 12 },
    },
    grid: { left: 32, right: 12, top: 34, bottom: 24 },
    xAxis: {
      type: 'category',
      data: data.map((item) => item.name),
      axisLine: { lineStyle: { color: chartColors.grid } },
      axisTick: { show: false },
      axisLabel: { color: chartColors.muted, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: chartColors.grid } },
      axisLabel: { color: chartColors.muted, fontSize: 11 },
    },
    series: [
      { name: '已完成', type: 'bar', stack: 'total', barWidth: 12, data: data.map((item) => item.completed) },
      { name: '执行中', type: 'bar', stack: 'total', data: data.map((item) => item.running) },
      { name: '异常中止', type: 'bar', stack: 'total', data: data.map((item) => item.failed) },
    ],
  };

  return <ReactECharts option={option} className="chart chart--task" />;
}
