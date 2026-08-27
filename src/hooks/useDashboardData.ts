import { useCallback, useEffect, useState } from 'react';
import type { DashboardSnapshot } from '../types/dashboard';
import { createFallbackSnapshot, dashboardService, getFallbackDispatchAdvice } from '../services/dashboardService';

type DashboardSource = 'server' | 'fallback';

function acknowledgeLocal(snapshot: DashboardSnapshot, id: string): DashboardSnapshot {
  return {
    ...snapshot,
    alerts: snapshot.alerts.map((alert) => (
      alert.id === id
        ? { ...alert, acknowledged: true, acknowledgedAt: alert.acknowledgedAt ?? new Date().toISOString() }
        : alert
    )),
  };
}

function simulateLocalTick(snapshot: DashboardSnapshot): DashboardSnapshot {
  const robots = snapshot.robots.map((robot, index) => (
    index === 0
      ? {
          ...robot,
          battery: Math.max(12, robot.battery - 2),
          lastHeartbeat: '1 秒前',
          networkLatency: Math.max(0, robot.networkLatency + 5),
        }
      : robot
  ));
  const kpiMetrics = snapshot.kpiMetrics.map((metric) => {
    if (metric.label !== '今日任务') return metric;
    const numeric = Number(metric.value.replace(/,/g, '')) || 0;
    return { ...metric, value: (numeric + 3).toLocaleString('en-US'), trend: 'fallback 模拟刷新 +3' };
  });
  const operationsTrend = snapshot.operationsTrend.map((point, index) => (
    index === snapshot.operationsTrend.length - 1
      ? { ...point, tasks: point.tasks + 3, alerts: point.alerts + 1, response: Number(Math.max(8, point.response - 0.1).toFixed(1)) }
      : point
  ));
  return { ...snapshot, serverTime: new Date().toISOString(), robots, kpiMetrics, operationsTrend };
}

export function useDashboardData() {
  const [data, setData] = useState<DashboardSnapshot>(() => createFallbackSnapshot());
  const [source, setSource] = useState<DashboardSource>('fallback');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const snapshot = await dashboardService.getDashboard();
      setData(snapshot);
      setSource('server');
      setError(undefined);
    } catch (requestError) {
      console.warn('Falling back to local dashboard data.', requestError);
      setData(createFallbackSnapshot());
      setSource('fallback');
      setError(requestError instanceof Error ? requestError.message : 'Unable to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const acknowledgeAlert = useCallback(async (id: string) => {
    if (source === 'server') {
      try {
        const updated = await dashboardService.acknowledgeAlert(id);
        setData((current) => ({
          ...current,
          alerts: current.alerts.map((alert) => (alert.id === id ? updated : alert)),
        }));
        return;
      } catch (requestError) {
        console.warn('Server ack failed; applying fallback ack.', requestError);
        setSource('fallback');
        setError(requestError instanceof Error ? requestError.message : 'Unable to acknowledge alert');
      }
    }
    setData((current) => acknowledgeLocal(current, id));
  }, [source]);

  const simulateTick = useCallback(async () => {
    if (source === 'server') {
      try {
        const snapshot = await dashboardService.simulateTick();
        setData(snapshot);
        return;
      } catch (requestError) {
        console.warn('Server tick failed; applying fallback tick.', requestError);
        setSource('fallback');
        setError(requestError instanceof Error ? requestError.message : 'Unable to simulate tick');
      }
    }
    setData((current) => simulateLocalTick(current));
  }, [source]);

  const reset = useCallback(async () => {
    if (source === 'server') {
      try {
        const snapshot = await dashboardService.reset();
        setData(snapshot);
        return;
      } catch (requestError) {
        console.warn('Server reset failed; applying fallback reset.', requestError);
        setSource('fallback');
        setError(requestError instanceof Error ? requestError.message : 'Unable to reset dashboard');
      }
    }
    setData(createFallbackSnapshot());
  }, [source]);

  const getDispatchAdvice = useCallback(async (robotId: string) => {
    const robot = data.robots.find((item) => item.id === robotId);
    if (!robot) return '未找到机器人，无法生成调度建议。';
    if (source === 'server') {
      try {
        return await dashboardService.getDispatchAdvice(robotId);
      } catch (requestError) {
        console.warn('Server dispatch advice failed; using fallback advice.', requestError);
        setSource('fallback');
        setError(requestError instanceof Error ? requestError.message : 'Unable to get dispatch advice');
      }
    }
    return getFallbackDispatchAdvice(robot);
  }, [data.robots, source]);

  return { data, source, loading, error, refresh, acknowledgeAlert, simulateTick, reset, getDispatchAdvice };
}
