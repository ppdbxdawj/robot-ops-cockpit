import { useEffect, useState } from 'react';
import { DashboardShell } from './components/layout/DashboardShell';
import { RobotDetailModal } from './components/modals/RobotDetailModal';
import { AiDiagnosisModal } from './components/modals/AiDiagnosisModal';
import { OpsToolboxModal } from './components/modals/OpsToolboxModal';
import { useDashboardData } from './hooks/useDashboardData';
import type { AlertEvent, Robot } from './types/dashboard';

export default function App() {
  const { data, source, loading, error, acknowledgeAlert, simulateTick, reset, getDispatchAdvice } = useDashboardData();
  const [selectedRobot, setSelectedRobot] = useState<Robot | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<AlertEvent | null>(null);
  const [isOpsToolboxOpen, setOpsToolboxOpen] = useState(false);

  useEffect(() => {
    if (!selectedAlert) return;
    const latestAlert = data.alerts.find((alert) => alert.id === selectedAlert.id);
    if (latestAlert && latestAlert !== selectedAlert) setSelectedAlert(latestAlert);
  }, [data.alerts, selectedAlert]);

  return (
    <>
      <DashboardShell
        data={data}
        source={source}
        loading={loading}
        error={error}
        onRobotClick={setSelectedRobot}
        onAlertClick={setSelectedAlert}
        onAcknowledgeAlert={acknowledgeAlert}
        onOpsToolboxClick={() => setOpsToolboxOpen(true)}
        onSimulateTick={simulateTick}
      />
      {selectedRobot ? <RobotDetailModal robot={selectedRobot} onClose={() => setSelectedRobot(null)} /> : null}
      {selectedAlert ? <AiDiagnosisModal alert={selectedAlert} onClose={() => setSelectedAlert(null)} onAcknowledgeAlert={acknowledgeAlert} /> : null}
      {isOpsToolboxOpen ? (
        <OpsToolboxModal
          data={data}
          onClose={() => setOpsToolboxOpen(false)}
          onSimulateTick={simulateTick}
          onReset={reset}
          getDispatchAdvice={getDispatchAdvice}
        />
      ) : null}
    </>
  );
}
