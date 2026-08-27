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
} from '../data/mockDashboardData';
import type { AlertEvent, DashboardSnapshot, Robot, RobotSoftwareContext } from '../types/dashboard';

export const fallbackRobotSoftwareContext: RobotSoftwareContext = {
  runtime: ['ROS 2 runtime：topic / service / action / lifecycle / diagnostics', '导航、定位、任务状态通过 ROS 2 图汇聚到应用侧'],
  realtime: ['RTOS / micro-ROS：BMS、电机控制、传感器采样、watchdog、低延迟保护', 'MCU 侧只暴露稳定遥测和状态，不把实时控制逻辑放进大屏'],
  middleware: ['DDS / Zenoh / micro-ROS Agent / gateway：负责跨设备通信和边缘汇聚', '应用层只消费 gateway 后的 snapshot、事件和样本索引'],
  appLayer: ['Local server 模拟应用聚合层：dashboard snapshot、告警确认、调度建议、simulate tick', '真实接入时应新增 adapter，不让 React 组件直接依赖 ROS message shape'],
  uiLayer: ['React 大屏：运营态势、异常回放、本体诊断、样本 / 工单 / 回归状态', 'UI 只消费 view model，保持和底层机器人中间件解耦'],
};

function fallbackClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createFallbackSnapshot(): DashboardSnapshot {
  return {
    serverTime: new Date().toISOString(),
    robotSoftwareContext: fallbackRobotSoftwareContext,
    robots: fallbackClone(robots),
    kpiMetrics: fallbackClone(kpiMetrics),
    deviceOverview: fallbackClone(deviceOverview),
    taskStatistics: fallbackClone(taskStatistics),
    alerts: fallbackClone(alerts).map((alert) => ({ ...alert, acknowledged: false })),
    healthScore: fallbackClone(healthScore),
    dataLoopAnalysis: fallbackClone(dataLoopAnalysis),
    loopPipeline: fallbackClone(loopPipeline),
    sampleLibraryStatus: fallbackClone(sampleLibraryStatus),
    workOrderStatus: fallbackClone(workOrderStatus),
    regressionTestStatus: fallbackClone(regressionTestStatus),
    operationsTrend: fallbackClone(operationsTrend),
  };
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response.json() as Promise<T>;
}

export const dashboardService = {
  getDashboard() {
    return requestJson<DashboardSnapshot>('/api/dashboard');
  },
  acknowledgeAlert(id: string) {
    return requestJson<AlertEvent>(`/api/alerts/${encodeURIComponent(id)}/ack`, { method: 'POST' });
  },
  simulateTick() {
    return requestJson<DashboardSnapshot>('/api/simulate/tick', { method: 'POST' });
  },
  reset() {
    return requestJson<DashboardSnapshot>('/api/reset', { method: 'POST' });
  },
  async getDispatchAdvice(robotId: string) {
    const result = await requestJson<{ robotId: string; advice: string }>(`/api/robots/${encodeURIComponent(robotId)}/dispatch-advice`, { method: 'POST' });
    return result.advice;
  },
};

export function getFallbackDispatchAdvice(robot: Robot) {
  if (robot.status === 'offline') return '禁止调度，优先现场确认供电与网络。';
  if (robot.battery < 30) return '低电量，暂停新任务并优先回充。';
  if (robot.localization < 80) return '定位质量低，暂停高优先级任务并采集样本。';
  if (robot.status === 'charging') return '保持自动回充，观察充电曲线。';
  if (robot.status === 'online' && robot.healthScore > 88) return '健康分高，可进入可调度池。';
  if (robot.id.startsWith('T-')) return '测试机继续承接 nightly 回归样本。';
  return '可执行常规任务，持续观察遥测。';
}
