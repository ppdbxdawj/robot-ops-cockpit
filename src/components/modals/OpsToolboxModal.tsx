import { useEffect, useState } from 'react';
import type { AlertEvent, DashboardSnapshot, Robot } from '../../types/dashboard';

type OpsToolboxModalProps = {
  data: DashboardSnapshot;
  onClose: () => void;
  onSimulateTick: () => Promise<void>;
  onReset: () => Promise<void>;
  getDispatchAdvice: (robotId: string) => Promise<string>;
};

function getVersionRisk(robot: Robot) {
  if (robot.status === 'offline') return '离线设备版本与现场状态需补采确认。';
  if (robot.firmware?.includes('dev') || robot.firmware?.includes('nightly')) return '测试版本，不建议进入生产任务池。';
  if (robot.mapVersion?.includes('05.30')) return '地图版本偏旧，需对比最新建图数据。';
  if (robot.mapVersion?.includes('06.10') || robot.mapVersion?.includes('06.12')) return '地图较新，但需关注现场临时变化。';
  return '版本风险较低。';
}

function ReportSection({ alert }: { alert: AlertEvent }) {
  return (
    <section className="ops-section ops-section--wide">
      <div className="ops-section__header">
        <span>AI Recap</span>
        <h3>AI 异常复盘报告</h3>
      </div>
      <div className="ops-report">
        <div><span>事件</span><strong>{alert.robotName} · {alert.title}</strong></div>
        <div><span>时间 / 区域</span><strong>{alert.time} · {alert.area}</strong></div>
        <article>
          <span>现象</span>
          <p>{alert.description}</p>
        </article>
        <article>
          <span>证据</span>
          <ol>
            {alert.telemetryEvidence?.slice(0, 4).map((item) => (
              <li key={item.metric}>{item.metric}：{item.current}，基线 {item.baseline}，{item.interpretation}</li>
            ))}
          </ol>
        </article>
        <article>
          <span>可能原因</span>
          <ol>
            {alert.diagnosis.map((item) => <li key={item}>{item}</li>)}
          </ol>
        </article>
        <article>
          <span>处理建议</span>
          <p>{alert.suggestion}</p>
        </article>
        <div><span>样本 / 工单</span><strong>{alert.linkedSample?.id} / {alert.linkedWorkOrder?.id}</strong></div>
        <div><span>回归影响</span><strong>{alert.regressionImpact}</strong></div>
      </div>
    </section>
  );
}

export function OpsToolboxModal({ data, onClose, onSimulateTick, onReset, getDispatchAdvice }: OpsToolboxModalProps) {
  const {
    alerts,
    dataLoopAnalysis,
    loopPipeline,
    operationsTrend,
    regressionTestStatus,
    robots,
    sampleLibraryStatus,
    taskStatistics,
    workOrderStatus,
  } = data;
  const latestCriticalAlert = alerts.find((alert) => alert.level === 'critical') ?? alerts[0];
  const latestTrend = operationsTrend[operationsTrend.length - 1];
  const taskTotal = taskStatistics.reduce((sum, item) => sum + item.completed + item.running + item.failed, 0);
  const logs = alerts.flatMap((alert) =>
    (alert.replayTimeline ?? []).slice(0, 2).map((item) => ({
      id: `${alert.id}-${item.offset}`,
      time: alert.time,
      level: item.level,
      source: item.source,
      title: item.title,
      description: item.description,
    })),
  ).slice(0, 8);
  const [dispatchAdvice, setDispatchAdvice] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    Promise.all(robots.map(async (robot) => [robot.id, await getDispatchAdvice(robot.id)] as const))
      .then((entries) => {
        if (!cancelled) setDispatchAdvice(Object.fromEntries(entries));
      })
      .catch(() => {
        if (!cancelled) setDispatchAdvice({});
      });
    return () => {
      cancelled = true;
    };
  }, [getDispatchAdvice, robots]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal-panel modal-panel--ops-toolbox" role="dialog" aria-modal="true" aria-labelledby="ops-toolbox-title" onMouseDown={(event) => event.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="关闭运营工具箱">×</button>
        <span className="modal-eyebrow">RobotOps Toolkit</span>
        <h2 id="ops-toolbox-title">运营工具箱</h2>
        <div className="ops-toolbox-summary">
          <div><span>今日任务</span><strong>{taskTotal}</strong></div>
          <div><span>最新告警</span><strong>{latestCriticalAlert.title}</strong></div>
          <div><span>样本库</span><strong>{sampleLibraryStatus.total}</strong></div>
          <div><span>回归通过率</span><strong>{regressionTestStatus.passRate}%</strong></div>
          <button type="button" className="ops-toolbox-action" onClick={() => void onSimulateTick()}>模拟刷新</button>
          <button type="button" className="ops-toolbox-action" onClick={() => void onReset()}>重置数据</button>
        </div>

        <div className="ops-toolbox-grid">
          <section className="ops-section ops-section--wide">
            <div className="ops-section__header">
              <span>Architecture</span>
              <h3>项目架构说明</h3>
            </div>
            <div className="ops-architecture">
              {[
                ['接入层', '机器人遥测 / 任务状态 / 告警事件'],
                ['诊断层', '异常回放 / AI 归因 / 遥测证据'],
                ['闭环层', '样本库 / 工单 / 回归测试'],
                ['决策层', '调度策略 / 版本风险 / 关键日志'],
              ].map(([title, desc]) => (
                <article key={title}>
                  <strong>{title}</strong>
                  <p>{desc}</p>
                </article>
              ))}
            </div>
            <div className="ops-software-context" aria-label="机器人软件分层">
              {Object.entries(data.robotSoftwareContext).map(([layer, items]) => (
                <article key={layer}>
                  <strong>{layer}</strong>
                  {items.map((item) => <p key={item}>{item}</p>)}
                </article>
              ))}
            </div>
            <div className="ops-model-list" aria-label="核心领域模型">
              {['Robot', 'Task', 'Telemetry', 'Alert', 'Sample', 'WorkOrder', 'Regression'].map((item) => <span key={item}>{item}</span>)}
            </div>
            <div className="ops-pipeline">
              {loopPipeline.map((item, index) => (
                <div className="loop-step" key={item.name}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <strong>{item.value}</strong>
                  <em>{item.name}</em>
                </div>
              ))}
            </div>
          </section>

          <ReportSection alert={latestCriticalAlert} />

          <section className="ops-section">
            <div className="ops-section__header">
              <span>Dispatch</span>
              <h3>任务调度策略建议</h3>
            </div>
            <div className="ops-risk-list">
              {robots.map((robot) => (
                <article className={`ops-risk-card ops-risk-card--${robot.status === 'offline' ? 'critical' : robot.battery < 40 || robot.localization < 80 ? 'warning' : 'normal'}`} key={robot.id}>
                  <div><strong>{robot.id}</strong><span>{robot.status}</span></div>
                  <p>{dispatchAdvice[robot.id] ?? '调度建议生成中...'}</p>
                  <em>{robot.task} · 电量 {robot.battery}% · 定位 {robot.localization}%</em>
                </article>
              ))}
            </div>
          </section>

          <section className="ops-section">
            <div className="ops-section__header">
              <span>Release Risk</span>
              <h3>版本风险分析</h3>
            </div>
            <div className="ops-risk-list">
              {robots.map((robot) => (
                <article className={`ops-risk-card ${robot.firmware?.includes('dev') || robot.status === 'offline' ? 'ops-risk-card--warning' : ''}`} key={`${robot.id}-version`}>
                  <div><strong>{robot.id}</strong><span>{robot.model}</span></div>
                  <p>{getVersionRisk(robot)}</p>
                  <em>{robot.firmware} · {robot.mapVersion}</em>
                </article>
              ))}
              <article className="ops-risk-card ops-risk-card--normal">
                <div><strong>{regressionTestStatus.suite}</strong><span>{regressionTestStatus.passRate}%</span></div>
                <p>最近运行 {regressionTestStatus.lastRun}，失败 {regressionTestStatus.failedCases} 例。</p>
                <em>{regressionTestStatus.coverage}</em>
              </article>
            </div>
          </section>

          <section className="ops-section ops-section--wide">
            <div className="ops-section__header">
              <span>Key Logs</span>
              <h3>关键日志片段</h3>
            </div>
            <div className="ops-log-list">
              {logs.map((log) => (
                <article className={`ops-log-item ops-log-item--${log.level}`} key={log.id}>
                  <span>[{log.time}]</span>
                  <strong>{log.source} · {log.title}</strong>
                  <p>{log.description}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="ops-section">
            <div className="ops-section__header">
              <span>Toolchain</span>
              <h3>闭环工具链状态</h3>
            </div>
            <div className="loop-toolchain ops-loop-toolchain">
              <article className="toolchain-card">
                <div><span>样本库</span><strong>{sampleLibraryStatus.total}</strong></div>
                <p>已标注 {sampleLibraryStatus.labeled} · 待复核 {sampleLibraryStatus.pendingReview}</p>
                <div className="mini-progress"><i style={{ width: `${Math.round((sampleLibraryStatus.labeled / sampleLibraryStatus.total) * 100)}%` }} /></div>
                <em>{sampleLibraryStatus.latestSample}</em>
              </article>
              <article className="toolchain-card toolchain-card--warning">
                <div><span>工单闭环</span><strong>{workOrderStatus.open}</strong></div>
                <p>处理中 {workOrderStatus.processing} · 已闭环 {workOrderStatus.closed} · SLA 风险 {workOrderStatus.slaRisk}</p>
                <div className="mini-progress mini-progress--warning"><i style={{ width: `${Math.round((workOrderStatus.closed / (workOrderStatus.open + workOrderStatus.closed)) * 100)}%` }} /></div>
                <em>{workOrderStatus.owner}</em>
              </article>
            </div>
          </section>

          <section className="ops-section">
            <div className="ops-section__header">
              <span>Root Cause</span>
              <h3>高频问题类型</h3>
            </div>
            <div className="ops-rootcause-list">
              {dataLoopAnalysis.map((item) => (
                <div key={item.name}>
                  <span>{item.name}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
            <div className="modal-note">当前工具箱为演示数据，用来说明机器人应用侧平台如何支撑研发、测试、运营协作。</div>
          </section>
        </div>
      </section>
    </div>
  );
}
