import { useEffect, useState } from 'react';

function formatTime(date: Date) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

type HeaderBarProps = {
  source: 'server' | 'fallback';
  loading: boolean;
  error?: string;
  onOpsToolboxClick: () => void;
  onSimulateTick: () => Promise<void>;
};

export function HeaderBar({ source, loading, error, onOpsToolboxClick, onSimulateTick }: HeaderBarProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="header-bar">
      <div className="header-bar__wing header-bar__wing--left" />
      <div className="header-bar__center">
        <div className="header-bar__eyebrow">RobotOps Data Cockpit</div>
        <h1>机器人综合运营管控大数据平台</h1>
        <div className="header-bar__subline">连接研发 · 测试 · 运营 · 数据闭环</div>
      </div>
      <div className="header-bar__meta" aria-label="当前演示状态">
        <div className="header-bar__actions">
          <span className="demo-badge">演示数据</span>
          <span className={`demo-badge data-source-badge data-source-badge--${source}`}>{loading ? '加载中' : source === 'server' ? 'Server 数据' : 'Fallback 数据'}</span>
          <button type="button" className="ops-toolbox-button" onClick={() => void onSimulateTick()}>模拟刷新</button>
          <button type="button" className="ops-toolbox-button" onClick={onOpsToolboxClick}>运营工具箱</button>
        </div>
        <strong>{formatTime(now)}</strong>
        <span>{error ? `数据降级：${error}` : '园区测试场 A / 在线监控'}</span>
      </div>
      <div className="header-bar__wing header-bar__wing--right" />
    </header>
  );
}
