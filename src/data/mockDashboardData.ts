import type {
  AlertEvent,
  HealthLevel,
  HealthScore,
  KpiMetric,
  NameValue,
  OperationsTrendPoint,
  RegressionTestStatus,
  Robot,
  RobotSubsystemHealth,
  RobotTaskTimelineItem,
  RobotTelemetryMetric,
  SampleLibraryStatus,
  TaskStatistic,
  WorkOrderStatus,
} from '../types/dashboard';

const levelText: Record<HealthLevel, string> = {
  normal: '正常',
  warning: '波动',
  critical: '严重',
};

function buildSubsystems(robot: Pick<Robot, 'battery' | 'localization' | 'networkLatency' | 'status'>): RobotSubsystemHealth[] {
  return [
    {
      key: 'lidar',
      name: 'LiDAR',
      value: robot.localization > 82 ? '稳定' : '特征稀疏',
      level: robot.localization > 82 ? 'normal' : 'warning',
      evidence: robot.localization > 82 ? '点云帧率 10Hz，遮挡率低' : 'A3 走廊反光面较多，点云匹配置信度下降',
      metric: `${Math.max(6, Math.round(robot.localization / 10))}Hz`,
      partLabel: '顶部激光雷达',
      probableCause: robot.localization > 82 ? '现场几何特征稳定，点云匹配质量正常。' : '玻璃墙、反光面或临时遮挡导致点云匹配特征不足。',
      recommendation: robot.localization > 82 ? '保持当前采样策略，定期校验点云质量。' : '检查 A3 通道反光/遮挡物，回传 LiDAR 点云片段并加入定位回归样本。',
      relatedTelemetry: ['定位置信度', '里程计漂移', '规划重试'],
    },
    {
      key: 'camera',
      name: 'Camera',
      value: robot.status === 'warning' ? '降帧' : '正常',
      level: robot.status === 'warning' ? 'warning' : 'normal',
      evidence: robot.status === 'warning' ? '曝光波动，关键帧质量低于基线' : 'RGB 图像稳定，关键帧可用',
      metric: robot.status === 'warning' ? '12FPS' : '24FPS',
      partLabel: '前向视觉相机',
      probableCause: robot.status === 'warning' ? '镜面反光、低照度或镜头轻微遮挡造成关键帧质量下降。' : '图像流稳定，曝光和帧率均处于正常区间。',
      recommendation: robot.status === 'warning' ? '检查镜头污渍和现场光照，截取异常前后关键帧用于视觉定位复盘。' : '保持当前相机标定和曝光策略。',
      relatedTelemetry: ['Camera FPS', '定位置信度', '规划重试'],
    },
    {
      key: 'imu',
      name: 'IMU',
      value: '稳定',
      level: 'normal',
      evidence: '姿态漂移低于阈值，未触发倾斜风险',
      metric: '0.04°/s',
      partLabel: 'IMU 姿态传感器',
      probableCause: '暂无明显姿态漂移或冲击震动。',
      recommendation: '保留 IMU 与轮速计融合状态，用于异常回放时判断是否发生打滑。',
      relatedTelemetry: ['里程计漂移', '当前速度'],
    },
    {
      key: 'motor',
      name: 'Motor',
      value: robot.status === 'offline' ? '未知' : '正常',
      level: robot.status === 'offline' ? 'critical' : 'normal',
      evidence: robot.status === 'offline' ? '离线前无最新电机电流数据' : '电机温度和电流处于安全区间',
      metric: robot.status === 'offline' ? '--' : '42℃',
      partLabel: '底盘电机 / 驱动轮',
      probableCause: robot.status === 'offline' ? '通信中断后无法确认电机状态，需现场排查底盘和供电。' : '轮组负载正常，未发现过热或堵转迹象。',
      recommendation: robot.status === 'offline' ? '现场检查轮组、电机线束和最后 10 分钟电流日志。' : '持续监控电机温度与电流尖峰。',
      relatedTelemetry: ['电机电流', '当前速度', '里程计漂移'],
    },
    {
      key: 'battery',
      name: 'Battery/BMS',
      value: robot.battery < 30 ? '低电量' : robot.battery < 55 ? '需关注' : '正常',
      level: robot.battery < 30 ? 'critical' : robot.battery < 55 ? 'warning' : 'normal',
      evidence: robot.battery < 30 ? '低于安全运营阈值，建议优先回充' : '放电曲线无明显异常',
      metric: `${robot.battery}%`,
      partLabel: '电池仓 / BMS',
      probableCause: robot.battery < 55 ? '任务耗时或回充路线绕行导致 SOC 进入策略关注区。' : '电池温度和放电曲线正常。',
      recommendation: robot.battery < 30 ? '暂停新任务并优先回充，检查充电桩连接状态。' : robot.battery < 55 ? '观察剩余续航与充电桩距离，必要时提前触发回充策略。' : '保持常规电池巡检。',
      relatedTelemetry: ['SOC', 'CPU 温度'],
    },
    {
      key: 'network',
      name: 'Network',
      value: robot.networkLatency > 200 ? '中断' : robot.networkLatency > 80 ? '抖动' : '稳定',
      level: robot.networkLatency > 200 ? 'critical' : robot.networkLatency > 80 ? 'warning' : 'normal',
      evidence: robot.networkLatency > 200 ? '心跳超时，疑似弱网或断电' : 'WebSocket 心跳正常',
      metric: `${robot.networkLatency}ms`,
      partLabel: '通信模组',
      probableCause: robot.networkLatency > 200 ? '弱网区域、设备断电或进程异常造成心跳中断。' : robot.networkLatency > 80 ? '区域网络覆盖边缘，状态回传存在轻微抖动。' : '通信链路稳定。',
      recommendation: robot.networkLatency > 200 ? '现场确认设备供电并补采离线前日志，检查 Wi-Fi/4G 覆盖。' : robot.networkLatency > 80 ? '关注该区域弱网热力，必要时调整任务路线。' : '保持心跳和丢包监控。',
      relatedTelemetry: ['丢包率', '通信延迟', '最后心跳'],
    },
    {
      key: 'compute',
      name: 'Compute',
      value: '正常',
      level: 'normal',
      evidence: 'CPU / 内存未达到限流阈值',
      metric: '64℃',
      partLabel: '计算单元',
      probableCause: '暂无进程负载或温度异常。',
      recommendation: '持续监控推理延迟、CPU 温度和导航进程重启次数。',
      relatedTelemetry: ['CPU 温度', '规划重试'],
    },
  ];
}

function buildTelemetry(robot: Pick<Robot, 'battery' | 'localization' | 'networkLatency' | 'status'>): RobotTelemetryMetric[] {
  const packetLoss = robot.networkLatency > 200 ? '100' : robot.networkLatency > 80 ? '4.8' : '0.6';
  return [
    { label: 'SOC', value: String(robot.battery), unit: '%', trend: robot.battery < 30 ? '低于回充阈值' : '电量策略正常', level: robot.battery < 30 ? 'critical' : robot.battery < 55 ? 'warning' : 'normal' },
    { label: '定位置信度', value: String(robot.localization), unit: '%', trend: robot.localization < 80 ? '低于 80% 告警线' : '高于任务阈值', level: robot.localization < 75 ? 'warning' : 'normal' },
    { label: '里程计漂移', value: robot.localization < 80 ? '0.38' : '0.11', unit: 'm', trend: robot.localization < 80 ? '较基线偏高' : '稳定', level: robot.localization < 80 ? 'warning' : 'normal' },
    { label: '电机电流', value: robot.status === 'offline' ? '--' : '3.2', unit: 'A', trend: robot.status === 'offline' ? '无最新数据' : '正常', level: robot.status === 'offline' ? 'critical' : 'normal' },
    { label: 'CPU 温度', value: robot.status === 'offline' ? '--' : '64', unit: '℃', trend: '低于 78℃ 限流线', level: robot.status === 'offline' ? 'critical' : 'normal' },
    { label: '丢包率', value: packetLoss, unit: '%', trend: robot.networkLatency > 80 ? '网络链路需关注' : '链路稳定', level: robot.networkLatency > 200 ? 'critical' : robot.networkLatency > 80 ? 'warning' : 'normal' },
    { label: '规划重试', value: robot.status === 'warning' ? '3' : '0', unit: '次', trend: robot.status === 'warning' ? '局部规划频繁重试' : '未触发重试', level: robot.status === 'warning' ? 'warning' : 'normal' },
  ];
}

function buildTimeline(robot: Pick<Robot, 'status' | 'area' | 'task'>): RobotTaskTimelineItem[] {
  if (robot.status === 'warning') {
    return [
      { time: '14:18', stage: '任务下发', level: 'normal', description: `${robot.task} 已分配，目标区域 ${robot.area}` },
      { time: '14:26', stage: '进入区域', level: 'normal', description: '到达 A3 走廊，开始低速巡检' },
      { time: '14:31', stage: '定位波动', level: 'warning', description: 'SLAM 置信度连续下降，触发重定位' },
      { time: '14:32', stage: '样本采集', level: 'warning', description: '自动截取相机、点云、局部代价地图 60 秒片段' },
    ];
  }
  if (robot.status === 'offline') {
    return [
      { time: '14:02', stage: '任务执行', level: 'normal', description: `在 ${robot.area} 执行安防巡检` },
      { time: '14:08', stage: '低电量', level: 'warning', description: 'SOC 低于 20%，建议返回充电桩' },
      { time: '14:12', stage: '心跳中断', level: 'critical', description: '连续心跳超时，任务状态未正常回传' },
    ];
  }
  return [
    { time: '14:10', stage: '任务调度', level: 'normal', description: `${robot.task} 进入执行队列` },
    { time: '14:16', stage: '路径规划', level: 'normal', description: '全局路径生成，局部避障策略正常' },
    { time: '14:24', stage: '运行中', level: 'normal', description: `当前位于 ${robot.area}，遥测数据稳定` },
  ];
}

const baseRobots: Robot[] = [
  { id: 'R-023', name: '巡检机器人 R-023', model: 'Patrol-X2', area: 'A3 消防通道', status: 'warning', battery: 62, healthScore: 78, task: '消防通道巡检', position: { x: 35, y: 31 }, mileageKm: 426.8, runtimeHours: 612, lastHeartbeat: '3 秒前', velocity: '0.8 m/s', localization: 73, networkLatency: 86, firmware: 'app-v1.8.2 / nav-v3.4.1', mapVersion: 'map-A3-2026.06.12', activeFaults: ['定位置信度下降', 'Camera FPS 降低'] },
  { id: 'R-041', name: '巡检机器人 R-041', model: 'Patrol-X2', area: 'B2 仓储区', status: 'busy', battery: 74, healthScore: 86, task: '仓储区安全巡检', position: { x: 58, y: 47 }, mileageKm: 318.5, runtimeHours: 489, lastHeartbeat: '1 秒前', velocity: '1.1 m/s', localization: 89, networkLatency: 42, firmware: 'app-v1.8.2 / nav-v3.4.1', mapVersion: 'map-B2-2026.06.10', activeFaults: [] },
  { id: 'W-214', name: '仓储机器人 W-214', model: 'Carry-Mini', area: '装配线 B3', status: 'online', battery: 81, healthScore: 91, task: '物料转运待命', position: { x: 68, y: 26 }, mileageKm: 538.2, runtimeHours: 820, lastHeartbeat: '2 秒前', velocity: '0 m/s', localization: 94, networkLatency: 38, firmware: 'app-v2.1.0 / carry-v1.9.4', mapVersion: 'map-B3-2026.06.08', activeFaults: [] },
  { id: 'D-031', name: '消杀机器人 D-031', model: 'Clean-D1', area: '能源站 A 区', status: 'charging', battery: 38, healthScore: 88, task: '自动回充', position: { x: 24, y: 66 }, mileageKm: 272.4, runtimeHours: 366, lastHeartbeat: '6 秒前', velocity: '0 m/s', localization: 92, networkLatency: 58, firmware: 'app-v1.6.8 / clean-v2.0.2', mapVersion: 'map-A-2026.06.01', activeFaults: ['电量低于策略阈值'] },
  { id: 'S-102', name: '安防机器人 S-102', model: 'Guard-S4', area: '地下通道 C2', status: 'offline', battery: 19, healthScore: 64, task: '通信恢复中', position: { x: 75, y: 72 }, mileageKm: 684.1, runtimeHours: 1042, lastHeartbeat: '7 分钟前', velocity: '未知', localization: 0, networkLatency: 999, firmware: 'app-v1.7.5 / guard-v3.1.0', mapVersion: 'map-C2-2026.05.30', activeFaults: ['心跳中断', '低电量风险'] },
  { id: 'T-006', name: '测试机器人 T-006', model: 'DevKit-NAV', area: '测试场 D1', status: 'busy', battery: 55, healthScore: 82, task: '导航回归测试', position: { x: 43, y: 78 }, mileageKm: 96.7, runtimeHours: 143, lastHeartbeat: '1 秒前', velocity: '0.6 m/s', localization: 84, networkLatency: 31, firmware: 'dev-v0.9.8 / nav-nightly', mapVersion: 'map-D1-2026.06.14', activeFaults: ['回归样本采集中'] },
];

export const robots: Robot[] = baseRobots.map((robot) => ({
  ...robot,
  subsystems: buildSubsystems(robot),
  telemetry: buildTelemetry(robot),
  taskTimeline: buildTimeline(robot),
}));

export const kpiMetrics: KpiMetric[] = [
  { label: '接入机器人', value: '128', unit: '台', trend: '较昨日 +8', status: 'normal' },
  { label: '在线率', value: '90.6', unit: '%', trend: '周环比 +2.1%', status: 'normal' },
  { label: '今日任务', value: '1,286', unit: '次', trend: '峰值 15:00', status: 'normal' },
  { label: '处理中告警', value: '23', unit: '起', trend: '严重 4 起', status: 'warning' },
  { label: '任务完成率', value: '91.2', unit: '%', trend: '异常中止 71 次', status: 'normal' },
  { label: '平均响应', value: '12.5', unit: 'min', trend: 'AI 定位缩短 18%', status: 'normal' },
];

export const deviceOverview: NameValue[] = [
  { name: '执行任务', value: 42 },
  { name: '空闲待命', value: 38 },
  { name: '充电中', value: 24 },
  { name: '告警', value: 12 },
  { name: '离线', value: 12 },
];

export const taskStatistics: TaskStatistic[] = [
  { name: '巡检', completed: 426, running: 18, failed: 21 },
  { name: '搬运', completed: 312, running: 11, failed: 14 },
  { name: '消杀', completed: 168, running: 5, failed: 8 },
  { name: '安防', completed: 187, running: 6, failed: 17 },
  { name: '测试', completed: 80, running: 2, failed: 11 },
];

export const alerts: AlertEvent[] = [
  {
    id: 'A-1001', time: '14:32:18', level: 'critical', robotId: 'R-023', robotName: '巡检机器人 R-023', area: 'A3 消防通道', title: '定位置信度下降', description: 'SLAM 定位质量降至 73%，连续 2 次重定位。',
    diagnosis: ['玻璃墙区域特征点不足，视觉定位质量波动', '通道临时堆放物导致局部地图与现场不一致', '机器人最近 30 秒速度下降，疑似局部避障频繁触发'],
    suggestion: '建议运营人员检查 A3 通道临时障碍物，并回传最近 60 秒相机关键帧用于算法复盘。',
    replayTimeline: [
      { offset: 'T-30s', source: 'Task', title: '正常巡检', description: '机器人进入 A3 通道，速度 0.9m/s，路径跟踪正常。', level: 'info' },
      { offset: 'T-12s', source: 'SLAM', title: '定位质量下降', description: '定位置信度从 88% 降至 76%，触发一次重定位。', level: 'warning' },
      { offset: 'T-06s', source: 'Perception', title: '动态障碍物出现', description: '相机检测到临时堆放物，局部代价地图膨胀。', level: 'warning' },
      { offset: 'T+00s', source: 'Alarm', title: '告警触发', description: '定位置信度 73%，连续 2 次重定位失败。', level: 'critical' },
      { offset: 'T+18s', source: 'Toolchain', title: '样本截取完成', description: '自动归档 camera/lidar/odom/costmap 数据包。', level: 'info' },
    ],
    telemetryEvidence: [
      { metric: '定位置信度', current: '73%', baseline: '≥ 85%', interpretation: '低于巡检任务稳定阈值', level: 'warning' },
      { metric: 'Camera FPS', current: '12FPS', baseline: '24FPS', interpretation: '疑似曝光或遮挡导致视觉质量下降', level: 'warning' },
      { metric: '局部规划重试', current: '3 次', baseline: '0-1 次', interpretation: '局部可通行空间不足', level: 'critical' },
      { metric: '网络延迟', current: '86ms', baseline: '< 80ms', interpretation: '轻微抖动，不是主因', level: 'warning' },
    ],
    linkedSample: { id: 'SMP-NAV-20260614-023', source: 'rosbag: camera/lidar/odom/costmap 60s', labels: ['定位波动', '动态障碍物', '窄通道'], status: '已入库 / 待复核' },
    linkedWorkOrder: { id: 'WO-20260614-1042', owner: '导航算法 / 运营联合', status: '处理中', regressionSuite: 'nightly_nav_regression' },
    regressionImpact: '新增 A3 玻璃墙 + 临时障碍物组合场景，覆盖局部重规划稳定性。',
  },
  {
    id: 'A-1002', time: '14:28:07', level: 'warning', robotId: 'R-041', robotName: '巡检机器人 R-041', area: 'B2 仓储区', title: '路径规划失败', description: '局部规划器连续 3 次无法生成可行轨迹。',
    diagnosis: ['动态障碍物占用主通道，局部代价地图膨胀区重叠', '任务目标点靠近货架边界，可通行宽度低于安全阈值', '历史数据显示该点位为高频失败区域'], suggestion: '建议临时调整任务目标点，并将该区域纳入地图更新和测试回归样本。',
    replayTimeline: [
      { offset: 'T-20s', source: 'Planner', title: '全局路径生成', description: '目标点靠近 B2 货架边界。', level: 'info' },
      { offset: 'T-08s', source: 'Costmap', title: '膨胀区重叠', description: '动态障碍物进入主通道，局部通道宽度不足。', level: 'warning' },
      { offset: 'T+00s', source: 'Planner', title: '规划失败', description: '局部规划器 3 次重试未生成可行轨迹。', level: 'warning' },
    ],
    telemetryEvidence: [
      { metric: '可通行宽度', current: '0.62m', baseline: '≥ 0.85m', interpretation: '低于安全通行阈值', level: 'critical' },
      { metric: '规划重试', current: '3 次', baseline: '0-1 次', interpretation: '局部路径不稳定', level: 'warning' },
      { metric: '定位置信度', current: '89%', baseline: '≥ 85%', interpretation: '定位不是主因', level: 'normal' },
    ],
    linkedSample: { id: 'SMP-PLAN-20260614-041', source: 'costmap/local_plan/scan 45s', labels: ['窄通道', '动态障碍物'], status: '已标注' },
    linkedWorkOrder: { id: 'WO-20260614-1037', owner: '导航算法', status: '待复现', regressionSuite: 'planner_obstacle_cases' },
    regressionImpact: '加入窄通道动态障碍物回归集，验证局部代价地图参数。',
  },
  {
    id: 'A-1003', time: '14:21:44', level: 'warning', robotId: 'D-031', robotName: '消杀机器人 D-031', area: '能源站 A 区', title: '电量低于回充阈值', description: '当前 SOC 38%，预计剩余续航 24 分钟。', diagnosis: ['上一任务耗时超出计划 18%', '回充路线存在绕行，预计到桩时间 6 分钟', '电池温度正常，暂无硬件异常迹象'], suggestion: '建议保持自动回充策略，并观察本轮充电曲线是否出现异常衰减。',
    replayTimeline: [{ offset: 'T-10m', source: 'Task', title: '任务超时', description: '消杀任务耗时超出计划 18%。', level: 'warning' }, { offset: 'T+00s', source: 'BMS', title: '回充策略触发', description: 'SOC 38%，自动返回 P1 充电桩。', level: 'warning' }],
    telemetryEvidence: [{ metric: 'SOC', current: '38%', baseline: '> 40%', interpretation: '进入回充策略区间', level: 'warning' }, { metric: '电池温度', current: '34℃', baseline: '< 45℃', interpretation: '硬件状态正常', level: 'normal' }],
    linkedSample: { id: 'SMP-BMS-20260614-031', source: 'battery/task_route 30min', labels: ['回充策略', '任务超时'], status: '自动归档' }, linkedWorkOrder: { id: 'WO-20260614-1029', owner: '运营策略', status: '观察中', regressionSuite: 'charge_policy_sim' }, regressionImpact: '用于充电策略仿真，验证任务超时后的返航阈值。',
  },
  {
    id: 'A-1004', time: '14:12:35', level: 'critical', robotId: 'S-102', robotName: '安防机器人 S-102', area: '地下通道 C2', title: '通信心跳中断', description: '超过 7 分钟未收到心跳数据。', diagnosis: ['地下通道 C2 网络覆盖弱，历史丢包率偏高', '机器人离线前电量为 19%，存在低电量关机风险', '最近一次任务未正常回传结束状态'], suggestion: '建议现场确认设备状态，同时补采离线前日志，分析网络链路与低电量策略。',
    replayTimeline: [{ offset: 'T-06m', source: 'Network', title: '丢包率升高', description: 'C2 区域丢包率超过 18%。', level: 'warning' }, { offset: 'T-02m', source: 'BMS', title: '低电量风险', description: 'SOC 降至 19%。', level: 'warning' }, { offset: 'T+00s', source: 'Heartbeat', title: '心跳中断', description: '连续心跳超时，任务状态未闭合。', level: 'critical' }],
    telemetryEvidence: [{ metric: '心跳间隔', current: '> 7min', baseline: '< 30s', interpretation: '通信链路中断', level: 'critical' }, { metric: 'SOC', current: '19%', baseline: '> 20%', interpretation: '存在低电量关机风险', level: 'critical' }],
    linkedSample: { id: 'SMP-NET-20260614-102', source: 'heartbeat/network/bms 10min', labels: ['弱网', '低电量'], status: '待补采现场日志' }, linkedWorkOrder: { id: 'WO-20260614-1016', owner: '现场运维', status: 'SLA 风险', regressionSuite: 'network_reconnect_cases' }, regressionImpact: '用于弱网重连和低电量保护策略回归。',
  },
  {
    id: 'A-1005', time: '13:58:12', level: 'info', robotId: 'T-006', robotName: '测试机器人 T-006', area: '测试场 D1', title: '导航回归样本已生成', description: '自动截取 42 秒异常片段并归档。', diagnosis: ['样本包含激光雷达、里程计、局部代价地图和任务状态', '异常标签已标注为「窄通道重规划」', '可用于下一轮导航算法回归测试'], suggestion: '建议研发侧在 nightly 回归中加入该样本，观察局部规划稳定性指标。',
    replayTimeline: [{ offset: 'T-42s', source: 'Test', title: '回归任务开始', description: '执行窄通道重规划测试。', level: 'info' }, { offset: 'T+00s', source: 'Toolchain', title: '样本归档', description: '自动生成测试样本并打标签。', level: 'info' }],
    telemetryEvidence: [{ metric: '样本完整度', current: '98%', baseline: '> 95%', interpretation: '可直接进入回归集', level: 'normal' }],
    linkedSample: { id: 'SMP-TEST-20260614-006', source: 'nav_regression_bundle 42s', labels: ['窄通道重规划'], status: '已入库' }, linkedWorkOrder: { id: 'WO-20260614-0998', owner: '算法测试', status: '已闭环', regressionSuite: 'nightly_nav_regression' }, regressionImpact: '已进入 nightly，作为局部规划稳定性基线样本。',
  },
];

export const healthScore: HealthScore = { overall: 86, battery: 92, motion: 88, sensor: 81, network: 93 };

export const dataLoopAnalysis: NameValue[] = [
  { name: '定位置信度低', value: 42 },
  { name: '动态障碍物阻塞', value: 36 },
  { name: '电量不足', value: 28 },
  { name: '地图版本不一致', value: 19 },
  { name: '通信延迟过高', value: 13 },
];

export const loopPipeline: NameValue[] = [
  { name: '异常事件', value: 326 },
  { name: '日志回传', value: 284 },
  { name: '样本标注', value: 173 },
  { name: '生成工单', value: 42 },
  { name: '回归测试', value: 18 },
  { name: '已闭环', value: 31 },
];

export const sampleLibraryStatus: SampleLibraryStatus = {
  total: 326,
  labeled: 173,
  pendingReview: 38,
  latestSample: 'SMP-NAV-20260614-023',
};

export const workOrderStatus: WorkOrderStatus = {
  open: 42,
  processing: 27,
  closed: 31,
  slaRisk: 4,
  owner: '导航算法 / 运营联合',
};

export const regressionTestStatus: RegressionTestStatus = {
  suite: 'nightly_nav_regression',
  passRate: 91.8,
  failedCases: 6,
  lastRun: '今日 05:30',
  coverage: '定位 / 规划 / 弱网 / 回充策略',
};

export const operationsTrend: OperationsTrendPoint[] = [
  { time: '00:00', tasks: 52, alerts: 4, response: 18 },
  { time: '03:00', tasks: 38, alerts: 3, response: 15 },
  { time: '06:00', tasks: 74, alerts: 6, response: 14 },
  { time: '09:00', tasks: 168, alerts: 11, response: 13 },
  { time: '12:00', tasks: 226, alerts: 17, response: 12 },
  { time: '15:00', tasks: 248, alerts: 23, response: 12.5 },
  { time: '18:00', tasks: 196, alerts: 14, response: 11 },
  { time: '21:00', tasks: 112, alerts: 8, response: 10 },
];

export { levelText };
