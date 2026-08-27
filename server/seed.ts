import {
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
} from '../src/data/mockDashboardData';
import type { AlertEvent, DashboardSnapshot, Robot, RobotSoftwareContext } from './types';

export const robotSoftwareContext: RobotSoftwareContext = {
  runtime: ['ROS 2 runtime：topic / service / action / lifecycle / diagnostics', '导航、定位、任务状态通过 ROS 2 图汇聚到应用侧'],
  realtime: ['RTOS / micro-ROS：BMS、电机控制、传感器采样、watchdog、低延迟保护', 'MCU 侧只暴露稳定遥测和状态，不把实时控制逻辑放进大屏'],
  middleware: ['DDS / Zenoh / micro-ROS Agent / gateway：负责跨设备通信和边缘汇聚', '应用层只消费 gateway 后的 snapshot、事件和样本索引'],
  appLayer: ['Local server 模拟应用聚合层：dashboard snapshot、告警确认、调度建议、simulate tick', '真实接入时应新增 adapter，不让 React 组件直接依赖 ROS message shape'],
  uiLayer: ['React 大屏：运营态势、异常回放、本体诊断、样本 / 工单 / 回归状态', 'UI 只消费 view model，保持和底层机器人中间件解耦'],
};

export type ServerState = {
  tick: number;
  robots: Robot[];
  alerts: AlertEvent[];
  kpiMetrics: DashboardSnapshot['kpiMetrics'];
  deviceOverview: DashboardSnapshot['deviceOverview'];
  taskStatistics: DashboardSnapshot['taskStatistics'];
  healthScore: DashboardSnapshot['healthScore'];
  dataLoopAnalysis: DashboardSnapshot['dataLoopAnalysis'];
  loopPipeline: DashboardSnapshot['loopPipeline'];
  sampleLibraryStatus: DashboardSnapshot['sampleLibraryStatus'];
  workOrderStatus: DashboardSnapshot['workOrderStatus'];
  regressionTestStatus: DashboardSnapshot['regressionTestStatus'];
  operationsTrend: DashboardSnapshot['operationsTrend'];
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createInitialState(): ServerState {
  return {
    tick: 0,
    robots: clone(robots),
    alerts: clone(alerts).map((alert) => ({ ...alert, acknowledged: false })),
    kpiMetrics: clone(kpiMetrics),
    deviceOverview: clone(deviceOverview),
    taskStatistics: clone(taskStatistics),
    healthScore: clone(healthScore),
    dataLoopAnalysis: clone(dataLoopAnalysis),
    loopPipeline: clone(loopPipeline),
    sampleLibraryStatus: clone(sampleLibraryStatus),
    workOrderStatus: clone(workOrderStatus),
    regressionTestStatus: clone(regressionTestStatus),
    operationsTrend: clone(operationsTrend),
  };
}

export function buildDashboardSnapshot(state: ServerState): DashboardSnapshot {
  return {
    serverTime: new Date().toISOString(),
    robotSoftwareContext,
    robots: state.robots,
    kpiMetrics: state.kpiMetrics,
    deviceOverview: state.deviceOverview,
    taskStatistics: state.taskStatistics,
    alerts: state.alerts,
    healthScore: state.healthScore,
    dataLoopAnalysis: state.dataLoopAnalysis,
    loopPipeline: state.loopPipeline,
    sampleLibraryStatus: state.sampleLibraryStatus,
    workOrderStatus: state.workOrderStatus,
    regressionTestStatus: state.regressionTestStatus,
    operationsTrend: state.operationsTrend,
  };
}

export function getDispatchAdvice(robot: Robot) {
  if (robot.status === 'offline') return '禁止调度，优先现场确认供电与网络。';
  if (robot.battery < 30) return '低电量，暂停新任务并优先回充。';
  if (robot.localization < 80) return '定位质量低，暂停高优先级任务并采集样本。';
  if (robot.status === 'charging') return '保持自动回充，观察充电曲线。';
  if (robot.status === 'online' && robot.healthScore > 88) return '健康分高，可进入可调度池。';
  if (robot.id.startsWith('T-')) return '测试机继续承接 nightly 回归样本。';
  return '可执行常规任务，持续观察遥测。';
}

export function simulateTick(state: ServerState) {
  state.tick += 1;
  const robot = state.robots[state.tick % state.robots.length];
  if (robot) {
    robot.battery = Math.max(12, robot.battery - (state.tick % 3 + 1));
    robot.lastHeartbeat = `${Math.max(1, state.tick % 9)} 秒前`;
    robot.networkLatency = Math.min(999, robot.networkLatency + (state.tick % 2 === 0 ? 6 : -3));
    if (robot.battery < 30 && robot.status !== 'offline') robot.status = 'charging';
    robot.telemetry = robot.telemetry?.map((metric) => (
      metric.label === 'SOC' ? { ...metric, value: String(robot.battery), level: robot.battery < 30 ? 'critical' : robot.battery < 55 ? 'warning' : 'normal' } : metric
    ));
  }

  const taskMetric = state.kpiMetrics.find((metric) => metric.label === '今日任务');
  if (taskMetric) {
    const numeric = Number(taskMetric.value.replace(/,/g, '')) || 0;
    taskMetric.value = (numeric + 3).toLocaleString('en-US');
    taskMetric.trend = `模拟刷新 +${state.tick * 3}`;
  }

  const lastTrend = state.operationsTrend[state.operationsTrend.length - 1];
  if (lastTrend) {
    state.operationsTrend[state.operationsTrend.length - 1] = {
      ...lastTrend,
      tasks: lastTrend.tasks + 3,
      alerts: lastTrend.alerts + (state.tick % 2),
      response: Number(Math.max(8, lastTrend.response - 0.1).toFixed(1)),
    };
  }
}
