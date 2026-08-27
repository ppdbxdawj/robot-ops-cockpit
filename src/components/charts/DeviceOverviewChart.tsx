import ReactECharts from 'echarts-for-react';
import { chartColors, baseChartTextStyle } from '../../styles/echartsTheme';
import type { NameValue } from '../../types/dashboard';

type DeviceOverviewChartProps = {
  data: NameValue[];
};

export function DeviceOverviewChart({ data }: DeviceOverviewChartProps) {
  const option = {
    color: [chartColors.green, chartColors.cyan, chartColors.blue, chartColors.amber, chartColors.red],
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(5, 18, 38, 0.94)',
      borderColor: chartColors.cyan,
      textStyle: baseChartTextStyle,
    },
    legend: {
      orient: 'vertical',
      right: 2,
      top: 'center',
      itemWidth: 9,
      itemHeight: 9,
      textStyle: { ...baseChartTextStyle, fontSize: 12 },
    },
    series: [
      {
        name: '设备状态',
        type: 'pie',
        radius: ['48%', '72%'],
        center: ['36%', '52%'],
        avoidLabelOverlap: true,
        label: {
          show: true,
          formatter: '{d}%',
          color: '#e8f7ff',
          fontSize: 11,
        },
        labelLine: { length: 8, length2: 4 },
        data,
      },
    ],
  };

  return <ReactECharts option={option} className="chart chart--device" />;
}
