import { useEffect } from 'react';
import type { AlertEvent, AlertLevel, HealthLevel } from '../../types/dashboard';

type AiDiagnosisModalProps = {
  alert: AlertEvent;
  onClose: () => void;
  onAcknowledgeAlert: (id: string) => Promise<void>;
};

const levelText: Record<AlertLevel, string> = {
  critical: '严重告警',
  warning: '风险告警',
  info: '信息提示',
};

const healthText: Record<HealthLevel, string> = {
  normal: '正常',
  warning: '波动',
  critical: '严重',
};

export function AiDiagnosisModal({ alert, onClose, onAcknowledgeAlert }: AiDiagnosisModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="modal-panel modal-panel--wide modal-panel--evidence" role="dialog" aria-modal="true" aria-labelledby="ai-diagnosis-title" onMouseDown={(event) => event.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="关闭异常回放与 AI 诊断">×</button>
        <span className="modal-eyebrow">Anomaly Replay / AI Diagnosis</span>
        <h2 id="ai-diagnosis-title">异常回放与 AI 诊断</h2>
        <div className={`modal-status modal-status--${alert.level}`}>{alert.acknowledged ? `已确认 ${alert.acknowledgedAt?.slice(11, 19) ?? ''}` : levelText[alert.level]}</div>

        <div className="diagnosis-summary">
          <div><span>告警时间</span><strong>{alert.time}</strong></div>
          <div><span>机器人</span><strong>{alert.robotName}</strong></div>
          <div><span>区域</span><strong>{alert.area}</strong></div>
          <div><span>事件</span><strong>{alert.title}</strong></div>
        </div>

        <p className="diagnosis-desc">{alert.description}</p>

        <div className="evidence-layout">
          <div className="replay-timeline" aria-label="异常前后回放时间线">
            <h3>异常前后回放</h3>
            {alert.replayTimeline?.map((item) => (
              <article className={`replay-item replay-item--${item.level}`} key={`${item.offset}-${item.title}`}>
                <span>{item.offset}</span>
                <div>
                  <strong>{item.title}</strong>
                  <em>{item.source}</em>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="evidence-grid" aria-label="遥测证据对比">
            <h3>遥测证据</h3>
            {alert.telemetryEvidence?.map((item) => (
              <article className={`evidence-card evidence-card--${item.level}`} key={item.metric}>
                <span>{item.metric}</span>
                <strong>{item.current}</strong>
                <em>基线：{item.baseline}</em>
                <p>{healthText[item.level]} · {item.interpretation}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="linkage-grid" aria-label="样本工单与回归测试联动">
          {alert.linkedSample ? (
            <article>
              <span>异常样本</span>
              <strong>{alert.linkedSample.id}</strong>
              <p>{alert.linkedSample.source}</p>
              <em>{alert.linkedSample.labels.join(' / ')} · {alert.linkedSample.status}</em>
            </article>
          ) : null}
          {alert.linkedWorkOrder ? (
            <article>
              <span>关联工单</span>
              <strong>{alert.linkedWorkOrder.id}</strong>
              <p>{alert.linkedWorkOrder.owner} · {alert.linkedWorkOrder.status}</p>
              <em>{alert.linkedWorkOrder.regressionSuite}</em>
            </article>
          ) : null}
          <article>
            <span>回归影响</span>
            <strong>Regression Impact</strong>
            <p>{alert.regressionImpact}</p>
          </article>
        </div>

        {!alert.acknowledged ? (
          <button type="button" className="diagnosis-ack-button" onClick={() => void onAcknowledgeAlert(alert.id)}>确认告警</button>
        ) : null}

        <div className="diagnosis-two-column">
          <div className="diagnosis-block">
            <h3>可能原因</h3>
            <ol>
              {alert.diagnosis.map((item) => <li key={item}>{item}</li>)}
            </ol>
          </div>

          <div className="diagnosis-block diagnosis-block--suggestion">
            <h3>建议处理</h3>
            <p>{alert.suggestion}</p>
          </div>
        </div>

        <div className="modal-note">
          这条链路把「告警」转换成「证据、样本、工单、回归测试」，用于研发、测试、运营之间的问题闭环协作。
        </div>
      </section>
    </div>
  );
}
