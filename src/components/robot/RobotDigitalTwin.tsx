import { Canvas, ThreeEvent, useFrame } from '@react-three/fiber';
import { PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { HealthLevel, Robot, RobotSubsystemHealth, RobotSubsystemKey } from '../../types/dashboard';

type TwinRenderMode = 'webgl' | 'fallback';

type RobotDigitalTwinProps = {
  robot: Robot;
  subsystems: RobotSubsystemHealth[];
  selectedSubsystemKey?: RobotSubsystemKey;
  onSubsystemSelect: (key: RobotSubsystemKey) => void;
  onRenderModeChange?: (mode: TwinRenderMode) => void;
};

type ControlState = {
  yaw: number;
  pitch: number;
  userRotated: boolean;
  suppressClick: boolean;
};

type PartProps = {
  partKey: RobotSubsystemKey;
  selectedSubsystemKey?: RobotSubsystemKey;
  subsystemsByKey: Map<RobotSubsystemKey, RobotSubsystemHealth>;
  controlsRef: React.MutableRefObject<ControlState>;
  onSubsystemSelect: (key: RobotSubsystemKey) => void;
  children: React.ReactNode;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  haloRadius?: number;
};

const healthColor: Record<HealthLevel, string> = {
  normal: '#20e3b2',
  warning: '#ffd166',
  critical: '#ff4d6d',
};

function useReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function canUseWebGL() {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function HitBox({ args = [0.5, 0.5, 0.5] as [number, number, number], position, rotation }: { args?: [number, number, number]; position?: [number, number, number]; rotation?: [number, number, number] }) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={args} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

function PartGroup({ partKey, selectedSubsystemKey, subsystemsByKey, controlsRef, onSubsystemSelect, children, position, rotation, scale, haloRadius = 0.62 }: PartProps) {
  const groupRef = useRef<THREE.Group>(null);
  const subsystem = subsystemsByKey.get(partKey);
  const selected = selectedSubsystemKey === partKey;
  const level = subsystem?.level ?? 'normal';

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const pulse = selected ? 1 + Math.sin(clock.elapsedTime * 4.2) * 0.035 : 1;
    const base = typeof scale === 'number' ? scale : 1;
    if (Array.isArray(scale)) {
      groupRef.current.scale.set(scale[0] * pulse, scale[1] * pulse, scale[2] * pulse);
    } else {
      groupRef.current.scale.setScalar(base * pulse);
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (controlsRef.current.suppressClick) return;
    onSubsystemSelect(partKey);
  };

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      onClick={handleClick}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = controlsRef.current.suppressClick ? 'grabbing' : 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
      userData={{ partKey, level, selected }}
    >
      {children}
      {selected ? (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[haloRadius, 0.014, 12, 96]} />
          <meshBasicMaterial color={healthColor[level]} transparent opacity={0.95} />
        </mesh>
      ) : null}
    </group>
  );
}

function BodyMaterial({ selected }: { selected?: boolean }) {
  return (
    <meshStandardMaterial
      color="#0a244d"
      emissive="#075a7a"
      emissiveIntensity={selected ? 0.34 : 0.12}
      metalness={0.62}
      roughness={0.34}
    />
  );
}

function RubberMaterial() {
  return <meshStandardMaterial color="#05070d" roughness={0.86} metalness={0.05} />;
}

function GlowMaterial({ level, selected, opacity = 0.92 }: { level: HealthLevel; selected?: boolean; opacity?: number }) {
  const color = healthColor[level];
  return (
    <meshStandardMaterial
      color={color}
      emissive={color}
      emissiveIntensity={selected ? 0.95 : 0.28}
      metalness={0.42}
      roughness={0.25}
      transparent
      opacity={selected ? 1 : opacity}
    />
  );
}

function RobotModel({ robot, subsystems, selectedSubsystemKey, onSubsystemSelect, controlsRef }: RobotDigitalTwinProps & { controlsRef: React.MutableRefObject<ControlState> }) {
  const rootRef = useRef<THREE.Group>(null);
  const reducedMotion = useReducedMotion();
  const subsystemsByKey = useMemo(() => new Map(subsystems.map((item) => [item.key, item])), [subsystems]);
  const levelOf = (key: RobotSubsystemKey) => subsystemsByKey.get(key)?.level ?? 'normal';
  const selected = (key: RobotSubsystemKey) => selectedSubsystemKey === key;

  useFrame(({ clock }) => {
    if (!rootRef.current) return;
    const idleYaw = !controlsRef.current.userRotated && !reducedMotion ? Math.sin(clock.elapsedTime * 0.45) * 0.22 : 0;
    const bob = !reducedMotion ? Math.sin(clock.elapsedTime * 1.35) * 0.045 : 0;
    rootRef.current.rotation.x = controlsRef.current.pitch;
    rootRef.current.rotation.y = controlsRef.current.yaw + idleYaw;
    rootRef.current.position.y = -0.15 + bob;
  });

  return (
    <group ref={rootRef} rotation={[0.22, -0.42, 0]} position={[0, -0.15, 0]}>
      <group position={[0, -1.03, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.58, 96]} />
          <meshBasicMaterial color="#00eaff" transparent opacity={0.065} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.58, 0.01, 8, 120]} />
          <meshBasicMaterial color="#00eaff" transparent opacity={0.36} />
        </mesh>
        <gridHelper args={[4.4, 18, '#00eaff', '#123b68']} position={[0, 0.004, 0]} />
      </group>

      <PartGroup partKey="motor" selectedSubsystemKey={selectedSubsystemKey} subsystemsByKey={subsystemsByKey} controlsRef={controlsRef} onSubsystemSelect={onSubsystemSelect} position={[0, -0.55, 0]} haloRadius={0.95}>
        <HitBox args={[1.8, 0.52, 1.18]} />
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[1.68, 0.22, 0.86]} />
          <BodyMaterial />
        </mesh>
        {[-0.82, 0.82].map((x) => (
          <group key={x} position={[x, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.3, 0.3, 0.24, 36]} />
              <RubberMaterial />
            </mesh>
            <mesh>
              <torusGeometry args={[0.31, 0.035, 10, 42]} />
              <GlowMaterial level={levelOf('motor')} selected={selected('motor')} opacity={0.78} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.12, 0.12, 0.255, 24]} />
              <meshStandardMaterial color="#122f5c" emissive="#00eaff" emissiveIntensity={0.15} metalness={0.5} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </PartGroup>

      <PartGroup partKey="compute" selectedSubsystemKey={selectedSubsystemKey} subsystemsByKey={subsystemsByKey} controlsRef={controlsRef} onSubsystemSelect={onSubsystemSelect} haloRadius={0.86}>
        <HitBox args={[1.55, 0.96, 1.12]} />
        <mesh position={[0, -0.04, 0]}>
          <boxGeometry args={[1.26, 0.72, 0.92]} />
          <BodyMaterial selected={selected('compute')} />
        </mesh>
        <mesh position={[0, 0.4, -0.03]}>
          <boxGeometry args={[0.92, 0.18, 0.78]} />
          <meshStandardMaterial color="#103465" emissive="#0f86b7" emissiveIntensity={0.16} metalness={0.55} roughness={0.32} />
        </mesh>
        <mesh position={[0.42, 0.1, 0.49]}>
          <boxGeometry args={[0.34, 0.26, 0.045]} />
          <GlowMaterial level={levelOf('compute')} selected={selected('compute')} opacity={0.78} />
        </mesh>
      </PartGroup>

      <PartGroup partKey="battery" selectedSubsystemKey={selectedSubsystemKey} subsystemsByKey={subsystemsByKey} controlsRef={controlsRef} onSubsystemSelect={onSubsystemSelect} position={[-0.38, -0.08, 0.52]} haloRadius={0.34}>
        <HitBox args={[0.48, 0.72, 0.18]} />
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.34, 0.68, 0.055]} />
          <meshStandardMaterial color="#071328" emissive="#0a6e92" emissiveIntensity={0.16} metalness={0.35} roughness={0.4} transparent opacity={0.82} />
        </mesh>
        <mesh position={[0, -0.34 + Math.max(0.14, robot.battery / 100 * 0.62) / 2, 0.034]}>
          <boxGeometry args={[0.25, Math.max(0.14, robot.battery / 100 * 0.62), 0.04]} />
          <GlowMaterial level={levelOf('battery')} selected={selected('battery')} opacity={0.88} />
        </mesh>
      </PartGroup>

      <mesh position={[0, 0.65, 0]}>
        <boxGeometry args={[0.76, 0.46, 0.62]} />
        <meshStandardMaterial color="#09234f" emissive="#0b87b8" emissiveIntensity={0.15} metalness={0.48} roughness={0.36} />
      </mesh>
      <mesh position={[0, 0.65, 0.34]}>
        <boxGeometry args={[0.54, 0.22, 0.045]} />
        <meshStandardMaterial color="#061326" emissive="#00eaff" emissiveIntensity={0.18} metalness={0.25} roughness={0.42} />
      </mesh>

      <PartGroup partKey="camera" selectedSubsystemKey={selectedSubsystemKey} subsystemsByKey={subsystemsByKey} controlsRef={controlsRef} onSubsystemSelect={onSubsystemSelect} position={[0, 0.65, 0.42]} rotation={[Math.PI / 2, 0, 0]} haloRadius={0.28}>
        <HitBox args={[0.42, 0.28, 0.28]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh>
          <cylinderGeometry args={[0.15, 0.15, 0.11, 40]} />
          <GlowMaterial level={levelOf('camera')} selected={selected('camera')} />
        </mesh>
        <mesh position={[0, 0.07, 0]}>
          <sphereGeometry args={[0.064, 24, 24]} />
          <meshPhysicalMaterial color="#eaffff" emissive="#8ff8ff" emissiveIntensity={0.32} roughness={0.05} metalness={0.1} transparent opacity={0.96} />
        </mesh>
      </PartGroup>

      <PartGroup partKey="lidar" selectedSubsystemKey={selectedSubsystemKey} subsystemsByKey={subsystemsByKey} controlsRef={controlsRef} onSubsystemSelect={onSubsystemSelect} position={[0, 1.0, 0]} haloRadius={0.48}>
        <HitBox args={[0.6, 0.32, 0.6]} />
        <mesh position={[0, -0.06, 0]}>
          <cylinderGeometry args={[0.28, 0.32, 0.12, 48]} />
          <meshStandardMaterial color="#09234f" emissive="#00eaff" emissiveIntensity={0.2} metalness={0.55} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.12, 48]} />
          <GlowMaterial level={levelOf('lidar')} selected={selected('lidar')} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.006, 8, 90]} />
          <meshBasicMaterial color={healthColor[levelOf('lidar')]} transparent opacity={selected('lidar') ? 0.86 : 0.28} />
        </mesh>
      </PartGroup>

      <PartGroup partKey="imu" selectedSubsystemKey={selectedSubsystemKey} subsystemsByKey={subsystemsByKey} controlsRef={controlsRef} onSubsystemSelect={onSubsystemSelect} position={[0.02, 0.14, 0.55]} haloRadius={0.24}>
        <HitBox args={[0.34, 0.34, 0.18]} />
        <mesh>
          <sphereGeometry args={[0.092, 24, 24]} />
          <GlowMaterial level={levelOf('imu')} selected={selected('imu')} />
        </mesh>
      </PartGroup>

      <PartGroup partKey="network" selectedSubsystemKey={selectedSubsystemKey} subsystemsByKey={subsystemsByKey} controlsRef={controlsRef} onSubsystemSelect={onSubsystemSelect} position={[0.58, 0.7, 0]} haloRadius={0.38}>
        <HitBox args={[0.38, 0.88, 0.38]} position={[0, 0.22, 0]} />
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.5, 12]} />
          <GlowMaterial level={levelOf('network')} selected={selected('network')} />
        </mesh>
        <mesh position={[0, 0.52, 0]}>
          <sphereGeometry args={[0.058, 20, 20]} />
          <GlowMaterial level={levelOf('network')} selected={selected('network')} />
        </mesh>
        {[0.16, 0.29].map((radius) => (
          <mesh key={radius} position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[radius, 0.005, 8, 54]} />
            <meshBasicMaterial color={healthColor[levelOf('network')]} transparent opacity={selected('network') ? 0.78 : 0.24} />
          </mesh>
        ))}
      </PartGroup>
    </group>
  );
}

export function RobotDigitalTwin({ robot, subsystems, selectedSubsystemKey, onSubsystemSelect, onRenderModeChange }: RobotDigitalTwinProps) {
  const webgl = useMemo(() => canUseWebGL(), []);
  const [dragging, setDragging] = useState(false);
  const controlsRef = useRef<ControlState>({ yaw: -0.42, pitch: 0.22, userRotated: false, suppressClick: false });
  const dragRef = useRef({ active: false, pointerId: -1, startX: 0, startY: 0, lastX: 0, lastY: 0, moved: false });

  useEffect(() => {
    onRenderModeChange?.(webgl ? 'webgl' : 'fallback');
  }, [onRenderModeChange, webgl]);

  useEffect(() => () => {
    document.body.style.cursor = '';
  }, []);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!webgl) return;
    dragRef.current = { active: true, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!webgl || !dragRef.current.active) return;
    const dx = event.clientX - dragRef.current.lastX;
    const dy = event.clientY - dragRef.current.lastY;
    const total = Math.hypot(event.clientX - dragRef.current.startX, event.clientY - dragRef.current.startY);
    if (total > 5) {
      dragRef.current.moved = true;
      controlsRef.current.suppressClick = true;
      controlsRef.current.userRotated = true;
    }
    if (dragRef.current.moved) {
      controlsRef.current.yaw += dx * 0.012;
      controlsRef.current.pitch = THREE.MathUtils.clamp(controlsRef.current.pitch + dy * 0.008, -0.35, 0.65);
    }
    dragRef.current.lastX = event.clientX;
    dragRef.current.lastY = event.clientY;
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!webgl || !dragRef.current.active) return;
    if (event.currentTarget.hasPointerCapture(dragRef.current.pointerId)) {
      event.currentTarget.releasePointerCapture(dragRef.current.pointerId);
    }
    dragRef.current.active = false;
    setDragging(false);
    window.setTimeout(() => {
      controlsRef.current.suppressClick = false;
    }, 120);
  };

  if (!webgl) {
    return (
      <div className="robot-twin-3d robot-twin-3d--fallback" aria-hidden="true">
        <div className={`robot-3d robot-3d--${robot.status}`}>
          <span className="robot-3d__lidar">LiDAR</span>
          <span className="robot-3d__head"><i /></span>
          <span className="robot-3d__body">
            <i className="robot-3d__camera" />
            <i className="robot-3d__battery" style={{ height: `${Math.max(18, robot.battery * 0.48)}%` }} />
          </span>
          <span className="robot-3d__wheel robot-3d__wheel--left" />
          <span className="robot-3d__wheel robot-3d__wheel--right" />
          <span className="robot-3d__shadow" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`robot-twin-3d ${dragging ? 'robot-twin-3d--dragging' : ''}`}
      aria-hidden="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={endDrag}
    >
      <Canvas
        camera={{ position: [0, 1.45, 4.35], fov: 39 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#041022']} />
        <ambientLight intensity={0.32} />
        <hemisphereLight args={['#b6f7ff', '#050818', 0.55]} />
        <directionalLight position={[2.4, 3.2, 3.4]} intensity={1.35} color="#eaffff" />
        <pointLight position={[2.6, 2.3, 2.8]} intensity={1.8} color="#00eaff" />
        <pointLight position={[-2.8, 1.8, -2.2]} intensity={1.05} color="#9b5cff" />
        <RobotModel robot={robot} subsystems={subsystems} selectedSubsystemKey={selectedSubsystemKey} onSubsystemSelect={onSubsystemSelect} controlsRef={controlsRef} />
      </Canvas>
    </div>
  );
}
