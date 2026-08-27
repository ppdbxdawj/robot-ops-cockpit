import { useState } from 'react';
import type { Robot, RobotStatus } from '../../types/dashboard';

type RobotOperationMapProps = {
  robots: Robot[];
  onRobotClick: (robot: Robot) => void;
};

const statusText: Record<RobotStatus, string> = {
  online: '在线',
  busy: '任务中',
  charging: '充电中',
  warning: '告警',
  offline: '离线',
};

const zones = [
  { className: 'iso-zone--energy', title: '能源站 A', meta: '充电桩 P1-P4', level: 'normal' },
  { className: 'iso-zone--warehouse', title: '仓储 B2', meta: '货架 / 窄通道', level: 'warning' },
  { className: 'iso-zone--assembly', title: '装配线 B3', meta: '高频任务区', level: 'normal' },
  { className: 'iso-zone--tunnel', title: '地下通道 C2', meta: '弱网覆盖', level: 'critical' },
  { className: 'iso-zone--test', title: '测试场 D1', meta: '导航回归', level: 'normal' },
];

function getTwinStatus(robot: Robot) {
  return [
    { label: 'LiDAR', value: robot.localization > 80 ? '稳定' : '波动', level: robot.localization > 80 ? 'normal' : 'warning' },
    { label: 'Camera', value: robot.status === 'warning' ? '降帧' : '正常', level: robot.status === 'warning' ? 'warning' : 'normal' },
    { label: 'Battery', value: `${robot.battery}%`, level: robot.battery < 30 ? 'critical' : robot.battery < 55 ? 'warning' : 'normal' },
    { label: 'Motor', value: robot.status === 'offline' ? '未知' : '正常', level: robot.status === 'offline' ? 'critical' : 'normal' },
    { label: 'Network', value: robot.networkLatency > 200 ? '中断' : `${robot.networkLatency}ms`, level: robot.networkLatency > 200 ? 'critical' : robot.networkLatency > 80 ? 'warning' : 'normal' },
  ];
}

export function RobotOperationMap({ robots, onRobotClick }: RobotOperationMapProps) {
  const [trackedRobot, setTrackedRobot] = useState<Robot>(() => robots[0]);
  const twinStatus = getTwinStatus(trackedRobot);

  return (
    <div className="robot-map robot-map--upgraded" aria-label="机器人空间态势与数字孪生">
      <div className="spatial-map">
        <div className="spatial-map__hud spatial-map__hud--top">
          <span>SPACE COORDINATE</span>
          <strong>X {trackedRobot.position.x.toFixed(1)} / Y {trackedRobot.position.y.toFixed(1)}</strong>
        </div>

        <svg className="robot-map__routes" viewBox="0 0 1000 620" aria-hidden="true">
          <defs>
            <linearGradient id="routeLine" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="rgba(0,234,255,0.08)" />
              <stop offset="50%" stopColor="rgba(0,234,255,0.96)" />
              <stop offset="100%" stopColor="rgba(32,227,178,0.16)" />
            </linearGradient>
            <filter id="routeGlow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path d="M120 410 C230 250 360 210 500 292 S770 400 875 184" />
          <path d="M210 170 C310 292 410 364 520 330 S690 218 810 356" />
          <path d="M255 520 C335 430 425 430 505 512 S700 560 805 468" />
          <path className="robot-map__active-route" d="M230 410 C300 320 382 274 500 292 S650 345 760 250" />
          <circle cx="500" cy="310" r="170" />
          <circle cx="500" cy="310" r="248" />
        </svg>

        <div className="robot-map__radar" aria-hidden="true" />
        <div className="risk-heat risk-heat--a3"><span>A3 异常热区</span></div>
        <div className="charging-station charging-station--p1">P1</div>
        <div className="charging-station charging-station--p2">P2</div>

        <div className="iso-campus" aria-hidden="true">
          {zones.map((zone) => (
            <div className={`iso-zone ${zone.className} iso-zone--${zone.level}`} key={zone.title}>
              <span>{zone.title}</span>
              <em>{zone.meta}</em>
            </div>
          ))}
        </div>

        <div className="robot-map__center-card robot-map__center-card--3d">
          <span>调度中枢</span>
          <strong>128</strong>
          <em>台机器人接入</em>
        </div>

        {robots.map((robot) => {
          const isTracked = robot.id === trackedRobot.id;
          return (
            <button
              type="button"
              className={`robot-marker robot-marker--${robot.status} ${isTracked ? 'robot-marker--tracked' : ''}`}
              style={{ left: `${robot.position.x}%`, top: `${robot.position.y}%` }}
              key={robot.id}
              onMouseEnter={() => setTrackedRobot(robot)}
              onFocus={() => setTrackedRobot(robot)}
              onClick={() => {
                setTrackedRobot(robot);
                onRobotClick(robot);
              }}
              aria-label={`查看${robot.name}详情，状态${statusText[robot.status]}`}
            >
              <span className="robot-marker__pulse" />
              <span className="robot-marker__heading" />
              <span className="robot-marker__dot" />
              <span className="robot-marker__label">
                <strong>{robot.id}</strong>
                <em>{statusText[robot.status]} · {robot.battery}%</em>
              </span>
            </button>
          );
        })}

        <div className="robot-map__legend robot-map__legend--floating">
          {Object.entries(statusText).map(([status, label]) => (
            <span key={status} className={`legend-dot legend-dot--${status}`}>
              {label}
            </span>
          ))}
        </div>
      </div>

      <aside className="robot-twin-card" aria-label={`当前追踪机器人 ${trackedRobot.name}`}>
        <div className="robot-twin-card__header">
          <span>当前追踪</span>
          <strong>{trackedRobot.id}</strong>
          <em>{statusText[trackedRobot.status]} / {trackedRobot.area}</em>
        </div>

        <div className="robot-twin-stage">
          <div className={`robot-3d robot-3d--${trackedRobot.status}`} aria-hidden="true">
            <span className="robot-3d__lidar">LiDAR</span>
            <span className="robot-3d__head"><i /></span>
            <span className="robot-3d__body">
              <i className="robot-3d__camera" />
              <i className="robot-3d__battery" style={{ height: `${Math.max(18, trackedRobot.battery * 0.48)}%` }} />
            </span>
            <span className="robot-3d__wheel robot-3d__wheel--left" />
            <span className="robot-3d__wheel robot-3d__wheel--right" />
            <span className="robot-3d__shadow" />
          </div>
        </div>

        <div className="robot-twin-metrics">
          <div><span>当前任务</span><strong>{trackedRobot.task}</strong></div>
          <div><span>电量</span><strong>{trackedRobot.battery}%</strong></div>
          <div><span>定位质量</span><strong>{trackedRobot.localization}%</strong></div>
          <div><span>通信延迟</span><strong>{trackedRobot.networkLatency}ms</strong></div>
        </div>

        <div className="robot-twin-parts">
          {twinStatus.map((part) => (
            <div className={`twin-part twin-part--${part.level}`} key={part.label}>
              <span>{part.label}</span>
              <strong>{part.value}</strong>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
