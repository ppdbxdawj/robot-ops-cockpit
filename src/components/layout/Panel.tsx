import type { ReactNode } from 'react';

type PanelProps = {
  title: string;
  subtitle?: string;
  className?: string;
  children: ReactNode;
};

export function Panel({ title, subtitle, className = '', children }: PanelProps) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel__header">
        <div>
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        <span className="panel__pulse" aria-hidden="true" />
      </div>
      <div className="panel__body">{children}</div>
    </section>
  );
}
