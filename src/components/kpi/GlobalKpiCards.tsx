import type { KpiMetric } from '../../types/dashboard';

type GlobalKpiCardsProps = {
  metrics: KpiMetric[];
};

export function GlobalKpiCards({ metrics }: GlobalKpiCardsProps) {
  return (
    <div className="kpi-grid">
      {metrics.map((metric) => (
        <article className={`kpi-card kpi-card--${metric.status}`} key={metric.label}>
          <span className="kpi-card__label">{metric.label}</span>
          <div className="kpi-card__value">
            <strong>{metric.value}</strong>
            {metric.unit ? <span>{metric.unit}</span> : null}
          </div>
          <p>{metric.trend}</p>
        </article>
      ))}
    </div>
  );
}
