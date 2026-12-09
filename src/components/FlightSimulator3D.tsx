import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPlus,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  OctagonAlert,
  PlaneLanding,
  PlaneTakeoff,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FLIGHT_ROUTES, ROUTE_LIST } from '../data/flightRoutes';
import { buildAircraft, AircraftRig } from '../three/aircraftBuilder';
import { buildRouteWorld, WorldEnvironment } from '../three/worldBuilder';
import {
  CameraPreset,
  FlightMode,
  FlightPhase,
  FlightResult,
  FlightTelemetry,
  MissionId,
  RouteId,
} from '../types/learning';
import {
  clamp,
  createInitialTelemetry,
  DEST_RUNWAY_END_M,
  DEST_RUNWAY_START_M,
  DEST_RUNWAY_TARGET_X,
  formatOutcomeLabel,
  MAX_SAFE_PITCH_DEG,
  MAX_SAFE_SINK_MS,
  MIN_SAFE_PITCH_DEG,
  MISSIONS,
  ORIGIN_RUNWAY_END_M,
  STALL_SPEED_KMH,
  stepFlightPhysics,
  TAKEOFF_ROTATE_SPEED_KMH,
} from '../utils/flightPhysics';
import {
  playControlBeep,
  playLandingOutcome,
  playStallAlert,
} from '../utils/soundFx';

type DemoScenarioId = 'lengkap' | 'stall' | 'keras';

interface DemoMeta {
  id: DemoScenarioId;
  label: string;
  shortLabel: string;
  flightMode: FlightMode;
  description: string;
}

const DEMO_SCENARIOS: Record<DemoScenarioId, DemoMeta> = {
  lengkap: {
    id: 'lengkap',
    label: 'Contoh 1: Take-off & Landing Mulus',
    shortLabel: 'Contoh Take-off & Landing',
    flightMode: 'takeoff_landing',
    description:
      'Mempercepat di landasan asal, lepas landas, melintasi rute, lalu mendarat mulus & mengerem di bandara tujuan.',
  },
  stall: {
    id: 'stall',
    label: 'Contoh 2: Terjadi Stall',
    shortLabel: 'Contoh Stall',
    flightMode: 'landing',
    description:
      'Tenaga terlalu kecil dan hidung terlalu mendongak hingga kehilangan gaya angkat.',
  },
  keras: {
    id: 'keras',
    label: 'Contoh 3: Mendarat Keras',
    shortLabel: 'Contoh Keras',
    flightMode: 'landing',
    description:
      'Hidung dibiarkan menukik tanpa diangkat sebelum menyentuh aspal landasan.',
  },
};

function computeAutoPilotCommand(
  demoId: DemoScenarioId,
  t: FlightTelemetry,
  currentPhase: FlightPhase
): { targetPitch: number; targetThrottle: number; brake: boolean; narration: string } {
  if (demoId === 'lengkap') {
    if (currentPhase === 'TAKEOFF_ROLL') {
      const rotateReady = t.speedKmh >= TAKEOFF_ROTATE_SPEED_KMH;
      return {
        targetPitch: rotateReady ? 8.5 : 0,
        targetThrottle: 96,
        brake: false,
        narration: rotateReady
          ? `Kecepatan mencapai ${Math.round(t.speedKmh)} km/h! Mengangkat hidung (+8,5°) agar Gaya Angkat mengangkat pesawat lepas landas.`
          : `Lepas Landas: Menaikkan tenaga mesin ke 96% untuk memperbesar Gaya Dorong (${Math.round(t.speedKmh)} / 165 km/h).`,
      };
    }

    if (currentPhase === 'TOUCHDOWN_ROLL' || t.onGround) {
      return {
        targetPitch: 0,
        targetThrottle: 0,
        brake: true,
        narration:
          'Roda menyentuh landasan tujuan! Menurunkan tenaga ke 0% dan mengaktifkan Rem roda untuk memperbesar Gaya Hambatan.',
      };
    }

    // In-air cruise -> approach -> flare
    if (t.x < 1300) {
      const targetAlt = 145;
      const altErr = targetAlt - t.altitude;
      const targetPitch = altErr > 15 ? 7.5 : altErr < -10 ? 0.5 : 2.5;
      return {
        targetPitch,
        targetThrottle: 72,
        brake: false,
        narration:
          'Menanjak dan menjelajah rute menuju bandara tujuan sambil menjaga kecepatan di atas 200 km/h.',
      };
    }

    if (t.altitude <= 22 && t.x >= DEST_RUNWAY_START_M - 180) {
      return {
        targetPitch: 5.5,
        targetThrottle: 28,
        brake: false,
        narration:
          'Mendekati landasan tujuan: Mengangkat hidung (+5,5°) agar laju turun melambat di bawah 3 m/s.',
      };
    }

    const glideTargetAlt = clamp(
      ((DEST_RUNWAY_TARGET_X - 40 - t.x) / (DEST_RUNWAY_TARGET_X - 1300)) * 145,
      0,
      160
    );
    const altErr = t.altitude - glideTargetAlt;
    const targetPitch = altErr > 10 ? -2.2 : altErr < -10 ? 4.2 : 1.0;
    const targetThrottle = t.speedKmh < 185 ? 54 : t.speedKmh > 210 ? 35 : 44;

    return {
      targetPitch,
      targetThrottle,
      brake: false,
      narration: `Fase pendekatan ke bandara tujuan: menjaga kecepatan ~${Math.round(t.speedKmh)} km/h dan turun perlahan.`,
    };
  }

  if (demoId === 'stall') {
    return {
      targetPitch: 19,
      targetThrottle: 5,
      brake: false,
      narration: t.isStalling
        ? 'STALL TERJADI! Kecepatan di bawah 150 km/h: Gaya Angkat mengecil drastis dan Gaya Berat menarik pesawat turun.'
        : 'Tenaga diturunkan ke 5% sambil mendongakkan hidung terlalu tinggi (+19°) — perhatikan kecepatan terus turun!',
    };
  }

  return {
    targetPitch: -6.5,
    targetThrottle: 42,
    brake: false,
    narration:
      'Hidung dibiarkan menukik (−6,5°) saat mendekati aspal — laju turun terlalu cepat (> 3 m/s) sehingga mendarat keras.',
  };
}

// Reusable math objects (zero GC in Three.js animation loop)
const _camDesiredPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camCurrentPos = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3();

interface FlightSimulator3DProps {
  missionId: MissionId;
  onChangeMission: (id: MissionId) => void;
  routeId: RouteId;
  onChangeRoute: (id: RouteId) => void;
  flightMode: FlightMode;
  onChangeFlightMode: (mode: FlightMode) => void;
  pilotName: string;
  pilotAttemptsSinceTurn: number;
  onRecordAttempt: (result: FlightResult) => void;
  onLogToWorksheet: (result: FlightResult) => void;
  onSwitchPilot: () => void;
  muted: boolean;
  onToggleMute: () => void;
  recentHistory: FlightResult[];
}

export const FlightSimulator3D: React.FC<FlightSimulator3DProps> = ({
  missionId,
  onChangeMission,
  routeId,
  onChangeRoute,
  flightMode,
  onChangeFlightMode,
  pilotName,
  pilotAttemptsSinceTurn,
  onRecordAttempt,
  onLogToWorksheet,
  onSwitchPilot,
  muted,
  onToggleMute,
  recentHistory,
}) => {
  const [phase, setPhase] = useState<FlightPhase>('READY');
  const [telemetry, setTelemetry] = useState<FlightTelemetry>(() =>
    createInitialTelemetry(missionId, flightMode)
  );
  const [lastResult, setLastResult] = useState<FlightResult | null>(null);
  const [loggedIds, setLoggedIds] = useState<Record<string, boolean>>({});
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('chase');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [activeDemo, setActiveDemo] = useState<DemoScenarioId | null>(null);
  const [demoNarration, setDemoNarration] = useState<string>('');
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<FlightPhase>(phase);
  const telemetryRef = useRef<FlightTelemetry>(telemetry);
  const missionRef = useRef<MissionId>(missionId);
  const routeRef = useRef<RouteId>(routeId);
  const flightModeRef = useRef<FlightMode>(flightMode);
  const mutedRef = useRef<boolean>(muted);
  const pilotRef = useRef<string>(pilotName);
  const showVectorsRef = useRef<boolean>(showVectors);
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);
  const activeDemoRef = useRef<DemoScenarioId | null>(activeDemo);
  const holdTimerRef = useRef<number | null>(null);

  // Three.js scene refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const worldRef = useRef<WorldEnvironment | null>(null);
  const aircraftRef = useRef<AircraftRig | null>(null);
  const maxAnisotropyRef = useRef<number>(4);

  phaseRef.current = phase;
  telemetryRef.current = telemetry;
  missionRef.current = missionId;
  routeRef.current = routeId;
  flightModeRef.current = flightMode;
  mutedRef.current = muted;
  pilotRef.current = pilotName;
  showVectorsRef.current = showVectors;
  cameraPresetRef.current = cameraPreset;
  activeDemoRef.current = activeDemo;

  const resetFlight = useCallback(
    (
      targetMission: MissionId = missionRef.current,
      targetMode: FlightMode = flightModeRef.current,
      autoStart = false,
      demoId: DemoScenarioId | null = null
    ) => {
      const effectiveMode = demoId ? DEMO_SCENARIOS[demoId].flightMode : targetMode;
      const fresh = createInitialTelemetry(targetMission, effectiveMode);
      telemetryRef.current = fresh;
      setTelemetry(fresh);
      setLastResult(null);
      activeDemoRef.current = demoId;
      setActiveDemo(demoId);
      setDemoNarration(demoId ? DEMO_SCENARIOS[demoId].description : '');

      const nextPhase: FlightPhase = !autoStart
        ? 'READY'
        : effectiveMode === 'landing'
        ? 'FLYING'
        : 'TAKEOFF_ROLL';
      phaseRef.current = nextPhase;
      setPhase(nextPhase);
    },
    []
  );

  const startDemo = useCallback(
    (demoId: DemoScenarioId) => {
      setShowVectors(true);
      resetFlight(missionRef.current, DEMO_SCENARIOS[demoId].flightMode, true, demoId);
      playControlBeep(mutedRef.current, true);
    },
    [resetFlight]
  );

  // Reset flight when mission, route, or flightMode changes
  useEffect(() => {
    resetFlight(missionId, flightMode, false, null);
  }, [missionId, routeId, flightMode, resetFlight]);

  const adjustPitch = useCallback((deltaDeg: number) => {
    if (
      activeDemoRef.current ||
      (phaseRef.current !== 'FLYING' && phaseRef.current !== 'TAKEOFF_ROLL')
    ) {
      return;
    }
    setTelemetry((prev) => {
      const nextPitch = clamp(prev.pitchDeg + deltaDeg, -16, 24);
      const updated = { ...prev, pitchDeg: nextPitch };
      telemetryRef.current = updated;
      return updated;
    });
    playControlBeep(mutedRef.current, deltaDeg > 0);
  }, []);

  const adjustThrottle = useCallback((deltaPct: number) => {
    if (
      activeDemoRef.current ||
      (phaseRef.current !== 'FLYING' &&
        phaseRef.current !== 'TAKEOFF_ROLL' &&
        phaseRef.current !== 'TOUCHDOWN_ROLL' &&
        phaseRef.current !== 'READY')
    ) {
      return;
    }
    setTelemetry((prev) => {
      const nextThrottle = clamp(prev.throttle + deltaPct, 0, 100);
      const updated = { ...prev, throttle: nextThrottle };
      telemetryRef.current = updated;
      return updated;
    });
    playControlBeep(mutedRef.current, deltaPct > 0);
  }, []);

  const toggleBrake = useCallback((forceState?: boolean) => {
    if (
      activeDemoRef.current ||
      (phaseRef.current !== 'FLYING' &&
        phaseRef.current !== 'TAKEOFF_ROLL' &&
        phaseRef.current !== 'TOUCHDOWN_ROLL')
    ) {
      return;
    }
    setTelemetry((prev) => {
      const nextBrake =
        typeof forceState === 'boolean' ? forceState : !prev.brakeActive;
      const updated = { ...prev, brakeActive: nextBrake };
      telemetryRef.current = updated;
      return updated;
    });
    playControlBeep(mutedRef.current, false);
  }, []);

  const startFlight = useCallback(() => {
    if (phaseRef.current === 'READY') {
      activeDemoRef.current = null;
      setActiveDemo(null);
      const nextPhase: FlightPhase =
        flightModeRef.current === 'landing' ? 'FLYING' : 'TAKEOFF_ROLL';
      phaseRef.current = nextPhase;
      setPhase(nextPhase);
      playControlBeep(mutedRef.current, true);
    } else if (phaseRef.current === 'LANDED' || phaseRef.current === 'CRASHED') {
      resetFlight(missionRef.current, flightModeRef.current, true, null);
      playControlBeep(mutedRef.current, true);
    }
  }, [resetFlight]);

  const startHoldAction = (action: () => void) => {
    action();
    if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    holdTimerRef.current = window.setInterval(action, 105);
  };

  const stopHoldAction = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => () => stopHoldAction(), []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        adjustPitch(1.5);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        adjustPitch(-1.5);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        adjustThrottle(6);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        adjustThrottle(-6);
      } else if (e.key === ' ') {
        e.preventDefault();
        toggleBrake();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        startFlight();
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adjustPitch, adjustThrottle, startFlight, toggleBrake]);

  // Mount Three.js WebGL Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL detection via renderer string
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 520;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;
    maxAnisotropyRef.current = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const initialRoute = FLIGHT_ROUTES[routeRef.current];
    scene.background = new THREE.Color(initialRoute.skyHorizonHex);
    scene.fog = new THREE.Fog(initialRoute.fogHex, 420, 2250);
    sceneRef.current = scene;

    // Studio Environment Reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // 3-Point Warm/Cool Lighting Rig
    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x3f6212, 0.78);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    sunLight.position.set(160, 240, 140);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 750;
    const d = 140;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.55);
    rimLight.position.set(-120, 80, -140);
    scene.add(rimLight);

    // Build Aircraft & Initial Route World
    const aircraft = buildAircraft(maxAnisotropyRef.current);
    scene.add(aircraft.root);
    aircraftRef.current = aircraft;

    const world = buildRouteWorld(initialRoute, maxAnisotropyRef.current);
    scene.add(world.group);
    worldRef.current = world;

    const camera = new THREE.PerspectiveCamera(54, width / height, 0.4, 3200);
    _camCurrentPos.set(telemetryRef.current.x - 24, telemetryRef.current.altitude + 7.5, 8);
    _camCurrentLook.set(telemetryRef.current.x + 25, telemetryRef.current.altitude + 2, 0);
    camera.position.copy(_camCurrentPos);
    camera.lookAt(_camCurrentLook);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation & Physics Loop with Software-WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsedSec = 0;
    let uiSyncAccum = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      elapsedSec += dt;
      uiSyncAccum += dt;

      const curPhase = phaseRef.current;
      let curTel = telemetryRef.current;
      const demoId = activeDemoRef.current;

      if (
        curPhase === 'TAKEOFF_ROLL' ||
        curPhase === 'FLYING' ||
        curPhase === 'TOUCHDOWN_ROLL'
      ) {
        if (demoId) {
          const cmd = computeAutoPilotCommand(demoId, curTel, curPhase);
          const nextPitch =
            curTel.pitchDeg +
            (cmd.targetPitch - curTel.pitchDeg) * clamp(dt * 3.8, 0, 1);
          const nextThrottle =
            curTel.throttle +
            (cmd.targetThrottle - curTel.throttle) * clamp(dt * 4.5, 0, 1);
          curTel = {
            ...curTel,
            pitchDeg: nextPitch,
            throttle: nextThrottle,
            brakeActive: cmd.brake,
          };
          setDemoNarration(cmd.narration);
        }

        const effectiveMode = demoId
          ? DEMO_SCENARIOS[demoId].flightMode
          : flightModeRef.current;

        const step = stepFlightPhysics(
          curTel,
          curPhase,
          missionRef.current,
          effectiveMode,
          routeRef.current,
          demoId ? DEMO_SCENARIOS[demoId].shortLabel : pilotRef.current,
          dt,
          elapsedSec
        );

        curTel = step.telemetry;
        telemetryRef.current = curTel;

        if (step.enteredStall) playStallAlert(mutedRef.current);
        if (step.justTouchedDown || step.justLiftedOff) {
          playControlBeep(mutedRef.current, true);
        }

        if (step.phase !== phaseRef.current) {
          phaseRef.current = step.phase;
          setPhase(step.phase);
        }

        if (step.result) {
          setTelemetry(curTel);
          setLastResult(step.result);
          if (!demoId) {
            onRecordAttempt(step.result);
          }
          playLandingOutcome(
            mutedRef.current,
            step.result.outcome === 'mulus' ||
              step.result.outcome === 'lepas_landas_sukses'
          );
        } else if (uiSyncAccum >= 0.06) {
          // Throttle React HUD state updates ~16Hz while 3D renders full frame rate
          uiSyncAccum = 0;
          setTelemetry(curTel);
        }
      }

      // Update 3D Aircraft Transform & Rig
      const ac = aircraftRef.current;
      if (ac) {
        ac.root.position.set(curTel.x, curTel.altitude, 0);
        ac.bodyGroup.rotation.z = THREE.MathUtils.degToRad(curTel.pitchDeg);
        ac.bodyGroup.rotation.x = THREE.MathUtils.degToRad(curTel.bankDeg);
        ac.updateVisuals({
          throttle: curTel.throttle,
          gearDeployed: curTel.gearDeployed,
          showVectors: showVectorsRef.current,
          forces: curTel.forces,
          altitude: curTel.altitude,
          brakeActive: curTel.brakeActive,
          dt,
        });
      }

      // Move directional sun shadow frustum smoothly with aircraft
      sunLight.position.set(curTel.x + 80, 180, 110);
      sunLight.target.position.set(curTel.x + 25, 0, 0);
      sunLight.target.updateMatrixWorld();

      worldRef.current?.updateWorld(elapsedSec);

      // Smooth Damped Camera Choreography
      const preset = cameraPresetRef.current;
      if (preset === 'cockpit') {
        const pitchRad = THREE.MathUtils.degToRad(curTel.pitchDeg);
        _camDesiredPos.set(
          curTel.x + 5.6,
          curTel.altitude + 2.55 + Math.sin(pitchRad) * 4.5,
          0
        );
        _camLookTarget.set(
          curTel.x + 85,
          curTel.altitude + 2.55 + Math.sin(pitchRad) * 80,
          0
        );
      } else if (preset === 'side') {
        _camDesiredPos.set(curTel.x + 4, curTel.altitude + 5.5, 32);
        _camLookTarget.set(curTel.x + 4, curTel.altitude + 2.0, 0);
      } else {
        // chase cam
        const speedFovBoost = clamp((curTel.speedKmh / 260) * 6, 0, 6);
        camera.fov = THREE.MathUtils.damp(camera.fov, 52 + speedFovBoost, 4, dt);
        camera.updateProjectionMatrix();
        _camDesiredPos.set(curTel.x - 24, curTel.altitude + 7.2, 7.5);
        _camLookTarget.set(curTel.x + 32, curTel.altitude + 1.5, 0);
      }

      const dampRate = preset === 'cockpit' ? 18 : 6.5;
      _camCurrentPos.x = THREE.MathUtils.damp(_camCurrentPos.x, _camDesiredPos.x, dampRate, dt);
      _camCurrentPos.y = THREE.MathUtils.damp(_camCurrentPos.y, _camDesiredPos.y, dampRate, dt);
      _camCurrentPos.z = THREE.MathUtils.damp(_camCurrentPos.z, _camDesiredPos.z, dampRate, dt);

      _camCurrentLook.x = THREE.MathUtils.damp(_camCurrentLook.x, _camLookTarget.x, dampRate, dt);
      _camCurrentLook.y = THREE.MathUtils.damp(_camCurrentLook.y, _camLookTarget.y, dampRate, dt);
      _camCurrentLook.z = THREE.MathUtils.damp(_camCurrentLook.z, _camLookTarget.z, dampRate, dt);

      camera.position.copy(_camCurrentPos);
      camera.lookAt(_camCurrentLook);

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      aircraft.dispose();
      worldRef.current?.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onRecordAttempt]);

  // Swap 3D route terrain & sky atmosphere smoothly when routeId changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const route = FLIGHT_ROUTES[routeId];
    scene.background = new THREE.Color(route.skyHorizonHex);
    scene.fog = new THREE.Fog(route.fogHex, 420, 2250);

    if (worldRef.current) {
      scene.remove(worldRef.current.group);
      worldRef.current.dispose();
    }
    const nextWorld = buildRouteWorld(route, maxAnisotropyRef.current);
    scene.add(nextWorld.group);
    worldRef.current = nextWorld;
  }, [routeId]);

  const activeRoute = FLIGHT_ROUTES[routeId];
  const missionCfg = MISSIONS[missionId];
  const sinkSafe = telemetry.sinkRateMs < MAX_SAFE_SINK_MS;
  const pitchSafe =
    telemetry.pitchDeg >= MIN_SAFE_PITCH_DEG &&
    telemetry.pitchDeg <= MAX_SAFE_PITCH_DEG;
  const speedSafe = telemetry.speedKmh >= STALL_SPEED_KMH;
  const routeProgressPct = clamp((telemetry.x / DEST_RUNWAY_TARGET_X) * 100, 0, 100);

  return (
    <div className="space-y-5">
      {/* 1. Route & Flight Mode Selection Bar */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Compass className="w-4 h-4 text-[#0284C7]" />
            <span>Pilih Rute Penerbangan Nusantara</span>
          </div>

          {/* Flight Mode Toggle: Take-off + Landing vs Landing vs Take-off */}
          <div className="flex flex-wrap items-center gap-1 bg-[#EFF6FF] p-1 rounded-xl">
            {(
              [
                { id: 'takeoff_landing', label: 'Take-off + Landing', icon: PlaneTakeoff },
                { id: 'landing', label: 'Latihan Mendarat', icon: PlaneLanding },
                { id: 'takeoff', label: 'Latihan Lepas Landas', icon: PlaneTakeoff },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = flightMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeFlightMode(m.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#0284C7] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 Inspiring Indonesian Routes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {ROUTE_LIST.map((r) => {
            const active = r.id === routeId;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => onChangeRoute(r.id)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] border-[#0284C7]'
                    : 'bg-[#F8FBFF] border-[#DCE6F2] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0284C7] font-telemetry">
                    {r.originCode} → {r.destCode}
                  </span>
                  <span className="text-[11px] font-telemetry text-slate-500">
                    {r.realDistanceKm} km
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 mt-0.5 truncate">
                  {r.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {r.originAirport} → {r.destAirport}
                </p>
              </button>
            );
          })}
        </div>

        {/* Mission + Demo Examples + Audio/Vector Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#DCE6F2]">
          <div className="flex flex-wrap items-center gap-1 bg-[#EFF6FF] p-1 rounded-lg">
            {(['latihan', 'misi1', 'misi2', 'misi3'] as MissionId[]).map((id) => {
              const active = missionId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeMission(id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-[#0284C7] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {MISSIONS[id].shortTitle}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center gap-1 bg-[#EFF6FF] p-1 rounded-lg">
              {(['lengkap', 'stall', 'keras'] as DemoScenarioId[]).map((dId) => {
                const running =
                  activeDemo === dId &&
                  (phase === 'FLYING' ||
                    phase === 'TAKEOFF_ROLL' ||
                    phase === 'TOUCHDOWN_ROLL');
                return (
                  <button
                    key={dId}
                    type="button"
                    onClick={() => startDemo(dId)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      running
                        ? 'bg-[#0284C7] text-white'
                        : 'text-slate-700 hover:bg-white hover:text-[#0284C7]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{DEMO_SCENARIOS[dId].shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowVectors((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE6F2] bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              {showVectors ? (
                <Eye className="w-3.5 h-3.5 text-[#0284C7]" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>Panah 4 Gaya</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE6F2] bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#0284C7]" />
              )}
              <span>{muted ? 'Bisu' : 'Suara'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pilot & Turn Info Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs sm:text-sm text-slate-600">
        <div>
          <span className="font-semibold text-slate-900">{activeRoute.name}</span>
          <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
          <span>{missionCfg.targetDescription}</span>
        </div>
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#0284C7]" />
          <span>
            Pilot: <strong className="text-slate-900">{pilotName}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            Giliran ke-{Math.min(2, pilotAttemptsSinceTurn + 1)} dari 2
          </span>
          {pilotAttemptsSinceTurn >= 2 && (
            <button
              type="button"
              onClick={onSwitchPilot}
              className="ml-1 px-2.5 py-1 rounded-md bg-amber-600 text-white text-xs font-semibold cursor-pointer"
            >
              Ganti Pilot
            </button>
          )}
        </div>
      </div>

      {/* 2. Full-Width 3D Viewport Stage with Collapsible Bottom Cockpit Dock */}
      <div className="relative w-full h-[540px] sm:h-[620px] rounded-2xl overflow-hidden border border-[#DCE6F2] bg-[#DBEAFE]">
        {/* Isolated Three.js WebGL Mount */}
        <div ref={mountRef} className="w-full h-full" />

        {webglUnavailable && (
          <div className="absolute inset-0 bg-[#EFF6FF] flex items-center justify-center p-6 text-center">
            <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 max-w-md space-y-2">
              <p className="text-base font-bold text-slate-900">
                Tampilan 3D Tidak Tersedia di Perangkat Ini
              </p>
              <p className="text-sm text-slate-600">
                Peramban tidak mendukung WebGL. Coba aktifkan akselerasi grafis atau gunakan peramban modern lainnya.
              </p>
            </div>
          </div>
        )}

        {/* Top HUD Strip (Solid/RGBA, NO backdrop-blur over WebGL) */}
        <div className="absolute top-3 left-3 right-3 z-10 pointer-events-none flex flex-wrap items-start justify-between gap-2">
          <div className="pointer-events-auto bg-slate-900/85 text-white rounded-xl px-3.5 py-2.5 flex flex-wrap items-center gap-4 sm:gap-5 text-xs">
            <div>
              <span className="text-slate-300 block text-[10px]">KECEPATAN</span>
              <span
                className={`font-telemetry text-sm sm:text-base font-bold ${
                  speedSafe || telemetry.onGround ? 'text-white' : 'text-red-400'
                }`}
              >
                {Math.round(telemetry.speedKmh)} km/h
              </span>
            </div>
            <div>
              <span className="text-slate-300 block text-[10px]">KETINGGIAN</span>
              <span className="font-telemetry text-sm sm:text-base font-bold">
                {Math.round(telemetry.altitude)} m
              </span>
            </div>
            <div>
              <span className="text-slate-300 block text-[10px]">LAJU TURUN</span>
              <span
                className={`font-telemetry text-sm sm:text-base font-bold ${
                  sinkSafe ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {telemetry.sinkRateMs.toFixed(1)} m/s
              </span>
            </div>
            <div>
              <span className="text-slate-300 block text-[10px]">HIDUNG</span>
              <span
                className={`font-telemetry text-sm sm:text-base font-bold ${
                  pitchSafe ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {telemetry.pitchDeg.toFixed(0)}°
              </span>
            </div>
            <div>
              <span className="text-slate-300 block text-[10px]">TENAGA</span>
              <span className="font-telemetry text-sm sm:text-base font-bold text-sky-300">
                {Math.round(telemetry.throttle)}%
              </span>
            </div>
          </div>

          {/* Camera Switcher + Route Progress */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="flex items-center gap-1 bg-slate-900/85 p-1 rounded-xl">
              {(
                [
                  { id: 'chase', label: 'Kamera Kejar' },
                  { id: 'cockpit', label: 'Kokpit' },
                  { id: 'side', label: 'Samping' },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraPreset(cam.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    cameraPreset === cam.id
                      ? 'bg-[#0284C7] text-white'
                      : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <Camera className="w-3 h-3" />
                  <span>{cam.label}</span>
                </button>
              ))}
            </div>

            <div className="bg-slate-900/85 text-white rounded-xl px-3 py-1.5 text-[11px] flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-sky-300" />
              <span className="font-telemetry">
                {activeRoute.originCode} → {activeRoute.destCode} ({Math.round(routeProgressPct)}%)
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Alert Banners below HUD */}
        <div className="absolute top-[74px] sm:top-[68px] left-3 right-3 z-10 pointer-events-none flex flex-col items-center gap-2">
          {activeDemo &&
            (phase === 'FLYING' ||
              phase === 'TAKEOFF_ROLL' ||
              phase === 'TOUCHDOWN_ROLL') && (
              <div className="pointer-events-auto bg-[#0284C7] text-white px-4 py-2 rounded-xl shadow-md flex flex-wrap items-center justify-between gap-3 max-w-2xl w-full text-xs sm:text-sm font-medium">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>{DEMO_SCENARIOS[activeDemo].shortLabel}:</strong> {demoNarration}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => resetFlight(missionId, flightMode, false, null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white text-[#0284C7] text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  <Square className="w-3 h-3" />
                  <span>Hentikan</span>
                </button>
              </div>
            )}

          {phase === 'TAKEOFF_ROLL' && !activeDemo && (
            <div className="bg-slate-900/85 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold">
              {telemetry.speedKmh < TAKEOFF_ROTATE_SPEED_KMH
                ? `Lepas Landas: Tekan Tenaga + hingga 80%–100% sampai kecepatan ≥ 165 km/h (${Math.round(telemetry.speedKmh)} km/h)`
                : 'Kecepatan cukup! Tekan Hidung naik (+5° s.d. +10°) untuk mengudara!'}
            </div>
          )}

          {phase === 'FLYING' && telemetry.isStalling && (
            <div className="bg-[#DC2626] text-white px-4 py-2 rounded-xl shadow-md flex items-center gap-2 text-xs sm:text-sm font-semibold">
              <OctagonAlert className="w-4 h-4 shrink-0" />
              <span>
                PERINGATAN STALL! Kecepatan di bawah 150 km/h — Tambah Tenaga (+) dan turunkan hidung!
              </span>
            </div>
          )}

          {phase === 'TOUCHDOWN_ROLL' && !activeDemo && (
            <div className="pointer-events-auto bg-[#059669] text-white px-4 py-2 rounded-xl shadow-md flex items-center gap-3 text-xs sm:text-sm font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Roda menyentuh landasan! Tekan Rem roda (Spasi) untuk berhenti!</span>
              <button
                type="button"
                onClick={() => toggleBrake(true)}
                className="px-2.5 py-1 bg-white text-[#059669] rounded-md text-xs font-bold cursor-pointer"
              >
                Aktifkan Rem
              </button>
            </div>
          )}
        </div>

        {/* READY Overlay */}
        {phase === 'READY' && (
          <div className="absolute inset-0 z-20 bg-slate-900/30 flex items-center justify-center p-4">
            <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 max-w-md w-full text-center shadow-lg space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#0284C7]">
                  {activeRoute.originAirport} → {activeRoute.destAirport}
                </p>
                <h2 className="text-xl font-bold text-slate-900 mt-1 text-balance">
                  {flightMode === 'takeoff_landing'
                    ? 'Siap Terbang Lengkap 3D?'
                    : flightMode === 'takeoff'
                    ? 'Siap Latihan Lepas Landas 3D?'
                    : 'Siap Mendarat di Bandara Tujuan?'}
                </h2>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {flightMode === 'landing'
                  ? 'Atur Hidung dan Tenaga mesin supaya laju turun < 3 m/s, sudut hidung −3° s.d. 14°, dan kecepatan > 150 km/h.'
                  : 'Naikkan Tenaga mesin di landasan hingga ≥ 165 km/h lalu angkat Hidung pesawat untuk lepas landas!'}
              </p>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={startFlight}
                  className="w-full py-3 px-5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Play className="w-5 h-5" />
                  <span>Mulai Penerbangan 3D (Enter)</span>
                </button>

                <button
                  type="button"
                  onClick={() => startDemo('lengkap')}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#EFF6FF] hover:bg-sky-100 border border-sky-200 text-[#0284C7] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Putar Simulasi Contoh (Take-off & Landing)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RESULT Overlay */}
        {(phase === 'LANDED' || phase === 'CRASHED') && lastResult && (
          <div className="absolute inset-0 z-20 bg-slate-900/40 flex items-center justify-center p-4">
            <div className="bg-white border border-[#DCE6F2] rounded-2xl p-5 sm:p-6 max-w-lg w-full shadow-lg space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    {activeRoute.name} · {lastResult.pilotName}
                  </p>
                  <h3
                    className={`text-2xl font-bold mt-0.5 ${
                      lastResult.outcome === 'mulus' ||
                      lastResult.outcome === 'lepas_landas_sukses'
                        ? 'text-[#059669]'
                        : 'text-[#DC2626]'
                    }`}
                  >
                    {formatOutcomeLabel(lastResult.outcome)}
                  </h3>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Skor Akhir</p>
                  <p className="text-2xl font-bold font-telemetry text-slate-900">
                    {lastResult.score}
                    <span className="text-sm font-normal text-slate-500"> / 1.000</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-3 text-center">
                <div>
                  <p className="text-xs text-slate-500">Laju Turun</p>
                  <p className="font-telemetry text-sm font-bold text-slate-900">
                    {lastResult.touchdownSinkRate.toFixed(1)} m/s
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Sudut Hidung</p>
                  <p className="font-telemetry text-sm font-bold text-slate-900">
                    {lastResult.touchdownPitch.toFixed(1)}°
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Kecepatan</p>
                  <p className="font-telemetry text-sm font-bold text-slate-900">
                    {Math.round(lastResult.touchdownSpeed)} km/h
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {lastResult.explanation}
              </p>

              {missionId !== 'latihan' && !activeDemo && (
                <div
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold ${
                    lastResult.missionPassed
                      ? 'bg-emerald-50 text-[#059669] border border-emerald-200'
                      : 'bg-amber-50 text-[#D97706] border border-amber-200'
                  }`}
                >
                  {lastResult.missionPassed ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {lastResult.missionPassed
                      ? `Target ${missionCfg.shortTitle} tercapai!`
                      : `Target ${missionCfg.shortTitle} belum tercapai. Yuk coba lagi!`}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {activeDemo ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        resetFlight(missionId, flightMode, true, null)
                      }
                      className="flex-1 py-2.5 px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      <span>Coba Sendiri Sekarang</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startDemo(activeDemo)}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-[#DCE6F2] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Putar Contoh Lagi</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        resetFlight(missionId, flightMode, true, null)
                      }
                      className="flex-1 py-2.5 px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Terbang Lagi (Enter)</span>
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(loggedIds[lastResult.id])}
                      onClick={() => {
                        onLogToWorksheet(lastResult);
                        setLoggedIds((prev) => ({
                          ...prev,
                          [lastResult.id]: true,
                        }));
                      }}
                      className={`flex-1 py-2.5 px-4 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 border cursor-pointer ${
                        loggedIds[lastResult.id]
                          ? 'bg-emerald-50 text-[#059669] border-emerald-200 cursor-default'
                          : 'bg-white hover:bg-slate-50 text-slate-900 border-[#DCE6F2]'
                      }`}
                    >
                      <ClipboardPlus className="w-4 h-4" />
                      <span>
                        {loggedIds[lastResult.id]
                          ? 'Tercatat di LKS'
                          : 'Catat ke LKS'}
                      </span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Collapsible Bottom Control Dock (Zero Center Occlusion) */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[min(920px,95%)] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="px-3.5 py-1 rounded-t-xl bg-slate-900/90 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Tampilkan Kontrol Kokpit (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Sembunyikan Kontrol (H)</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="w-full bg-white/95 border border-[#DCE6F2] rounded-2xl p-3 shadow-lg space-y-2.5">
              {/* Control Buttons Row */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                <button
                  type="button"
                  onPointerDown={() => startHoldAction(() => adjustPitch(1.5))}
                  onPointerUp={stopHoldAction}
                  onPointerLeave={stopHoldAction}
                  onPointerCancel={stopHoldAction}
                  className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#EFF6FF] hover:bg-sky-100 border border-sky-200 text-slate-900 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 select-none cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4 text-[#0284C7]" />
                  <span>Hidung naik</span>
                </button>

                <button
                  type="button"
                  onPointerDown={() => startHoldAction(() => adjustPitch(-1.5))}
                  onPointerUp={stopHoldAction}
                  onPointerLeave={stopHoldAction}
                  onPointerCancel={stopHoldAction}
                  className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#EFF6FF] hover:bg-sky-100 border border-sky-200 text-slate-900 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 select-none cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4 text-[#0284C7]" />
                  <span>Hidung turun</span>
                </button>

                <button
                  type="button"
                  onPointerDown={() => startHoldAction(() => adjustThrottle(-6))}
                  onPointerUp={stopHoldAction}
                  onPointerLeave={stopHoldAction}
                  onPointerCancel={stopHoldAction}
                  className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#F8FBFF] hover:bg-slate-100 border border-[#DCE6F2] text-slate-900 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 select-none cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 text-slate-700" />
                  <span>Tenaga −</span>
                </button>

                <button
                  type="button"
                  onPointerDown={() => startHoldAction(() => adjustThrottle(6))}
                  onPointerUp={stopHoldAction}
                  onPointerLeave={stopHoldAction}
                  onPointerCancel={stopHoldAction}
                  className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#F8FBFF] hover:bg-slate-100 border border-[#DCE6F2] text-slate-900 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 select-none cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4 text-slate-700" />
                  <span>Tenaga +</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleBrake()}
                  className={`min-h-[44px] px-2.5 py-2 rounded-xl font-semibold text-xs sm:text-sm border transition-colors cursor-pointer ${
                    telemetry.brakeActive
                      ? 'bg-[#DC2626] text-white border-[#DC2626]'
                      : 'bg-white hover:bg-slate-50 text-slate-900 border-[#DCE6F2]'
                  }`}
                >
                  {telemetry.brakeActive ? 'Rem Aktif' : 'Rem roda'}
                </button>

                <button
                  type="button"
                  onClick={() => resetFlight(missionId, flightMode, false, null)}
                  className="min-h-[44px] px-2.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#DCE6F2] text-slate-700 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Ulang</span>
                </button>
              </div>

              {/* 4-Force Live Magnitude Bars */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]">
                {[
                  { label: 'Gaya Angkat (Biru)', val: telemetry.forces.angkat, color: 'bg-[#0284C7]' },
                  { label: 'Gaya Berat (Amber)', val: telemetry.forces.berat, color: 'bg-[#D97706]' },
                  { label: 'Gaya Dorong (Hijau)', val: telemetry.forces.dorong, color: 'bg-[#059669]' },
                  { label: 'Gaya Hambatan (Merah)', val: telemetry.forces.hambatan, color: 'bg-[#DC2626]' },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-slate-700 font-medium">
                      <span className="truncate">{item.label}</span>
                      <span className="font-telemetry font-bold">{item.val}</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.color}`}
                        style={{ width: `${item.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Inspirational Knowledge Card for Active Route */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#DCE6F2] rounded-2xl p-4 space-y-1.5">
          <p className="text-xs font-bold text-[#0284C7]">
            Inspirasi Rute: {activeRoute.name} ({activeRoute.realDistanceKm} km · {activeRoute.flightDurationLabel})
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">
            {activeRoute.inspirationFact}
          </p>
        </div>
        <div className="bg-white border border-[#DCE6F2] rounded-2xl p-4 space-y-1.5">
          <p className="text-xs font-bold text-[#059669]">
            Tips Sains Penerbangan · Angin Depan {activeRoute.headwindKmh + missionCfg.extraHeadwindKmh} km/h
          </p>
          <p className="text-sm text-slate-700 leading-relaxed">
            {activeRoute.scienceTip}
          </p>
        </div>
      </div>

      {/* 4. Recent Attempts History */}
      {recentHistory.length > 0 && (
        <div className="bg-white border border-[#DCE6F2] rounded-2xl p-4">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Riwayat Percobaan Terbaru di Perangkat Ini
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#DCE6F2] text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Waktu</th>
                  <th className="py-2 pr-3 font-semibold">Pilot</th>
                  <th className="py-2 pr-3 font-semibold">Rute</th>
                  <th className="py-2 pr-3 font-semibold">Hasil</th>
                  <th className="py-2 pr-3 font-semibold">Skor</th>
                  <th className="py-2 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE6F2]">
                {recentHistory.slice(0, 6).map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 font-telemetry text-slate-600">
                      {item.timestamp}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">
                      {item.pilotName}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {FLIGHT_ROUTES[item.routeId]?.name ?? 'Makassar → Bali'}
                    </td>
                    <td
                      className={`py-2.5 pr-3 font-semibold ${
                        item.outcome === 'mulus' ||
                        item.outcome === 'lepas_landas_sukses'
                          ? 'text-[#059669]'
                          : 'text-[#DC2626]'
                      }`}
                    >
                      {formatOutcomeLabel(item.outcome)}
                    </td>
                    <td className="py-2.5 pr-3 font-telemetry font-bold text-slate-900">
                      {item.score}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={Boolean(loggedIds[item.id])}
                        onClick={() => {
                          onLogToWorksheet(item);
                          setLoggedIds((prev) => ({ ...prev, [item.id]: true }));
                        }}
                        className="text-xs font-semibold text-[#0284C7] hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer"
                      >
                        {loggedIds[item.id] ? 'Sudah di LKS' : 'Salin ke LKS'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
