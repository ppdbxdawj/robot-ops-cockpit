import { RealtimeAlerts } from '../alerts/RealtimeAlerts';
import { DataLoopAnalysisChart } from '../charts/DataLoopAnalysisChart';
import { DeviceOverviewChart } from '../charts/DeviceOverviewChart';
import { HealthScoreGauge } from '../charts/HealthScoreGauge';
import { OperationsTrendChart } from '../charts/OperationsTrendChart';
import { TaskStatisticsChart } from '../charts/TaskStatisticsChart';
import { GlobalKpiCards } from '../kpi/GlobalKpiCards';
import { RobotOperationMap } from '../map/RobotOperationMap';
import { HeaderBar } from './HeaderBar';
import { Panel } from './Panel';
import type { AlertEvent, DashboardSnapshot, Robot } from '../../types/dashboard';

type DashboardShellProps = {
  data: DashboardSnapshot;
  source: 'server' | 'fallback';
  loading: boolean;
  error?: string;
  onRobotClick: (robot: Robot) => void;
  onAlertClick: (alert: AlertEvent) => void;
  onAcknowledgeAlert: (id: string) => Promise<void>;
  onOpsToolboxClick: () => void;
  onSimulateTick: () => Promise<void>;
};

export function DashboardShell({ data, source, loading, error, onRobotClick, onAlertClick, onAcknowledgeAlert, onOpsToolboxClick, onSimulateTick }: DashboardShellProps) {
  const {
    alerts,
    dataLoopAnalysis,
    deviceOverview,
    healthScore,
    kpiMetrics,
    loopPipeline,
    operationsTrend,
    regressionTestStatus,
    robots,
    sampleLibraryStatus,
    taskStatistics,
    workOrderStatus,
  } = data;

  return (
    <main className="dashboard-shell">
      <div className="dashboard-shell__glow dashboard-shell__glow--left" />
      <div className="dashboard-shell__glow dashboard-shell__glow--right" />
      <HeaderBar source={source} loading={loading} error={error} onOpsToolboxClick={onOpsToolboxClick} onSimulateTick={onSimulateTick} />

      <div className="dashboard-grid">
        <div className="dashboard-column dashboard-column--left">
          <Panel title="核心运营指标" subtitle="Fleet KPI">
            <GlobalKpiCards metrics={kpiMetrics} />
          </Panel>
          <Panel title="机器人状态分布" subtitle="Device Overview">
            <DeviceOverviewChart data={deviceOverview} />
          </Panel>
          <Panel title="今日任务执行" subtitle="Task Flow">
            <TaskStatisticsChart data={taskStatistics} />
          </Panel>
        </div>

        <div className="dashboard-column dashboard-column--center">
          <Panel title="机器人运行态势" subtitle="Real-time Operation Map" className="panel--map">
            <RobotOperationMap robots={robots} onRobotClick={onRobotClick} />
          </Panel>
          <Panel title="数据闭环与问题分析" subtitle="Problem Loop & Root Cause">
            <DataLoopAnalysisChart
              problems={dataLoopAnalysis}
              pipeline={loopPipeline}
              samples={sampleLibraryStatus}
              workOrders={workOrderStatus}
              regression={regressionTestStatus}
            />
          </Panel>
        </div>

        <div className="dashboard-column dashboard-column--right">
          <Panel title="机器人健康评分" subtitle="Health Score">
            <HealthScoreGauge score={healthScore} />
          </Panel>
          <Panel title="实时告警中心" subtitle="Realtime Alerts" className="panel--alerts">
            <RealtimeAlerts alerts={alerts} onAlertClick={onAlertClick} onAcknowledgeAlert={onAcknowledgeAlert} />
          </Panel>
          <Panel title="运营效率趋势" subtitle="Operations Trend">
            <OperationsTrendChart data={operationsTrend} />
          </Panel>
        </div>
      </div>
    </main>
  );
}
