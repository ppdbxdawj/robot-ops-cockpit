import type { AlertEvent, AlertLevel } from '../../types/dashboard';

type RealtimeAlertsProps = {
  alerts: AlertEvent[];
  onAlertClick: (alert: AlertEvent) => void;
  onAcknowledgeAlert: (id: string) => Promise<void>;
};

const levelText: Record<AlertLevel, string> = {
  critical: '严重',
  warning: '警告',
  info: '提示',
};

export function RealtimeAlerts({ alerts, onAlertClick, onAcknowledgeAlert }: RealtimeAlertsProps) {
  return (
    <div className="alert-list">
      {alerts.map((alert) => (
        <button
          type="button"
          className={`alert-item alert-item--${alert.level}`}
          key={alert.id}
          onClick={() => onAlertClick(alert)}
        >
          <span className="alert-item__time">{alert.time}</span>
          <span className="alert-item__level">{alert.acknowledged ? '已确认' : levelText[alert.level]}</span>
          <strong>{alert.title}</strong>
          <em>{alert.robotName} · {alert.area}</em>
          <p>{alert.description}</p>
          <span
            role="button"
            tabIndex={0}
            className="alert-item__ack"
            onClick={(event) => {
              event.stopPropagation();
              if (!alert.acknowledged) void onAcknowledgeAlert(alert.id);
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return;
              event.preventDefault();
              event.stopPropagation();
              if (!alert.acknowledged) void onAcknowledgeAlert(alert.id);
            }}
          >
            {alert.acknowledged ? `确认于 ${alert.acknowledgedAt?.slice(11, 19) ?? '--'}` : '确认告警'}
          </span>
        </button>
      ))}
    </div>
  );
}
