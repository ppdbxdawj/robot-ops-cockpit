export type RobotStatus = 'online' | 'busy' | 'charging' | 'warning' | 'offline';
export type HealthLevel = 'normal' | 'warning' | 'critical';
export type RobotSubsystemKey = 'lidar' | 'camera' | 'imu' | 'motor' | 'battery' | 'network' | 'compute';

export type RobotSubsystemHealth = {
  key: RobotSubsystemKey;
  name: string;
  value: string;
  level: HealthLevel;
  evidence: string;
  metric?: string;
  partLabel?: string;
  probableCause?: string;
  recommendation?: string;
  relatedTelemetry?: string[];
};

export type RobotTelemetryMetric = {
  label: string;
  value: string;
  unit?: string;
  trend: string;
  level: HealthLevel;
};

export type RobotTaskTimelineItem = {
  time: string;
  stage: string;
  level: HealthLevel;
  description: string;
};

export type Robot = {
  id: string;
  name: string;
  model: string;
  area: string;
  status: RobotStatus;
  battery: number;
  healthScore: number;
  task: string;
  position: {
    x: number;
    y: number;
  };
  mileageKm: number;
  runtimeHours: number;
  lastHeartbeat: string;
  velocity: string;
  localization: number;
  networkLatency: number;
  firmware?: string;
  mapVersion?: string;
  activeFaults?: string[];
  subsystems?: RobotSubsystemHealth[];
  telemetry?: RobotTelemetryMetric[];
  taskTimeline?: RobotTaskTimelineItem[];
};

export type AlertLevel = 'critical' | 'warning' | 'info';

export type AnomalyReplayEvent = {
  offset: string;
  source: string;
  title: string;
  description: string;
  level: AlertLevel;
};

export type TelemetryEvidence = {
  metric: string;
  current: string;
  baseline: string;
  interpretation: string;
  level: HealthLevel;
};

export type LinkedSample = {
  id: string;
  source: string;
  labels: string[];
  status: string;
};

export type LinkedWorkOrder = {
  id: string;
  owner: string;
  status: string;
  regressionSuite: string;
};

export type AlertEvent = {
  id: string;
  time: string;
  level: AlertLevel;
  robotId: string;
  robotName: string;
  area: string;
  title: string;
  description: string;
  diagnosis: string[];
  suggestion: string;
  replayTimeline?: AnomalyReplayEvent[];
  telemetryEvidence?: TelemetryEvidence[];
  linkedSample?: LinkedSample;
  linkedWorkOrder?: LinkedWorkOrder;
  regressionImpact?: string;
  acknowledged?: boolean;
  acknowledgedAt?: string;
};

export type KpiMetric = {
  label: string;
  value: string;
  unit?: string;
  trend: string;
  status: 'normal' | 'warning' | 'critical';
};

export type NameValue = {
  name: string;
  value: number;
};

export type TaskStatistic = {
  name: string;
  completed: number;
  running: number;
  failed: number;
};

export type HealthScore = {
  overall: number;
  battery: number;
  motion: number;
  sensor: number;
  network: number;
};

export type OperationsTrendPoint = {
  time: string;
  tasks: number;
  alerts: number;
  response: number;
};

export type SampleLibraryStatus = {
  total: number;
  labeled: number;
  pendingReview: number;
  latestSample: string;
};

export type WorkOrderStatus = {
  open: number;
  processing: number;
  closed: number;
  slaRisk: number;
  owner: string;
};

export type RegressionTestStatus = {
  suite: string;
  passRate: number;
  failedCases: number;
  lastRun: string;
  coverage: string;
};

export type RobotSoftwareContext = {
  runtime: string[];
  realtime: string[];
  middleware: string[];
  appLayer: string[];
  uiLayer: string[];
};

export type DashboardSnapshot = {
  serverTime: string;
  robotSoftwareContext: RobotSoftwareContext;
  robots: Robot[];
  kpiMetrics: KpiMetric[];
  deviceOverview: NameValue[];
  taskStatistics: TaskStatistic[];
  alerts: AlertEvent[];
  healthScore: HealthScore;
  dataLoopAnalysis: NameValue[];
  loopPipeline: NameValue[];
  sampleLibraryStatus: SampleLibraryStatus;
  workOrderStatus: WorkOrderStatus;
  regressionTestStatus: RegressionTestStatus;
  operationsTrend: OperationsTrendPoint[];
};
