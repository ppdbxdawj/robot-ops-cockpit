import ReactECharts from 'echarts-for-react';
import { chartColors, baseChartTextStyle } from '../../styles/echartsTheme';
import type { HealthScore } from '../../types/dashboard';

type HealthScoreGaugeProps = {
  score: HealthScore;
};

export function HealthScoreGauge({ score }: HealthScoreGaugeProps) {
  const option = {
    series: [
      {
        type: 'gauge',
        radius: '82%',
        center: ['50%', '52%'],
        startAngle: 210,
        endAngle: -30,
        min: 0,
        max: 100,
        splitNumber: 5,
        axisLine: {
          lineStyle: {
            width: 10,
            color: [
              [0.6, chartColors.red],
              [0.8, chartColors.amber],
              [1, chartColors.cyan],
            ],
          },
        },
        pointer: { width: 4, itemStyle: { color: chartColors.cyan } },
        axisTick: { show: false },
        splitLine: { distance: -10, length: 9, lineStyle: { color: '#dff9ff', width: 1 } },
        axisLabel: { color: chartColors.muted, distance: 16, fontSize: 10 },
        detail: {
          valueAnimation: true,
          formatter: '{value}',
          color: '#eaffff',
          fontSize: 34,
          fontWeight: 700,
          fontFamily: baseChartTextStyle.fontFamily,
          offsetCenter: [0, '28%'],
        },
        title: { color: chartColors.muted, fontSize: 12, offsetCenter: [0, '58%'] },
        data: [{ value: score.overall, name: '综合健康分' }],
      },
    ],
  };

  const subs = [
    ['电池系统', score.battery],
    ['运动系统', score.motion],
    ['传感器', score.sensor],
    ['通信链路', score.network],
  ];

  return (
    <div className="health-score">
      <ReactECharts option={option} className="chart chart--gauge" />
      <div className="health-score__subs">
        {subs.map(([label, value]) => (
          <div className="health-sub" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <div className="health-sub__bar"><i style={{ width: `${value}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
