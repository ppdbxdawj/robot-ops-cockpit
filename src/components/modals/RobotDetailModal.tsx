import { useEffect, useMemo, useState } from 'react';
import { RobotDigitalTwin } from '../robot/RobotDigitalTwin';
import type { HealthLevel, Robot, RobotStatus, RobotSubsystemKey } from '../../types/dashboard';

const statusText: Record<RobotStatus, string> = {
  online: '在线待命',
  busy: '任务执行中',
  charging: '自动回充中',
  warning: '存在告警',
  offline: '离线',
};

const levelText: Record<HealthLevel, string> = {
  normal: '正常',
  warning: '波动',
  critical: '严重',
};

const hotspotClassByKey: Record<RobotSubsystemKey, string> = {
  lidar: 'part-hotspot--lidar',
  camera: 'part-hotspot--camera',
  imu: 'part-hotspot--imu',
  motor: 'part-hotspot--motor',
  battery: 'part-hotspot--battery',
  network: 'part-hotspot--network',
  compute: 'part-hotspot--compute',
};

type RobotDetailModalProps = {
  robot: Robot;
  onClose: () => void;
};

type TwinMode = 'webgl' | 'fallback';

export function RobotDetailModal({ robot, onClose }: RobotDetailModalProps) {
  const [twinMode, setTwinMode] = useState<TwinMode>('fallback');
  const subsystems = useMemo(() => robot.subsystems ?? [], [robot.subsystems]);
  const defaultSubsystemKey = useMemo(() => (
    subsystems.find((item) => item.level !== 'normal')?.key ?? subsystems[0]?.key
  ), [subsystems]);
  const [selectedSubsystemKey, setSelectedSubsystemKey] = useState<RobotSubsystemKey | undefined>(defaultSubsystemKey);

  useEffect(() => {
    setSelectedSubsystemKey(defaultSubsystemKey);
  }, [robot.id, defaultSubsystemKey]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const selectedSubsystem = useMemo(() => (
    subsystems.find((item) => item.key === selectedSubsystemKey) ?? subsystems[0]
  ), [selectedSubsystemKey, subsystems]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal-panel modal-panel--diagnostics" role="dialog" aria-modal="true" aria-labelledby="robot-detail-title" onMouseDown={(event) => event.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="关闭机器人本体诊断">×</button>
        <span className="modal-eyebrow">Robot Body Diagnostics</span>
        <h2 id="robot-detail-title">{robot.name}</h2>
        <div className="robot-modal-meta">
          <span className={`modal-status modal-status--${robot.status}`}>{statusText[robot.status]}</span>
          <span>{robot.model}</span>
          <span>{robot.area}</span>
          <span>{robot.firmware}</span>
          <span>{robot.mapVersion}</span>
        </div>

        <div className="robot-diagnostics">
          <div className="diagnostics-twin">
            <div className="diagnostics-twin__stage">
              <RobotDigitalTwin
                robot={robot}
                subsystems={subsystems}
                selectedSubsystemKey={selectedSubsystem?.key}
                onSubsystemSelect={setSelectedSubsystemKey}
                onRenderModeChange={setTwinMode}
              />
              {twinMode === 'fallback' ? (
                <div className="part-hotspots" aria-label="机器人部位热点">
                  {subsystems.map((item) => (
                    <button
                      type="button"
                      key={item.key}
                      className={`part-hotspot ${hotspotClassByKey[item.key]} part-hotspot--${item.level} ${item.key === selectedSubsystem?.key ? 'part-hotspot--selected' : ''}`}
                      aria-label={`查看${item.partLabel ?? item.name}诊断：${levelText[item.level]}`}
                      aria-pressed={item.key === selectedSubsystem?.key}
                      onClick={() => setSelectedSubsystemKey(item.key)}
                    >
                      <span>{item.name}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="diagnostics-score">
              <span>综合健康分</span>
              <strong>{robot.healthScore}</strong>
              <em>Active Faults: {robot.activeFaults?.length ? robot.activeFaults.join(' / ') : '无'}</em>
            </div>
          </div>

          <div className="subsystem-grid" aria-label="机器人本体子系统健康状态">
            {subsystems.map((item) => (
              <button
                type="button"
                className={`subsystem-card subsystem-card--${item.level} ${item.key === selectedSubsystem?.key ? 'subsystem-card--selected' : ''}`}
                key={item.key}
                aria-pressed={item.key === selectedSubsystem?.key}
                onClick={() => setSelectedSubsystemKey(item.key)}
              >
                <div>
                  <span>{item.name}</span>
                  <strong>{item.value}</strong>
                </div>
                <em>{levelText[item.level]} · {item.metric}</em>
                <p>{item.evidence}</p>
              </button>
            ))}
          </div>

          <div className={`part-detail-panel part-detail-panel--${selectedSubsystem?.level ?? 'normal'}`} aria-label="部件问题详情">
            <div className="part-detail-panel__header">
              <span>当前查看部件</span>
              <strong>{selectedSubsystem?.partLabel ?? selectedSubsystem?.name}</strong>
              <em>{selectedSubsystem ? `${levelText[selectedSubsystem.level]} · ${selectedSubsystem.value} · ${selectedSubsystem.metric}` : '暂无数据'}</em>
            </div>
            <div className="part-detail-panel__section">
              <span>诊断证据</span>
              <p>{selectedSubsystem?.evidence}</p>
            </div>
            <div className="part-detail-panel__section">
              <span>疑似原因</span>
              <p>{selectedSubsystem?.probableCause}</p>
            </div>
            <div className="part-detail-panel__section part-detail-panel__section--action">
              <span>建议动作</span>
              <p>{selectedSubsystem?.recommendation}</p>
            </div>
            <div className="part-detail-panel__section">
              <span>关联遥测</span>
              <div className="part-detail-panel__chips">
                {selectedSubsystem?.relatedTelemetry?.map((item) => (
                  <i className="part-chip" key={item}>{item}</i>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="telemetry-grid telemetry-grid--wide" aria-label="机器人遥测快照">
          {robot.telemetry?.map((metric) => (
            <article className={`telemetry-card telemetry-card--${metric.level}`} key={metric.label}>
              <span>{metric.label}</span>
              <strong>{metric.value}{metric.unit ? <small>{metric.unit}</small> : null}</strong>
              <em>{metric.trend}</em>
            </article>
          ))}
        </div>

        <div className="task-timeline" aria-label="当前任务状态时间线">
          <h3>任务过程追踪</h3>
          <div className="task-timeline__items">
            {robot.taskTimeline?.map((item) => (
              <div className={`timeline-item timeline-item--${item.level}`} key={`${item.time}-${item.stage}`}>
                <span>{item.time}</span>
                <strong>{item.stage}</strong>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="modal-note">
          应用侧不是直接替代底层算法，而是把感知、定位、导航、运动、电池和通信状态结构化，让研发、测试、运营能快速进入同一问题现场。
        </div>
      </section>
    </div>
  );
}
