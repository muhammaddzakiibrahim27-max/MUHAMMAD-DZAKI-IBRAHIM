import { FLIGHT_ROUTES } from '../data/flightRoutes';
import {
  FlightMode,
  FlightPhase,
  FlightResult,
  FlightTelemetry,
  LandingOutcome,
  MissionId,
  RouteId,
} from '../types/learning';

// World layout along +X (scaled 3D flight corridor in meters):
// Origin Runway:   0m .. 720m
// Scenic Corridor: 720m .. 2200m
// Dest Runway:     2200m .. 2950m
export const ORIGIN_RUNWAY_START_M = 0;
export const ORIGIN_RUNWAY_END_M = 720;
export const DEST_RUNWAY_START_M = 2200;
export const DEST_RUNWAY_END_M = 2960;
export const DEST_RUNWAY_TARGET_X = 2450;
export const WORLD_END_M = 3350;

export const STALL_SPEED_KMH = 150;
export const TAKEOFF_ROTATE_SPEED_KMH = 165;
export const TAKEOFF_TARGET_ALT_M = 95;
export const MAX_SAFE_SINK_MS = 3.0;
export const MIN_SAFE_PITCH_DEG = -3;
export const MAX_SAFE_PITCH_DEG = 14;

// Keep exported aliases for compatibility
export const RUNWAY_START_M = DEST_RUNWAY_START_M;
export const RUNWAY_END_M = DEST_RUNWAY_END_M;
export const RUNWAY_TARGET_X = DEST_RUNWAY_TARGET_X;

export interface MissionConfig {
  id: MissionId;
  label: string;
  shortTitle: string;
  targetDescription: string;
  minScore: number;
  extraHeadwindKmh: number;
}

export const MISSIONS: Record<MissionId, MissionConfig> = {
  latihan: {
    id: 'latihan',
    label: 'Latihan Bebas',
    shortTitle: 'Latihan',
    targetDescription:
      'Uji coba tombol Tenaga dan Hidung untuk mengamati perubahan 4 gaya pesawat.',
    minScore: 0,
    extraHeadwindKmh: 0,
  },
  misi1: {
    id: 'misi1',
    label: 'Misi 1 · Mudah',
    shortTitle: 'Misi 1 (Mudah)',
    targetDescription:
      'Terbang dan selesaikan pendaratan/lepas landas dengan selamat (skor berapa pun).',
    minScore: 1,
    extraHeadwindKmh: 0,
  },
  misi2: {
    id: 'misi2',
    label: 'Misi 2 · Sedang',
    shortTitle: 'Misi 2 (≥ 650)',
    targetDescription:
      'Kendalikan laju turun dan sudut hidung dengan rapi untuk meraih skor minimal 650.',
    minScore: 650,
    extraHeadwindKmh: 4,
  },
  misi3: {
    id: 'misi3',
    label: 'Misi 3 · Menantang',
    shortTitle: 'Misi 3 (≥ 850)',
    targetDescription:
      'Penerbangan sempurna tepat di zona target dengan skor minimal 850.',
    minScore: 850,
    extraHeadwindKmh: 8,
  },
};

export function createInitialTelemetry(
  missionId: MissionId,
  flightMode: FlightMode = 'takeoff_landing'
): FlightTelemetry {
  if (flightMode === 'takeoff_landing' || flightMode === 'takeoff') {
    return {
      x: 55,
      altitude: 0,
      speedKmh: 0,
      sinkRateMs: 0,
      pitchDeg: 0,
      bankDeg: 0,
      throttle: 0,
      brakeActive: false,
      onGround: true,
      gearDeployed: true,
      isStalling: false,
      hasTakenOff: false,
      touchdownX: null,
      touchdownSinkRate: null,
      touchdownPitch: null,
      forces: computeVisualForces(0, 0, 0, false, false),
      trail: [{ x: 55, altitude: 0 }],
    };
  }

  // Landing mode: start on approach toward Destination Runway (2200m..2960m)
  const startSpeed =
    missionId === 'misi3' ? 210 : missionId === 'misi2' ? 225 : 235;
  const startAlt =
    missionId === 'misi3' ? 235 : missionId === 'misi2' ? 215 : 195;
  const startThrottle =
    missionId === 'misi3' ? 46 : missionId === 'misi2' ? 50 : 56;

  return {
    x: 1120,
    altitude: startAlt,
    speedKmh: startSpeed,
    sinkRateMs: 2.0,
    pitchDeg: -1,
    bankDeg: 0,
    throttle: startThrottle,
    brakeActive: false,
    onGround: false,
    gearDeployed: true,
    isStalling: false,
    hasTakenOff: true,
    touchdownX: null,
    touchdownSinkRate: null,
    touchdownPitch: null,
    forces: computeVisualForces(startSpeed, -1, startThrottle, false, false),
    trail: [{ x: 1120, altitude: startAlt }],
  };
}

export function computeVisualForces(
  speedKmh: number,
  pitchDeg: number,
  throttle: number,
  isStalling: boolean,
  brakeActive: boolean
) {
  const weight = 58;
  const speedRatio = Math.max(0, speedKmh / 220);
  const pitchLiftFactor = 1 + Math.max(-0.4, Math.min(0.65, pitchDeg * 0.036));
  const rawLift = 58 * Math.pow(speedRatio, 1.35) * pitchLiftFactor;
  const angkat = Math.round(
    Math.max(4, Math.min(100, isStalling ? rawLift * 0.45 : rawLift))
  );

  const dorong = Math.round(Math.max(2, Math.min(100, throttle * 0.96)));
  const pitchDrag = Math.max(0, Math.abs(pitchDeg) * 1.35);
  const baseDrag =
    6 + Math.pow(speedRatio, 1.6) * 28 + pitchDrag + (brakeActive ? 34 : 0);
  const hambatan = Math.round(Math.max(6, Math.min(100, baseDrag)));

  return {
    angkat,
    berat: weight,
    dorong,
    hambatan,
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export interface StepOutput {
  telemetry: FlightTelemetry;
  phase: FlightPhase;
  result?: FlightResult;
  justTouchedDown?: boolean;
  justLiftedOff?: boolean;
  enteredStall?: boolean;
}

export function stepFlightPhysics(
  prev: FlightTelemetry,
  phase: FlightPhase,
  missionId: MissionId,
  flightMode: FlightMode,
  routeId: RouteId,
  pilotName: string,
  dtSec: number,
  elapsedSec: number
): StepOutput {
  if (
    phase !== 'TAKEOFF_ROLL' &&
    phase !== 'FLYING' &&
    phase !== 'TOUCHDOWN_ROLL'
  ) {
    return { telemetry: prev, phase };
  }

  const dt = Math.min(dtSec, 0.05);
  const missionCfg = MISSIONS[missionId];
  const routeCfg = FLIGHT_ROUTES[routeId];
  const totalHeadwind = routeCfg.headwindKmh + missionCfg.extraHeadwindKmh;

  // 1. TAKEOFF_ROLL: accelerating along Origin Runway (0..720m)
  if (phase === 'TAKEOFF_ROLL') {
    const thrustAccel = (prev.throttle / 100) * 32;
    const rollingDrag = 3.2 + (prev.speedKmh / 220) * 4.5 + (prev.brakeActive ? 28 : 0);
    const nextSpeed = clamp(prev.speedKmh + (thrustAccel - rollingDrag) * dt * 2.3, 0, 290);
    const nextX = prev.x + (nextSpeed / 3.6) * dt * 1.45;

    // Can lift off once speed >= 165 km/h and nose pitched up >= 3 deg
    const canLiftOff =
      nextSpeed >= TAKEOFF_ROTATE_SPEED_KMH && prev.pitchDeg >= 2.5 && !prev.brakeActive;

    if (canLiftOff) {
      const climbSink = -clamp((prev.pitchDeg - 1.5) * 0.48, 1.2, 5.5);
      const updated: FlightTelemetry = {
        ...prev,
        x: nextX,
        altitude: 1.5,
        speedKmh: nextSpeed,
        sinkRateMs: climbSink,
        onGround: false,
        hasTakenOff: true,
        gearDeployed: true,
        isStalling: false,
        forces: computeVisualForces(nextSpeed, prev.pitchDeg, prev.throttle, false, false),
        trail: [...prev.trail, { x: nextX, altitude: 1.5 }],
      };
      return {
        telemetry: updated,
        phase: 'FLYING',
        justLiftedOff: true,
      };
    }

    // Overran the origin runway without lifting off!
    if (nextX > ORIGIN_RUNWAY_END_M) {
      const result = buildFlightResult({
        outcome: 'melewati_landasan',
        missionId,
        flightMode,
        routeId,
        touchdownX: nextX,
        touchdownSinkRate: 0,
        touchdownPitch: prev.pitchDeg,
        touchdownSpeed: nextSpeed,
        withinRunway: false,
        throttle: prev.throttle,
        pilotName,
        overrideExplanation:
          'Pesawat melewati ujung landasan sebelum berhasil lepas landas! Naikkan Tenaga + hingga 80%–100% dan angkat Hidung (+5° s.d. +10°) setelah kecepatan melewati 165 km/h.',
      });
      return {
        telemetry: { ...prev, x: ORIGIN_RUNWAY_END_M, speedKmh: nextSpeed },
        phase: 'CRASHED',
        result,
      };
    }

    return {
      telemetry: {
        ...prev,
        x: nextX,
        speedKmh: nextSpeed,
        pitchDeg: clamp(prev.pitchDeg, -2, 12),
        bankDeg: 0,
        forces: computeVisualForces(nextSpeed, prev.pitchDeg, prev.throttle, false, prev.brakeActive),
      },
      phase: 'TAKEOFF_ROLL',
    };
  }

  // 2. FLYING phase
  if (phase === 'FLYING') {
    const effectiveAirspeed = Math.max(60, prev.speedKmh + totalHeadwind * 0.4);
    const highPitchPenalty = prev.pitchDeg > 15 && prev.speedKmh < 175;
    const isStalling = prev.speedKmh < STALL_SPEED_KMH || highPitchPenalty;
    const enteredStall = isStalling && !prev.isStalling;

    const thrustAccel = (prev.throttle / 100) * 16.8;
    const speedNorm = prev.speedKmh / 205;
    const inducedDrag = Math.pow(Math.max(0, prev.pitchDeg + 3) / 14, 1.5) * 3.6;
    const parasiticDrag = 3.5 + Math.pow(speedNorm, 2) * 5.0;
    const pitchGravityDrag = Math.sin((prev.pitchDeg * Math.PI) / 180) * 11.2;

    const accelKmhPerSec =
      thrustAccel - parasiticDrag - inducedDrag - pitchGravityDrag;

    const nextSpeed = clamp(prev.speedKmh + accelKmhPerSec * dt * 2.4, 75, 340);

    const liftFactor = isStalling
      ? 0.44 * (effectiveAirspeed / 160)
      : Math.pow(effectiveAirspeed / 205, 1.35) *
        (1 + clamp(prev.pitchDeg, -14, 18) * 0.045);

    const targetSinkRate = isStalling
      ? 7.5 + Math.max(0, (150 - nextSpeed) * 0.08)
      : clamp(
          2.0 - (liftFactor - 0.92) * 11.8 - prev.pitchDeg * 0.3,
          -9.5,
          12.5
        );

    const nextSinkRate =
      prev.sinkRateMs + (targetSinkRate - prev.sinkRateMs) * clamp(dt * 2.9, 0.03, 0.25);

    const nextPitch = isStalling
      ? clamp(prev.pitchDeg - dt * 4.5, -16, 24)
      : prev.pitchDeg;

    const groundSpeedMs = Math.max(14, (nextSpeed - totalHeadwind * 0.3) / 3.6);
    const nextX = prev.x + groundSpeedMs * dt * 1.48;
    const nextAlt = clamp(prev.altitude - nextSinkRate * dt * 2.15, 0, 420);
    const gearDeployed = nextAlt < 95 || nextX < 900 || nextX > DEST_RUNWAY_START_M - 450;

    // Gentle atmospheric breeze roll for 3D realism
    const bankDeg = isStalling
      ? Math.sin(elapsedSec * 7.5) * 14
      : Math.sin(elapsedSec * 1.1) * (1.2 + totalHeadwind * 0.15);

    const shouldSampleTrail =
      prev.trail.length === 0 ||
      Math.abs(nextX - prev.trail[prev.trail.length - 1].x) >= 26;

    const nextTrail = shouldSampleTrail
      ? [...prev.trail.slice(-110), { x: nextX, altitude: Math.max(0, nextAlt) }]
      : prev.trail;

    // Check TAKEOFF_ONLY mode completion!
    if (
      flightMode === 'takeoff' &&
      prev.hasTakenOff &&
      nextAlt >= TAKEOFF_TARGET_ALT_M &&
      nextSpeed >= STALL_SPEED_KMH + 15 &&
      !isStalling
    ) {
      const climbRateBonus = Math.round(clamp((-nextSinkRate / 5) * 200, 0, 200));
      const speedBonus = Math.round(clamp(((nextSpeed - 150) / 100) * 180, 0, 180));
      const pitchBonus = Math.round(clamp(120 - Math.abs(nextPitch - 7) * 12, 0, 120));
      const score = clamp(500 + climbRateBonus + speedBonus + pitchBonus, 550, 1000);
      const result = buildFlightResult({
        outcome: 'lepas_landas_sukses',
        missionId,
        flightMode,
        routeId,
        touchdownX: nextX,
        touchdownSinkRate: nextSinkRate,
        touchdownPitch: nextPitch,
        touchdownSpeed: nextSpeed,
        withinRunway: true,
        throttle: prev.throttle,
        pilotName,
        overrideScore: score,
        overrideExplanation: `Lepas landas berhasil dari ${routeCfg.originAirport}! Gaya Dorong mesin mempercepat pesawat hingga sayap menghasilkan Gaya Angkat yang kuat dan membawamu naik dengan aman.`,
      });
      return {
        telemetry: {
          ...prev,
          x: nextX,
          altitude: nextAlt,
          speedKmh: nextSpeed,
          sinkRateMs: nextSinkRate,
          pitchDeg: nextPitch,
          bankDeg,
          gearDeployed,
          forces: computeVisualForces(nextSpeed, nextPitch, prev.throttle, false, false),
          trail: nextTrail,
        },
        phase: 'LANDED',
        result,
      };
    }

    // Check ground contact
    if (nextAlt <= 0) {
      const onOriginRunway =
        nextX >= ORIGIN_RUNWAY_START_M && nextX <= ORIGIN_RUNWAY_END_M;
      const onDestRunway =
        nextX >= DEST_RUNWAY_START_M && nextX <= DEST_RUNWAY_END_M;
      const withinRunway =
        flightMode === 'takeoff' ? onOriginRunway : onDestRunway;

      const safeSink = nextSinkRate < MAX_SAFE_SINK_MS;
      const safePitch =
        nextPitch >= MIN_SAFE_PITCH_DEG && nextPitch <= MAX_SAFE_PITCH_DEG;
      const safeSpeed = nextSpeed >= STALL_SPEED_KMH - 5;

      const touchdownTelemetry: FlightTelemetry = {
        ...prev,
        x: nextX,
        altitude: 0,
        speedKmh: nextSpeed,
        sinkRateMs: nextSinkRate,
        pitchDeg: nextPitch,
        bankDeg: 0,
        onGround: true,
        gearDeployed: true,
        isStalling,
        touchdownX: nextX,
        touchdownSinkRate: nextSinkRate,
        touchdownPitch: nextPitch,
        forces: computeVisualForces(
          nextSpeed,
          nextPitch,
          prev.throttle,
          isStalling,
          prev.brakeActive
        ),
        trail: [...nextTrail, { x: nextX, altitude: 0 }],
      };

      // If in takeoff-only mode and touched back down hard or stalled
      if (flightMode === 'takeoff') {
        const result = buildFlightResult({
          outcome: isStalling || !safeSpeed ? 'stall' : 'keras',
          missionId,
          flightMode,
          routeId,
          touchdownX: nextX,
          touchdownSinkRate: nextSinkRate,
          touchdownPitch: nextPitch,
          touchdownSpeed: nextSpeed,
          withinRunway,
          throttle: prev.throttle,
          pilotName,
        });
        return {
          telemetry: touchdownTelemetry,
          phase: 'CRASHED',
          result,
        };
      }

      if (onDestRunway && safeSink && safePitch && safeSpeed) {
        return {
          telemetry: {
            ...touchdownTelemetry,
            pitchDeg: Math.min(nextPitch, 4),
            sinkRateMs: 0,
          },
          phase: 'TOUCHDOWN_ROLL',
          justTouchedDown: true,
        };
      }

      const outcome: LandingOutcome =
        nextX > DEST_RUNWAY_END_M
          ? 'melewati_landasan'
          : isStalling || !safeSpeed
          ? 'stall'
          : 'keras';

      const result = buildFlightResult({
        outcome,
        missionId,
        flightMode,
        routeId,
        touchdownX: nextX,
        touchdownSinkRate: nextSinkRate,
        touchdownPitch: nextPitch,
        touchdownSpeed: nextSpeed,
        withinRunway: onDestRunway,
        throttle: prev.throttle,
        pilotName,
      });

      return {
        telemetry: touchdownTelemetry,
        phase: 'CRASHED',
        result,
      };
    }

    if (nextX > WORLD_END_M) {
      const result = buildFlightResult({
        outcome: 'melewati_landasan',
        missionId,
        flightMode,
        routeId,
        touchdownX: nextX,
        touchdownSinkRate: nextSinkRate,
        touchdownPitch: nextPitch,
        touchdownSpeed: nextSpeed,
        withinRunway: false,
        throttle: prev.throttle,
        pilotName,
      });
      return {
        telemetry: {
          ...prev,
          x: WORLD_END_M,
          altitude: nextAlt,
          speedKmh: nextSpeed,
          sinkRateMs: nextSinkRate,
          pitchDeg: nextPitch,
          bankDeg: 0,
          isStalling,
          forces: computeVisualForces(nextSpeed, nextPitch, prev.throttle, isStalling, false),
          trail: nextTrail,
        },
        phase: 'CRASHED',
        result,
      };
    }

    return {
      telemetry: {
        ...prev,
        x: nextX,
        altitude: nextAlt,
        speedKmh: nextSpeed,
        sinkRateMs: nextSinkRate,
        pitchDeg: nextPitch,
        bankDeg,
        gearDeployed,
        isStalling,
        forces: computeVisualForces(nextSpeed, nextPitch, prev.throttle, isStalling, false),
        trail: nextTrail,
      },
      phase: 'FLYING',
      enteredStall,
    };
  }

  // 3. TOUCHDOWN_ROLL phase: rolling on Destination Runway, waiting for braking
  const brakeDecel = prev.brakeActive ? 46 : 11;
  const throttlePush = (prev.throttle / 100) * 14;
  const nextSpeed = Math.max(0, prev.speedKmh + (throttlePush - brakeDecel) * dt * 1.9);
  const nextPitch = prev.pitchDeg + (0 - prev.pitchDeg) * clamp(dt * 4, 0, 1);
  const nextX = prev.x + (nextSpeed / 3.6) * dt * 1.38;

  const updated: FlightTelemetry = {
    ...prev,
    x: nextX,
    altitude: 0,
    speedKmh: nextSpeed,
    sinkRateMs: 0,
    pitchDeg: nextPitch,
    bankDeg: 0,
    onGround: true,
    gearDeployed: true,
    isStalling: false,
    forces: computeVisualForces(nextSpeed, nextPitch, prev.throttle, false, prev.brakeActive),
  };

  if (nextX > DEST_RUNWAY_END_M) {
    const result = buildFlightResult({
      outcome: 'melewati_landasan',
      missionId,
      flightMode,
      routeId,
      touchdownX: prev.touchdownX ?? nextX,
      touchdownSinkRate: prev.touchdownSinkRate ?? 1.5,
      touchdownPitch: prev.touchdownPitch ?? 3,
      touchdownSpeed: nextSpeed,
      withinRunway: false,
      throttle: prev.throttle,
      pilotName,
    });
    return {
      telemetry: updated,
      phase: 'CRASHED',
      result,
    };
  }

  if (nextSpeed <= 16) {
    const result = buildFlightResult({
      outcome: 'mulus',
      missionId,
      flightMode,
      routeId,
      touchdownX: prev.touchdownX ?? DEST_RUNWAY_TARGET_X,
      touchdownSinkRate: prev.touchdownSinkRate ?? 1.4,
      touchdownPitch: prev.touchdownPitch ?? 4,
      touchdownSpeed: prev.speedKmh,
      withinRunway: true,
      throttle: prev.throttle,
      pilotName,
    });
    return {
      telemetry: { ...updated, speedKmh: 0 },
      phase: 'LANDED',
      result,
    };
  }

  return {
    telemetry: updated,
    phase: 'TOUCHDOWN_ROLL',
  };
}

function buildFlightResult(params: {
  outcome: LandingOutcome;
  missionId: MissionId;
  flightMode: FlightMode;
  routeId: RouteId;
  touchdownX: number;
  touchdownSinkRate: number;
  touchdownPitch: number;
  touchdownSpeed: number;
  withinRunway: boolean;
  throttle: number;
  pilotName: string;
  overrideScore?: number;
  overrideExplanation?: string;
}): FlightResult {
  const {
    outcome,
    missionId,
    flightMode,
    routeId,
    touchdownX,
    touchdownSinkRate,
    touchdownPitch,
    touchdownSpeed,
    withinRunway,
    throttle,
    pilotName,
    overrideScore,
    overrideExplanation,
  } = params;

  const routeCfg = FLIGHT_ROUTES[routeId];
  let score = overrideScore ?? 0;
  let explanation = overrideExplanation ?? '';

  if (!overrideExplanation) {
    if (outcome === 'mulus') {
      const base = 520;
      const sinkBonus = Math.round(
        clamp(1 - Math.abs(touchdownSinkRate) / MAX_SAFE_SINK_MS, 0, 1) * 240
      );
      const idealPitch = 4.5;
      const pitchDiff = Math.abs(touchdownPitch - idealPitch);
      const pitchBonus = Math.round(clamp(1 - pitchDiff / 10, 0, 1) * 140);
      const targetDist = Math.abs(touchdownX - DEST_RUNWAY_TARGET_X);
      const targetBonus = Math.round(clamp(1 - targetDist / 400, 0, 1) * 100);
      score = clamp(base + sinkBonus + pitchBonus + targetBonus, 400, 1000);

      explanation =
        score >= 850
          ? `Pendaratan sempurna di ${routeCfg.destAirport}! Kecepatan aman di atas 150 km/h, laju turun sangat lembut, hidung terangkat pas, dan rem roda menghentikan pesawat di landasan.`
          : `Pesawat mendarat mulus dan selamat di ${routeCfg.destCity}! Kamu berhasil menyeimbangkan gaya angkat dan gaya berat hingga roda menyentuh aspal.`;
    } else if (outcome === 'stall') {
      score = Math.round(clamp(touchdownSpeed * 1.1, 60, 220));
      explanation =
        'Pesawat mengalami stall karena kecepatan turun di bawah 150 km/h (atau hidung terlalu tinggi saat pelan). Gaya angkat berkurang drastis sehingga gaya berat menarik pesawat jatuh.';
    } else if (outcome === 'melewati_landasan') {
      score = Math.round(
        clamp(280 - Math.max(0, touchdownX - DEST_RUNWAY_END_M) * 0.4, 80, 340)
      );
      explanation =
        'Pesawat melewati ujung landasan! Kurangi tenaga mesin lebih awal sebelum mendarat dan segera tekan Rem roda setelah menyentuh aspal.';
    } else {
      score = Math.round(clamp(320 - Math.abs(touchdownSinkRate) * 28, 70, 380));
      if (!withinRunway) {
        explanation =
          'Roda pesawat menyentuh tanah sebelum masuk area landasan tujuan. Jaga gaya dorong dan hidung agar pesawat meluncur sampai garis landasan.';
      } else if (touchdownSinkRate >= MAX_SAFE_SINK_MS) {
        explanation = `Pendaratan terlalu keras (laju turun ${touchdownSinkRate.toFixed(1)} m/s, batas aman di bawah 3,0 m/s). Angkat hidung sedikit sebelum menyentuh aspal untuk memperbesar gaya angkat.`;
      } else {
        explanation = `Sudut hidung saat mendarat (${touchdownPitch.toFixed(1)}°) di luar batas aman (−3° sampai 14°). Atur sudut hidung agar roda belakang menyentuh landasan lebih dulu.`;
      }
    }
  }

  const missionCfg = MISSIONS[missionId];
  const isSuccessOutcome =
    outcome === 'mulus' || outcome === 'lepas_landas_sukses';
  const missionPassed = isSuccessOutcome && score >= missionCfg.minScore;

  const tenagaKategori: 'kecil' | 'sedang' | 'besar' =
    throttle < 35 ? 'kecil' : throttle <= 70 ? 'sedang' : 'besar';
  const hidungKategori: 'naik' | 'datar' | 'turun' =
    touchdownPitch > 3 ? 'naik' : touchdownPitch < -2 ? 'turun' : 'datar';

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    missionId,
    flightMode,
    routeId,
    outcome,
    score,
    touchdownSinkRate,
    touchdownPitch,
    touchdownSpeed,
    withinRunway,
    missionPassed,
    explanation,
    tenagaKategori,
    hidungKategori,
    pilotName,
    timestamp: new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

export function formatOutcomeLabel(outcome: LandingOutcome): string {
  switch (outcome) {
    case 'mulus':
      return 'Mendarat Mulus';
    case 'lepas_landas_sukses':
      return 'Lepas Landas Sukses';
    case 'keras':
      return 'Mendarat Keras';
    case 'stall':
      return 'Stall (Kehilangan Daya Angkat)';
    case 'melewati_landasan':
      return 'Melewati Landasan';
  }
}
