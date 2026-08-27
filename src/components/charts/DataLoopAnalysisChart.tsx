import ReactECharts from 'echarts-for-react';
import { chartColors, darkTooltip } from '../../styles/echartsTheme';
import type { NameValue, RegressionTestStatus, SampleLibraryStatus, WorkOrderStatus } from '../../types/dashboard';

type DataLoopAnalysisChartProps = {
  problems: NameValue[];
  pipeline: NameValue[];
  samples: SampleLibraryStatus;
  workOrders: WorkOrderStatus;
  regression: RegressionTestStatus;
};

export function DataLoopAnalysisChart({ problems, pipeline, samples, workOrders, regression }: DataLoopAnalysisChartProps) {
  const option = {
    color: [chartColors.cyan],
    tooltip: darkTooltip,
    grid: { left: 82, right: 18, top: 12, bottom: 14 },
    xAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: chartColors.grid } },
      axisLabel: { color: chartColors.muted, fontSize: 10 },
    },
    yAxis: {
      type: 'category',
      data: problems.map((item) => item.name).reverse(),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#cfeaff', fontSize: 11 },
    },
    series: [
      {
        name: '问题次数',
        type: 'bar',
        barWidth: 9,
        data: problems.map((item) => item.value).reverse(),
        itemStyle: {
          borderRadius: [0, 8, 8, 0],
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 1,
            y2: 0,
            colorStops: [
              { offset: 0, color: 'rgba(0, 234, 255, 0.25)' },
              { offset: 1, color: chartColors.cyan },
            ],
          },
        },
        label: { show: true, position: 'right', color: '#eaffff', fontSize: 10 },
      },
    ],
  };

  return (
    <div className="loop-analysis loop-analysis--toolchain">
      <div className="loop-pipeline" aria-label="数据闭环流程">
        {pipeline.map((item, index) => (
          <div className="loop-step" key={item.name}>
            <span>{String(index + 1).padStart(2, '0')}</span>
            <strong>{item.value}</strong>
            <em>{item.name}</em>
          </div>
        ))}
      </div>
      <ReactECharts option={option} className="chart chart--loop" />
      <div className="loop-toolchain" aria-label="样本库工单与回归测试状态">
        <article className="toolchain-card">
          <div><span>样本库</span><strong>{samples.total}</strong></div>
          <p>已标注 {samples.labeled} · 待复核 {samples.pendingReview}</p>
          <div className="mini-progress"><i style={{ width: `${Math.round((samples.labeled / samples.total) * 100)}%` }} /></div>
          <em>{samples.latestSample}</em>
        </article>
        <article className="toolchain-card toolchain-card--warning">
          <div><span>工单闭环</span><strong>{workOrders.open}</strong></div>
          <p>处理中 {workOrders.processing} · 已闭环 {workOrders.closed} · SLA 风险 {workOrders.slaRisk}</p>
          <div className="mini-progress mini-progress--warning"><i style={{ width: `${Math.round((workOrders.closed / (workOrders.open + workOrders.closed)) * 100)}%` }} /></div>
          <em>{workOrders.owner}</em>
        </article>
        <article className="toolchain-card toolchain-card--success">
          <div><span>回归测试</span><strong>{regression.passRate}%</strong></div>
          <p>{regression.suite} · 失败 {regression.failedCases} 例</p>
          <div className="mini-progress mini-progress--success"><i style={{ width: `${regression.passRate}%` }} /></div>
          <em>{regression.lastRun} · {regression.coverage}</em>
        </article>
      </div>
    </div>
  );
}
