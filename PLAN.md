# RobotOps Cockpit Plan

这是一份新的实现计划，用来从空项目生成一个本地可运行的机器人运营管控大屏 Demo。项目包含 Vite React 前端和 lightweight local server；server 读取本地 seed 数据并提供 API，前端通过 service / hook 获取数据，同时保留 fallback，保证 server 不启动时页面不白屏。

## Goal / Done Definition

生成一个机器人运营管控大屏 Demo，项目名为 `robot-ops-cockpit`。它展示机器人 fleet 的运行态势、任务指标、实时告警、机器人本体诊断、异常回放、样本 / 工单 / 回归测试状态。

完成标准：
- 打开页面后看到一个深色科技风大屏，顶部标题是“机器人综合运营管控大数据平台”。
- 页面分为左 / 中 / 右三栏：左侧运营指标，中间机器人地图和问题分析，右侧健康评分、告警和趋势。
- 本地 server 启动时，前端数据来自 `/api/dashboard`。
- server 停止或请求失败时，前端使用 fallback 数据展示，并显示数据来源状态。
- 点击地图机器人，打开机器人本体诊断弹窗。
- 点击告警，打开异常回放与 AI 诊断弹窗。
- 点击顶部“运营工具箱”，打开工具箱弹窗。
- 告警确认和模拟 tick 至少能造成一个可见状态变化。
- `npm run build` 通过。

## Non-goals / Scope Boundaries

本项目是本地可运行 Demo，不是生产系统。

本次不做：
- 不接远端真实后端；服务端只做本地 lightweight server。
- 不做登录、权限、多租户、审计。
- 不做数据库；server 只使用内存状态，重启后从 seed 恢复。
- 不直接接 ROS 2 graph、DDS、Zenoh、micro-ROS Agent 或真实 RTOS 设备；本地 server 只模拟这些上游系统汇总后的应用侧数据。
- 不做真实机器人遥测接入。
- 不做真实 AI 调用；AI 诊断使用 seed / server 生成的演示结论。
- 不做真实工单系统接入；只模拟工单状态和样本状态。
- 不做部署、容器化、CI。
- 不做完整测试框架；只保留 build 和手工验证路径。
- 不做移动端适配。
- 不做多页面后台。

业务数据以 server seed 为主。前端 fallback 数据只用于 server 不可用时的降级展示，不作为主要数据源。server 提供 dashboard snapshot、机器人详情、告警详情、告警确认、调度建议和模拟 tick；不接数据库、不接外部服务、不引入鉴权。页面文案和数据要看起来像真实机器人运营平台，但功能边界保持在本地演示。

## Tech Stack

使用 React + TypeScript + Vite 生成单页应用，配一个本地 Node server。

依赖要求：
- React / ReactDOM：页面渲染。
- Vite：开发和构建。
- TypeScript：类型约束。
- ECharts + echarts-for-react：图表。
- Three.js + @react-three/fiber：机器人数字孪生。
- 原生 CSS：大屏视觉，不引入 UI 组件库。
- Node.js local server：使用 Node.js 内置 `http` 实现，用 `tsx` 运行 TypeScript server。
- `concurrently`：用于一条命令同时启动 server 和 Vite。

server 默认监听 `http://localhost:3001`。`vite.config.ts` 必须把 `/api` proxy 到 `http://localhost:3001`。前端 fetch 只能使用相对路径 `/api/...`，不要写死完整远端地址。

`package.json` 需要包含：
- `dev`: `vite --host 0.0.0.0`
- `server`: `tsx server/index.ts`
- `dev:all`: `concurrently "npm run server" "npm run dev"`
- `build`: `tsc -b && vite build`
- `preview`: `vite preview --host 0.0.0.0`

## Product Concept

产品主题是“机器人综合运营管控大数据平台”。页面要表达的不只是机器人监控，还要体现研发、测试、产品 / 运营之间如何处理机器人异常。

技术语境按 2026 年机器人软件实践设计：新项目默认面向 ROS 2，而不是 ROS 1；底层控制可能来自 RTOS / micro-ROS 设备，高层应用侧看到的是 ROS 2 / DDS / 网关整理后的任务、状态、诊断、样本和回归信息。本系统不直接接这些底层总线，但页面和数据模型要能解释这些来源。

核心故事：
```text
机器人运行状态
  → 告警事件
  → 异常前后回放
  → 遥测证据
  → 可能原因和建议动作
  → 异常样本
  → 工单
  → 回归测试
```

页面里的数据围绕几个典型场景设计：
- 定位置信度下降。
- 路径规划失败。
- 电量低于回充阈值。
- 通信心跳中断。
- 导航回归样本生成。

## Information Architecture

页面由一个主大屏和三个弹窗组成。

```text
App
  ├─ useDashboardData
  ├─ DashboardShell
  │   ├─ HeaderBar
  │   ├─ GlobalKpiCards
  │   ├─ DeviceOverviewChart
  │   ├─ TaskStatisticsChart
  │   ├─ RobotOperationMap
  │   ├─ DataLoopAnalysisChart
  │   ├─ HealthScoreGauge
  │   ├─ RealtimeAlerts
  │   └─ OperationsTrendChart
  ├─ RobotDetailModal
  │   └─ RobotDigitalTwin
  ├─ AiDiagnosisModal
  └─ OpsToolboxModal
```

数据流：
```text
server/seed.ts
  → server/index.ts APIs
  → src/services/dashboardService.ts
  → src/hooks/useDashboardData.ts
  → App
  → DashboardShell / modals / charts
```

fallback 流程：
```text
/api/dashboard 请求失败
  → useDashboardData 使用 src/data/mockDashboardData.ts
  → source = 'fallback'
  → UI 显示 fallback 状态
```

顶层 `App` 只管理弹窗交互状态和 dashboard hook 返回的数据：
- `selectedRobot`
- `selectedAlert`
- `isOpsToolboxOpen`
- `data / loading / error / source`

## Robot Software Context

这套 Demo 的应用侧数据按现代机器人软件分层来组织，方便后续接真实系统时有清晰边界。

建议映射：
- Robot OS layer：ROS 2 节点、topic、service、action、lifecycle、diagnostics 负责运行时通信和状态发布。
- Realtime / embedded layer：RTOS / MCU / micro-ROS 侧负责电机、电池、传感器采样、底盘控制和低延迟保护。
- Middleware / bridge layer：DDS / Zenoh / micro-ROS Agent / 网关把 robot-side 数据汇聚到应用侧。
- App server layer：本项目的 local server 模拟这个应用侧聚合层，输出 dashboard snapshot、机器人详情、告警详情、调度建议和状态变化。
- UI layer：React 大屏只消费 app server 的 view model，不直接理解底层 DDS topic 或 RTOS task。

数据模型中要体现这些来源：
- `firmware`：应用版本、导航版本、底盘 / 清洁 / 安防模块版本。
- `mapVersion`：地图版本，方便定位、导航、回归测试关联。
- `subsystems`：LiDAR、Camera、IMU、Motor、Battery/BMS、Network、Compute。
- `telemetry`：SOC、定位置信度、里程计漂移、电机电流、CPU 温度、丢包率、规划重试。
- `taskTimeline` / `replayTimeline`：用于把 ROS 2 task、SLAM、planner、costmap、heartbeat、BMS 等事件串成可读复盘。
- `linkedSample`：可以理解为 rosbag / sensor bundle / regression bundle 的应用侧索引。
- `linkedWorkOrder` 和 `regressionImpact`：用于把现场问题落到研发、测试和产品协作。

本 Demo 不直接接 ROS 2 graph，但 API 命名和数据字段要为真实接入留余地。后续如果接真实系统，应该新增 adapter，把 ROS 2 diagnostics / bag metadata / robot state 转换成当前 `DashboardSnapshot`，不要让 React 组件直接依赖 ROS message shape。

## Local Server Plan

生成一个极简本地 server，让 Demo 数据通过 HTTP 提供，并支持少量可见状态变化。

server 约束：
- 用 Node.js 内置 HTTP 实现即可；如果使用 TypeScript，可以用 `tsx` 跑 `server/index.ts`。
- 数据存在内存里，启动时从 seed 数据初始化。
- 不接数据库。
- 不做登录鉴权。
- 不调用真实 AI。
- 不连接真实机器人。
- 不写复杂队列。
- 服务重启后状态恢复为 seed 数据。
- 返回 JSON 时统一带 `Content-Type: application/json; charset=utf-8`。
- 不支持的路由返回 404 JSON，不返回空白。
- 服务端错误返回 500 JSON，并带简单 `message`。

建议文件：
```text
server/index.ts
server/seed.ts
server/types.ts
src/services/dashboardService.ts
src/hooks/useDashboardData.ts
```

接口：
```text
GET  /api/health
GET  /api/robot-software-context
GET  /api/dashboard
GET  /api/robots
GET  /api/robots/:id
GET  /api/alerts
GET  /api/alerts/:id
POST /api/alerts/:id/ack
POST /api/robots/:id/dispatch-advice
POST /api/simulate/tick
POST /api/reset
```

接口行为：
- `/api/health` 返回 `{ ok: true, service: "robot-ops-cockpit-local" }`。
- `/api/robot-software-context` 返回演示系统的机器人软件分层说明，例如 ROS 2、RTOS / micro-ROS、middleware bridge、app server、UI layer。这个接口用于工具箱说明，不代表真实接入。
- `/api/dashboard` 返回当前大屏所需全部 snapshot：KPI、机器人、告警、图表、样本库、工单、回归测试、趋势，以及 `serverTime`。
- `/api/robots` 返回机器人列表。
- `/api/robots/:id` 返回单个机器人详情；不存在时返回 404。
- `/api/alerts` 返回告警列表。
- `/api/alerts/:id` 返回单个告警详情；不存在时返回 404。
- `/api/alerts/:id/ack` 把告警标记为已确认，返回更新后的 alert；不存在时返回 404。重复确认要幂等：返回 200 和已有 acknowledged alert，不重复修改 `acknowledgedAt`。
- `/api/robots/:id/dispatch-advice` 根据机器人状态返回调度建议，逻辑和工具箱里的本地规则一致。前端通过 `dashboardService.getDispatchAdvice(robotId)` 使用它，不在 UI 里另写一套来源。
- `/api/simulate/tick` 按固定规则改变部分机器人电量、心跳、任务状态、KPI 或趋势数据，用于演示“数据在变”。返回更新后的 dashboard snapshot。
- `/api/reset` 把内存状态恢复到 seed 数据，方便反复演示。

Dashboard response 形状：
```ts
type RobotSoftwareContext = {
  runtime: string[];
  realtime: string[];
  middleware: string[];
  appLayer: string[];
  uiLayer: string[];
};

type DashboardSnapshot = {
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
```

告警确认字段：
```ts
type AlertAckState = {
  acknowledged: boolean;
  acknowledgedAt?: string;
};
```

`AlertEvent` 增加可选字段：
```ts
acknowledged?: boolean;
acknowledgedAt?: string;
```

模拟 tick 规则：
- 每次 tick 至少改变一个机器人 `battery`、`lastHeartbeat` 或 `networkLatency`。
- 如果电量低于阈值，可以把状态变成 `charging` 或产生 warning 文案。
- 可以追加一个新的 `operationsTrend` 点，或者更新最后一个趋势点。
- 不要随机到不可复现；优先用计数器做固定变化，方便演示和调试。

前端接入方式：
- `src/services/dashboardService.ts` 负责所有 fetch。
- `src/hooks/useDashboardData.ts` 负责加载态、错误态、刷新和 fallback。
- 默认优先请求 `/api/dashboard`。
- 请求失败时 fallback 到 `mockDashboardData.ts`，但要在 console 或 UI 中明确可见，不要静默吞掉。
- server 模式下，ack / tick / reset 调 API 后刷新或局部更新本地 state。
- fallback 模式下，或 mutation 请求失败时，hook 在本地 React state 上应用 deterministic reducer：ack 更新对应 alert，tick 固定更新电量 / 心跳 / 趋势，reset 恢复 fallback 初始数据，并保持 `source = 'fallback'`。
- 组件仍然只接收 view model，不直接写 fetch。
- `DashboardShell` 接收 `data` 和事件 handler，不直接 import mock。

最小 hook 形状：
```ts
type DashboardDataState = {
  data: DashboardSnapshot;
  loading: boolean;
  error?: string;
  source: 'server' | 'fallback';
  refresh: () => Promise<void>;
  acknowledgeAlert: (id: string) => Promise<void>;
  simulateTick: () => Promise<void>;
  reset: () => Promise<void>;
  getDispatchAdvice: (robotId: string) => Promise<string>;
};
```

验收：
- 本地 server 启动后，前端数据来自 `/api/dashboard`。
- 停掉 server 后，前端仍能用 fallback 展示。
- 点击确认告警后，对应告警状态能变化。
- 调用 `/api/simulate/tick` 后，至少一个 KPI、机器人电量或趋势点发生变化。
- 调用 `/api/reset` 后，数据恢复到初始 seed。

## Data Model Plan

先定义前端展示所需类型，再写 seed / fallback 数据。类型放在 `src/types/dashboard.ts`，server 侧可以复用这些类型，或在 `server/types.ts` 定义同构结构。

核心类型：
- `RobotStatus`：`online`、`busy`、`charging`、`warning`、`offline`。
- `HealthLevel`：`normal`、`warning`、`critical`。
- `RobotSubsystemKey`：`lidar`、`camera`、`imu`、`motor`、`battery`、`network`、`compute`。
- `RobotSubsystemHealth`：机器人部件诊断信息。
- `RobotTelemetryMetric`：遥测指标卡。
- `RobotTaskTimelineItem`：任务过程时间线。
- `Robot`：机器人实体。
- `AlertEvent`：告警事件，额外支持 `acknowledged?` 和 `acknowledgedAt?`。
- `AnomalyReplayEvent`：异常回放时间线事件。
- `TelemetryEvidence`：遥测证据对比。
- `LinkedSample`：异常样本。
- `LinkedWorkOrder`：关联工单。
- `KpiMetric`：顶部或左侧 KPI。
- `NameValue`：图表通用 name/value 数据。
- `TaskStatistic`：任务统计。
- `HealthScore`：健康评分。
- `OperationsTrendPoint`：趋势点。
- `SampleLibraryStatus`：样本库状态。
- `WorkOrderStatus`：工单状态。
- `RegressionTestStatus`：回归测试状态。
- `RobotSoftwareContext`：ROS 2 / RTOS / middleware / app layer 的演示分层说明。
- `DashboardSnapshot`：dashboard API 返回的完整快照。

`Robot` 展示字段：
- 编号、名称、型号、区域、状态。
- 电量、健康分、当前任务。
- 地图坐标。
- 里程、运行时长、最后心跳、速度。
- 定位质量、网络延迟。
- 固件版本、地图版本。
- 活跃故障。
- 部件诊断、遥测、任务时间线。

`AlertEvent` 展示字段：
- 时间、等级、机器人、区域、标题、描述。
- 可能原因数组。
- 建议动作。
- 异常回放时间线。
- 遥测证据。
- 关联样本。
- 关联工单。
- 对回归测试的影响说明。
- 确认状态。

## Seed And Fallback Data Plan

在 `server/seed.ts` 里构造 server seed。前端 `src/data/mockDashboardData.ts` 保留同语义 fallback 数据。两份数据可以共享同一份基础对象，也可以复制，但字段和业务含义要一致。

至少 6 台机器人：
- `R-023`：巡检机器人，A3 消防通道，告警状态，定位置信度下降。
- `R-041`：巡检机器人，B2 仓储区，任务中。
- `W-214`：仓储机器人，装配线 B3，在线待命。
- `D-031`：消杀机器人，能源站 A 区，自动回充。
- `S-102`：安防机器人，地下通道 C2，离线，低电量和心跳中断。
- `T-006`：测试机器人，测试场 D1，导航回归测试。

派生函数：
- `buildSubsystems(robot)`：根据电量、定位、网络、状态生成部件诊断。
- `buildTelemetry(robot)`：生成 SOC、定位置信度、里程计漂移、电机电流、CPU 温度、丢包率、规划重试等遥测。
- `buildTimeline(robot)`：根据状态生成任务过程追踪。
- `buildDashboardSnapshot(state)`：把 server 内存状态聚合成 dashboard response。

导出 / 返回这些数据：
- `robotSoftwareContext`
- `robots`
- `kpiMetrics`
- `deviceOverview`
- `taskStatistics`
- `alerts`
- `healthScore`
- `dataLoopAnalysis`
- `loopPipeline`
- `sampleLibraryStatus`
- `workOrderStatus`
- `regressionTestStatus`
- `operationsTrend`

机器人软件上下文字段要覆盖：
- ROS 2 runtime：topic、service、action、lifecycle、diagnostics。
- RTOS / micro-ROS：BMS、电机控制、传感器采样、watchdog、低延迟保护。
- Middleware bridge：DDS / Zenoh / micro-ROS Agent / gateway。
- App layer：snapshot 聚合、告警归因、样本索引、工单和回归状态。
- UI layer：大屏、诊断弹窗、工具箱。

告警数据至少 5 条：
- 定位置信度下降。
- 路径规划失败。
- 电量低于回充阈值。
- 通信心跳中断。
- 导航回归样本已生成。

每条告警必须包含：异常前后回放、遥测证据、样本、工单、回归影响。这样弹窗不会空。

## Data Completeness Rules

seed / fallback 数据不能写成占位符，也不要使用 lorem ipsum。每个模块都要有能支撑页面的中文业务文案。

KPI 至少包含 6 个指标：
- 接入机器人。
- 在线率。
- 今日任务。
- 处理中告警。
- 任务完成率。
- 平均响应。

机器人状态分布至少包含：
- 执行任务。
- 空闲待命。
- 充电中。
- 告警。
- 离线。

任务统计至少覆盖：
- 巡检。
- 搬运。
- 消杀。
- 安防。
- 测试。

告警数据每条必须有：
- 稳定的 `id`。
- `time`。
- `level`。
- `robotId` / `robotName`。
- `area`。
- `title`。
- `description`。
- `diagnosis` 数组。
- `suggestion`。
- `replayTimeline`。
- `telemetryEvidence`。
- `linkedSample`。
- `linkedWorkOrder`。
- `regressionImpact`。
- `acknowledged`。

数据处理步骤固定包含：
```text
异常事件 → 日志回传 → 样本标注 → 生成工单 → 回归测试 → 已闭环
```

样本和工单 ID 要像真实系统生成的编号，例如：
- `SMP-NAV-20260614-023`
- `WO-20260614-1042`

版本和地图字段要像机器人平台真实字段，例如：
- `app-v1.8.2 / nav-v3.4.1`
- `map-A3-2026.06.12`

## Visual Direction

整体视觉按“大屏驾驶舱”生成，不做普通后台表格页。

视觉基调：
- 背景是深蓝黑，不是纯黑。
- 页面有径向青色 / 蓝色 / 紫色光斑。
- 背景叠加细网格和轻微扫描线，营造监控中心感。
- 主色使用 cyan、blue、green、amber、red、purple。
- 正常状态用绿色或青色，告警用琥珀色，严重用红色，离线用灰暗红。
- 面板使用半透明深蓝底、青色边框、内发光、角标装饰。
- 标题区使用科技感字体倾向，中文用系统中文字体兜底。
- 数字和状态值要比说明文字更醒目。

布局目标：
- 面向 1920x1080 一类大屏，最小宽度可以从 1280px 起。
- 页面高度占满 viewport，整体 `overflow: hidden`。
- 顶部标题栏约 82px。
- 主体三栏：左侧约 365px，中间自适应，右侧约 395px。
- 面板之间保持 14px 左右间距。
- 中间地图是视觉中心，面积要明显大于两侧图表。

交互视觉：
- hover 机器人 marker 时有追踪 / 发光感。
- 被选中的部件要有 halo 或高亮。
- modal backdrop 使用暗色半透明遮罩。
- 弹窗自身保持大屏风格，不要切换成普通白底表单风。

## State And Event Flow

顶层状态放在 `App`，数据请求放在 `useDashboardData`，不要引入全局状态库。

初始状态：
```text
selectedRobot = null
selectedAlert = null
isOpsToolboxOpen = false
source = 'server' | 'fallback'
```

事件流：
```text
页面启动
  → useDashboardData 请求 /api/dashboard
  → 成功：source = 'server'
  → 失败：使用 fallback，source = 'fallback'

点击地图机器人
  → setSelectedRobot(robot)
  → 渲染 RobotDetailModal

关闭机器人详情
  → setSelectedRobot(null)

点击告警
  → setSelectedAlert(alert)
  → 渲染 AiDiagnosisModal

点击确认告警
  → acknowledgeAlert(alert.id)
  → server 更新 acknowledged
  → refresh dashboard 或局部更新 alert

点击模拟 tick
  → simulateTick()
  → server 更新内存状态
  → 前端刷新 dashboard

点击 reset
  → reset()
  → server 恢复 seed
  → 前端刷新 dashboard

关闭 AI 诊断
  → setSelectedAlert(null)

点击运营工具箱
  → setOpsToolboxOpen(true)
  → 渲染 OpsToolboxModal

关闭运营工具箱
  → setOpsToolboxOpen(false)
```

弹窗关闭方式统一：
- 点击右上角关闭按钮。
- 按 Escape。
- 点击 backdrop。
- 点击弹窗内容本身不关闭。

机器人地图内部维护 `trackedRobot`，初始取机器人列表第一项。hover / focus / click marker 都要更新 `trackedRobot`。

机器人详情内部维护 `selectedSubsystemKey`，默认选第一个非 normal 部件；如果没有异常部件，则选第一个部件。切换机器人时要重新计算默认选中部件。

## Component Contracts

组件生成时按这些输入输出设计，避免组件直接互相偷状态。

`DashboardShell`
- props: `data: DashboardSnapshot`、`source`、`onRobotClick(robot)`、`onAlertClick(alert)`、`onOpsToolboxClick()`、`onAcknowledgeAlert(id)`、`onSimulateTick()`。
- 负责把 `data` 分发给面板组件。
- 不直接 import fallback mock。
- 不维护弹窗状态。
- 如果 `source` 是 `fallback`，在 header 或角落显示“本地 fallback 数据”。

`Panel`
- props: `title`、`subtitle?`、`className?`、`children`。
- 只负责统一面板壳，不写业务逻辑。

`HeaderBar`
- props: `onOpsToolboxClick()`、`source?`、`onSimulateTick?()`。
- 内部维护当前时间，每秒刷新。
- 点击工具箱按钮时调用 `onOpsToolboxClick`。
- 如果传入 `onSimulateTick`，可以展示一个小的“模拟刷新”入口。

`GlobalKpiCards`
- props: `metrics: KpiMetric[]`。
- 按 `status` 显示 normal / warning / critical 样式。

`RobotOperationMap`
- props: `robots: Robot[]`、`onRobotClick(robot)`。
- 内部维护当前追踪机器人。
- hover / focus 更新追踪；click 更新追踪并打开详情。

`RealtimeAlerts`
- props: `alerts: AlertEvent[]`、`onAlertClick(alert)`、`onAcknowledgeAlert(id)`。
- 展示告警列表、点击事件和确认操作。
- 如果 `alert.acknowledged` 为 true，显示“已确认”状态。

`RobotDetailModal`
- props: `robot: Robot`、`onClose()`。
- 内部维护当前选中的 subsystem。
- 使用 `RobotDigitalTwin` 展示 3D / fallback。

`RobotDigitalTwin`
- props: `robot`、`subsystems`、`selectedSubsystemKey?`、`onSubsystemSelect(key)`、`onRenderModeChange?(mode)`。
- mode 只有 `webgl` 和 `fallback`。
- WebGL 可用时渲染 Canvas；不可用时让父组件展示 HTML hotspot。

`AiDiagnosisModal`
- props: `alert: AlertEvent`、`onClose()`、`onAcknowledgeAlert(id)`。
- 展示异常回放、证据、样本、工单、回归影响、原因和建议。
- 如果告警未确认，提供确认入口；确认后显示确认时间。

`OpsToolboxModal`
- props: `data: DashboardSnapshot`、`onClose()`、`onSimulateTick()`、`onReset()`、`getDispatchAdvice(robotId)`。
- 使用传入的 dashboard data 生成工具箱演示内容。
- 不直接读取 fallback mock。
- 通过 `getDispatchAdvice(robotId)` 获取调度建议，不在 UI 里另写一套调度建议规则。
- 提供“模拟刷新一次”和 reset 入口。

图表组件：
- 只接收 props。
- 不直接 import fallback mock。
- 不直接 fetch。
- option 在组件内部根据 props 生成。

## Layout Plan

`DashboardShell` 负责搭页面骨架。

页面结构：
```text
main.dashboard-shell
  ├─ 背景 glow
  ├─ HeaderBar
  └─ dashboard-grid
      ├─ left column
      │   ├─ 核心运营指标
      │   ├─ 机器人状态分布
      │   └─ 今日任务执行
      ├─ center column
      │   ├─ 机器人运行态势
      │   └─ 数据处理与问题分析
      └─ right column
          ├─ 机器人健康评分
          ├─ 实时告警中心
          └─ 运营效率趋势
```

布局要求：
- 大屏全屏显示。
- 最小宽度偏大屏，约 1280px 起。
- 高度占满 viewport。
- 三栏固定比例：左窄、中间宽、右窄。
- 每块内容放进统一 `Panel`。

`Panel` 只做标题、subtitle、边框、header 和 body，不放业务逻辑。

## Header Plan

`HeaderBar` 显示：
- 英文 eyebrow：`RobotOps Data Cockpit`。
- 主标题：`机器人综合运营管控大数据平台`。
- 副标题：`连接研发 · 测试 · 运营 · 数据闭环`。
- 当前时间，每秒刷新。
- `演示数据` badge。
- 数据源 badge：server / fallback。
- `运营工具箱`按钮。
- “模拟刷新”按钮。
- 场景说明：`园区测试场 A / 在线监控`。

点击“运营工具箱”时调用 `onOpsToolboxClick`。

## KPI And Charts Plan

图表使用 `echarts-for-react`。公共颜色和 tooltip 放在 `src/styles/echartsTheme.ts`。

需要实现：
- `GlobalKpiCards`：展示 KPI 卡片，按状态显示颜色。
- `DeviceOverviewChart`：机器人状态分布，适合用环形图或饼图。
- `TaskStatisticsChart`：任务完成、运行、失败统计，适合堆叠柱状图。
- `HealthScoreGauge`：整体健康分和子项健康分，适合仪表盘 / 雷达感表达。
- `OperationsTrendChart`：任务数、告警数、平均响应趋势。
- `DataLoopAnalysisChart`：问题类型条形图 + 样本 / 工单 / 回归状态卡。

图表视觉要求：
- 深色背景适配。
- 青色、蓝色、绿色、琥珀色、红色作为主色。
- tooltip 用暗色半透明背景。
- 字体颜色和大屏统一。

## Robot Map Plan

`RobotOperationMap` 是中间主视觉。

需要包含：
- SVG 路径线，表现机器人运行路线。
- 风险热区：例如 A3 异常热区。
- 充电站：P1、P2。
- 园区区域块：能源站 A、仓储 B2、装配线 B3、地下通道 C2、测试场 D1。
- 调度中枢卡片：显示接入机器人数量。
- 多个机器人 marker，位置来自 `robot.position.x/y`。
- marker 样式按 `robot.status` 区分。
- 图例展示状态含义。
- 右侧当前追踪机器人卡片。

交互：
- hover / focus 某机器人时，更新当前追踪机器人。
- click 某机器人时，更新当前追踪机器人，并调用 `onRobotClick(robot)` 打开详情弹窗。

当前追踪卡片展示：
- 机器人 ID。
- 状态 / 区域。
- 当前任务。
- 电量。
- 定位质量。
- 通信延迟。
- LiDAR、Camera、Battery、Motor、Network 简要状态。

## Robot Detail Modal Plan

点击机器人后打开 `RobotDetailModal`。

弹窗展示：
- 机器人名称。
- 状态、型号、区域、固件版本、地图版本。
- 数字孪生区域。
- 综合健康分。
- Active Faults。
- 部件卡片列表。
- 当前选中部件的诊断详情。
- 遥测快照。
- 当前任务状态时间线。
- 一段说明文字，强调应用侧把感知、定位、导航、运动、电池、通信状态结构化。

交互：
- 默认选中第一个异常部件；没有异常则选第一个部件。
- 点击部件卡片切换当前部件。
- 按 Escape 关闭。
- 点击 backdrop 关闭。
- 点击弹窗内容不关闭。

部件详情展示：
- 当前查看部件。
- 状态等级和值。
- 诊断证据。
- 疑似原因。
- 建议动作。
- 关联遥测 chips。

## Robot Digital Twin Plan

`RobotDigitalTwin` 用 `@react-three/fiber` 生成一个可交互的机器人模型。

模型不需要真实工业模型，用基础几何体拼出机器人即可：
- 底盘。
- 轮子 / 电机。
- 主体计算单元。
- 电池条。
- 相机。
- LiDAR。
- 网络天线 / 通信部件。
- IMU / 姿态部件。

行为要求：
- 部件按健康等级显示颜色：正常绿色、波动黄色、严重红色。
- 当前选中部件有 halo 或发光效果。
- 鼠标点击部件可以选中对应 subsystem。
- 支持用户拖拽旋转。
- 用户没操作时有轻微自动摆动。
- 尊重 `prefers-reduced-motion`。
- 如果 WebGL 不可用，回退到 CSS / HTML hotspot 模式。
- 通过 `onRenderModeChange` 告诉父组件当前是 `webgl` 还是 `fallback`。

## Alert List Plan

`RealtimeAlerts` 展示实时告警中心。

每条告警展示：
- 时间。
- 等级。
- 确认状态。
- 标题。
- 机器人名称和区域。
- 描述。

交互：
- 点击告警调用 `onAlertClick(alert)`。
- 点击确认调用 `onAcknowledgeAlert(alert.id)`。
- 已确认告警不重复确认，或重复确认时保持幂等。

等级文案：
- `critical`：严重。
- `warning`：警告。
- `info`：提示。

## AI Diagnosis Modal Plan

点击告警后打开 `AiDiagnosisModal`。

弹窗标题：`异常回放与 AI 诊断`。

展示：
- 告警时间。
- 机器人。
- 区域。
- 事件。
- 确认状态。
- 告警描述。
- 异常前后回放时间线。
- 遥测证据对比。
- 异常样本。
- 关联工单。
- 回归影响。
- 可能原因列表。
- 建议处理。
- 底部说明：这条数据如何把告警转换成证据、样本、工单、回归测试。

交互：
- Escape 关闭。
- 点击 backdrop 关闭。
- 点击弹窗内容不关闭。
- 未确认告警可以在弹窗里确认。

## Ops Toolbox Modal Plan

点击 Header 的“运营工具箱”打开 `OpsToolboxModal`。

这个弹窗用于把 Demo 的产品故事讲清楚。它不是后台功能页，而是一个演示工具箱。

展示：
- 今日任务总数。
- 最新告警。
- 样本库总数。
- 回归通过率。
- 数据源状态。
- 机器人软件分层：ROS 2 runtime、RTOS / micro-ROS、DDS / Zenoh / gateway、app server、UI。
- 项目架构说明。
- 核心领域模型。
- 数据处理步骤。
- AI 异常复盘报告。
- 任务调度策略建议。
- 版本风险分析。
- 关键日志片段。
- 样本库 / 工单 / 回归测试状态。
- 高频问题类型。
- 模拟刷新按钮。
- reset 按钮。

架构说明四层：
- 接入层：机器人遥测 / 任务状态 / 告警事件。
- 诊断层：异常回放 / AI 归因 / 遥测证据。
- 数据沉淀层：样本库 / 工单 / 回归测试。
- 决策层：调度策略 / 版本风险 / 关键日志。

核心领域模型：
```text
Robot / Task / Telemetry / Alert / Sample / WorkOrder / Regression
```

调度策略建议由 server 的 `/api/robots/:id/dispatch-advice` 返回，规则和前端展示语义一致：
- 离线：禁止调度，优先现场确认供电与网络。
- 电量低：暂停新任务，优先回充。
- 定位低：暂停高优先级任务并采集样本。
- 充电中：保持自动回充，观察充电曲线。
- 健康分高：进入可调度池。
- 测试机：继续承接 nightly 回归样本。

版本风险也用简单规则推导：
- 离线设备需要补采确认。
- dev / nightly 固件不建议进生产任务池。
- 旧地图版本需要对比最新建图数据。
- 新地图仍关注现场临时变化。

## Styling Plan

样式主要写在 `src/styles/dashboard.css`，全局基础写在 `src/styles/global.css`。

视觉关键词：
- 深色背景。
- 青色 / 蓝色发光。
- 科技大屏边框。
- 面板卡片。
- 轻微雷达、网格、路径、光效。
- 状态颜色明确：正常、警告、严重、离线、已确认。

CSS 要覆盖：
- dashboard shell。
- header。
- data source badge。
- grid / columns。
- panel。
- KPI card。
- chart container。
- robot map。
- robot marker。
- robot twin card。
- alert item。
- acknowledged state。
- modal backdrop。
- modal panel。
- diagnosis layout。
- robot diagnostics。
- subsystem card。
- telemetry card。
- task timeline。
- ops toolbox。
- data loop cards。

页面按大屏设计，不优先考虑移动端。可以设置 `min-width: 1280px` 和 `height: 100vh`。

## Fallback And Accessibility Requirements

WebGL 不是强依赖。生成数字孪生时要先检测 WebGL：
- 可用时渲染 `Canvas`。
- 不可用时由 `RobotDigitalTwin` 通过 `onRenderModeChange('fallback')` 通知父组件。
- `RobotDetailModal` 负责渲染 HTML / CSS hotspot fallback。
- fallback 模式下仍然能点击 LiDAR、Camera、Battery、Motor、Network 等部件。

动效要考虑用户系统设置：
- 如果 `prefers-reduced-motion: reduce`，减少 idle 摆动和强动画。
- 常规状态下可以有轻微漂浮、脉冲和发光，但不要影响阅读。

弹窗可访问性：
- 使用 `role="dialog"`。
- 使用 `aria-modal="true"`。
- 标题用 `aria-labelledby` 关联。
- 关闭按钮要有 `aria-label`。
- Escape 可以关闭。
- 点击 backdrop 可以关闭。
- 点击弹窗内容不关闭。

图表和地图：
- 地图容器需要有 `aria-label`。
- 机器人 marker 用 button，不用纯 div。
- marker 的 `aria-label` 要包含机器人名称和状态。
- 告警项用 button，保证键盘可点击。
- 告警确认按钮要阻止冒泡，避免点击确认时同时打开详情。

错误处理：
- 数据为空时不能让页面崩溃。
- 可选字段如 `replayTimeline`、`telemetryEvidence`、`linkedSample`、`linkedWorkOrder` 要安全访问。
- server 请求失败不能白屏，需要 fallback 或显示错误状态。

## Code Generation Constraints

生成代码时遵守这些边界：
- 不引入 UI 组件库。
- 不引入路由。
- 不引入复杂全局状态库。
- 不把所有 JSX 堆进 `App.tsx`。
- 不在图表组件里直接 import fallback mock。
- 不在展示组件里直接 fetch；fetch 只放在 `dashboardService`。
- 不在组件里写真实网络地址。
- 不写 API key、token、cookie 或内部域名。
- 不使用 lorem ipsum 或无业务含义占位文案。
- 不生成空白弹窗；每个弹窗都要有足够演示内容。
- 不因为 WebGL 失败导致详情页白屏。
- 不把“AI 诊断”实现成真实 LLM 调用，只使用 seed 诊断结果。
- server 不使用数据库，不读取外部文件夹，不做远程请求。

## File Generation Steps

### Step: 初始化 Vite React TS 项目

生成基础文件：
```text
index.html
package.json
vite.config.ts
tsconfig.json
tsconfig.app.json
tsconfig.node.json
src/main.tsx
src/App.tsx
src/vite-env.d.ts
```

安装 React、Vite、TypeScript、ECharts、Three.js、React Three Fiber、`tsx`、`concurrently`。

### Step: 定义类型

创建：
```text
src/types/dashboard.ts
server/types.ts
```

先写完整类型，再写数据、server 和组件，避免组件里到处临时定义数据结构。

### Step: 写 seed / fallback 数据

创建：
```text
server/seed.ts
src/data/mockDashboardData.ts
```

写机器人、告警、KPI、图表、样本库、工单、回归测试、趋势数据。数据要能覆盖所有组件展示状态，不要让弹窗出现大面积空内容。server seed 和前端 fallback 保持同一套业务语义。

### Step: 写本地 server

创建：
```text
server/index.ts
```

实现 `/api/health`、`/api/robot-software-context`、`/api/dashboard`、`/api/robots`、`/api/robots/:id`、`/api/alerts`、`/api/alerts/:id`、`/api/alerts/:id/ack`、`/api/robots/:id/dispatch-advice`、`/api/simulate/tick`、`/api/reset`。server 默认监听 `3001`。

### Step: 写数据 service 和 hook

创建：
```text
src/services/dashboardService.ts
src/hooks/useDashboardData.ts
```

`dashboardService` 封装 `/api/dashboard`、`/api/alerts/:id/ack`、`/api/robots/:id/dispatch-advice`、`/api/simulate/tick`、`/api/reset`。`useDashboardData` 管理 loading、error、source、refresh、acknowledgeAlert、getDispatchAdvice、simulateTick、reset，并在 server 不可用或 mutation 失败时用本地 reducer fallback 到 `mockDashboardData.ts`。

### Step: 写布局组件

创建：
```text
src/components/layout/HeaderBar.tsx
src/components/layout/DashboardShell.tsx
src/components/layout/Panel.tsx
```

先把页面三栏和面板结构搭起来。

### Step: 写 KPI 和图表组件

创建：
```text
src/components/kpi/GlobalKpiCards.tsx
src/components/charts/DeviceOverviewChart.tsx
src/components/charts/TaskStatisticsChart.tsx
src/components/charts/HealthScoreGauge.tsx
src/components/charts/OperationsTrendChart.tsx
src/components/charts/DataLoopAnalysisChart.tsx
src/styles/echartsTheme.ts
```

图表组件只接收 props，不直接 import fallback mock。

### Step: 写机器人地图

创建：
```text
src/components/map/RobotOperationMap.tsx
```

实现空间态势、机器人 marker、追踪卡片和点击打开详情。

### Step: 写告警列表

创建：
```text
src/components/alerts/RealtimeAlerts.tsx
```

实现告警列表、点击事件、确认状态和确认操作。

### Step: 写机器人详情和数字孪生

创建：
```text
src/components/modals/RobotDetailModal.tsx
src/components/robot/RobotDigitalTwin.tsx
```

先保证详情弹窗信息完整，再加入 Three.js 模型和 fallback。

### Step: 写 AI 诊断弹窗

创建：
```text
src/components/modals/AiDiagnosisModal.tsx
```

展示异常回放、证据、样本、工单、回归影响、原因、建议和确认状态。

### Step: 写运营工具箱

创建：
```text
src/components/modals/OpsToolboxModal.tsx
```

把项目架构说明、复盘报告、调度建议、版本风险、工具链状态、模拟 tick 和 reset 入口放进去。

### Step: 写样式

创建：
```text
src/styles/global.css
src/styles/dashboard.css
```

样式一次性覆盖大屏、图表容器、地图、弹窗、诊断、工具箱、数据源 badge 和告警确认状态。

### Step: 接入 App 状态

在 `src/App.tsx` 中：
- 使用 `useDashboardData()` 获取 `data`、`source`、`loading`、`error`、`refresh`、`acknowledgeAlert`、`getDispatchAdvice`、`simulateTick`、`reset`。
- 引入 `DashboardShell`。
- 维护 `selectedRobot`。
- 维护 `selectedAlert`。
- 维护 `isOpsToolboxOpen`。
- 把 `data`、`source`、`acknowledgeAlert`、`getDispatchAdvice`、`simulateTick`、`reset` 传给需要的组件。
- 根据状态渲染三个弹窗。

## Files Expected to Exist

| File | Purpose |
|---|---|
| `package.json` | 项目依赖和脚本 |
| `vite.config.ts` | Vite React 配置，必须把 `/api` proxy 到 `http://localhost:3001` |
| `server/index.ts` | 本地 API server，包含 robot software context endpoint |
| `server/seed.ts` | 本地 server seed 数据 |
| `server/types.ts` | 本地 server 类型 |
| `src/main.tsx` | React 入口 |
| `src/App.tsx` | 顶层状态和弹窗组合 |
| `src/types/dashboard.ts` | 展示层领域类型 |
| `src/data/mockDashboardData.ts` | 前端 fallback 数据和派生诊断数据 |
| `src/services/dashboardService.ts` | server / fallback 数据入口 |
| `src/hooks/useDashboardData.ts` | dashboard 加载、错误、fallback 和状态更新 |
| `src/components/layout/DashboardShell.tsx` | 大屏布局 |
| `src/components/layout/HeaderBar.tsx` | 顶部标题栏 |
| `src/components/layout/Panel.tsx` | 通用面板 |
| `src/components/kpi/GlobalKpiCards.tsx` | KPI 卡片 |
| `src/components/charts/*.tsx` | 图表组件 |
| `src/components/map/RobotOperationMap.tsx` | 机器人空间态势图 |
| `src/components/alerts/RealtimeAlerts.tsx` | 告警列表 |
| `src/components/modals/RobotDetailModal.tsx` | 机器人诊断弹窗 |
| `src/components/modals/AiDiagnosisModal.tsx` | AI 诊断弹窗 |
| `src/components/modals/OpsToolboxModal.tsx` | 运营工具箱弹窗 |
| `src/components/robot/RobotDigitalTwin.tsx` | 3D 数字孪生 |
| `src/styles/echartsTheme.ts` | 图表主题 |
| `src/styles/global.css` | 全局基础样式 |
| `src/styles/dashboard.css` | 大屏主样式 |

## Verification Plan

生成完成后运行：
```bash
npm run build
```

需要通过 TypeScript build 和 Vite build。

server 验证：
```bash
npm run server
curl http://localhost:3001/api/health
curl http://localhost:3001/api/dashboard
curl -X POST http://localhost:3001/api/simulate/tick
curl -X POST http://localhost:3001/api/reset
```

server 默认端口固定为 3001，前端 dev proxy 和文档保持一致。

人工验证路径：
- 启动：`npm run server` 和 `npm run dev`，或运行 `npm run dev:all`。
- 打开首页，确认三栏大屏渲染。
- 确认数据源显示为 server。
- 看顶部标题、时间和“运营工具箱”按钮。
- 看 KPI、状态分布、任务统计、地图、问题分析、健康评分、告警、趋势是否都有内容。
- hover 地图机器人，确认当前追踪卡片变化。
- 点击机器人，确认机器人详情弹窗打开。
- 在详情弹窗里点击不同部件，确认诊断详情变化。
- 点击告警，确认异常回放与 AI 诊断弹窗打开。
- 点击确认告警，确认状态变成已确认。
- 点击模拟 tick，确认至少一个数据变化。
- 点击运营工具箱，确认工具箱弹窗打开。
- 对三个弹窗分别测试 Escape 和点击背景关闭。
- 停掉 server，刷新页面，确认 fallback 数据展示且不白屏。
- 打开浏览器 console，确认没有运行时错误。

## Acceptance Checklist

交付时检查：
- 页面不是空壳，每个面板都有数据。
- server API 能返回完整 dashboard snapshot。
- 前端优先使用 server 数据。
- server 不可用时 fallback 生效。
- 机器人地图可以交互。
- 机器人详情不是简单列表，要有本体部件诊断。
- 告警弹窗要包含异常回放、证据、原因、建议、样本、工单、回归影响和确认状态。
- 工具箱要能解释项目架构和运营策略。
- 模拟 tick 能造成可见变化。
- reset 能恢复 seed。
- WebGL 不可用时不能白屏。
- `npm run build` 通过。
- 没有远端真实后端依赖；本地 server 不依赖外部系统。
- 没有把 API key、token 或外部服务配置写进项目。

## Risks / Edge Cases

server 和前端类型可能漂移。处理方式：优先复用类型，或者在 `server/types.ts` 和 `src/types/dashboard.ts` 保持同名同结构，并减少重复转换。

server 不可用时容易白屏。处理方式：`useDashboardData` 必须有 fallback 数据，并暴露 `source`。

告警确认可能和当前选中弹窗状态不同步。处理方式：ack 后刷新 dashboard，并同步更新 `selectedAlert` 对应对象。

模拟 tick 如果纯随机，演示不稳定。处理方式：用计数器做固定变化。

Three.js 可能导致 bundle 偏大。Demo 阶段可以接受 build warning；如果后续要优化，再把数字孪生按需加载。

## Notes For The Generator

写代码时保持组件职责清楚：图表组件只负责画图，数据集中放在 seed / fallback 和 server 内存状态里，顶层 App 只管弹窗状态和把 hook 返回的 actions 传下去。

不要为了 Demo 引入复杂状态库。本地 server + `useDashboardData` 足够。

不要把所有 JSX 堆在 `App.tsx`。大屏、图表、地图、告警、弹窗和 3D 模型都要拆组件。

不要把 Three.js 写成必须成功渲染；需要 WebGL 检测和 fallback。

不要写真实 AI 诊断调用。AI 诊断结果使用 seed / server 返回的演示文案即可。
