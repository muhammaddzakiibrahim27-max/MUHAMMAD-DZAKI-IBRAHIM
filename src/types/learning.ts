export type AppTab = 'simulator' | 'belajar' | 'lks' | 'guru';
export type UserMode = 'siswa' | 'guru';
export type MissionId = 'latihan' | 'misi1' | 'misi2' | 'misi3';
export type FlightMode = 'takeoff_landing' | 'landing' | 'takeoff';
export type RouteId = 'makassar_bali' | 'jakarta_jogja' | 'surabaya_bajo' | 'jayapura_wamena';
export type CameraPreset = 'chase' | 'cockpit' | 'side';

export type FlightPhase =
  | 'READY'
  | 'TAKEOFF_ROLL'
  | 'FLYING'
  | 'TOUCHDOWN_ROLL'
  | 'LANDED'
  | 'CRASHED';

export type LandingOutcome =
  | 'mulus'
  | 'lepas_landas_sukses'
  | 'keras'
  | 'stall'
  | 'melewati_landasan';

export type ForceKey = 'angkat' | 'berat' | 'dorong' | 'hambatan';

export interface ForceMagnitudes {
  angkat: number; // 0..100 visual scale
  berat: number;
  dorong: number;
  hambatan: number;
}

export interface FlightTelemetry {
  x: number; // longitudinal world progress in meters (0..3300)
  altitude: number; // meters above ground (0..380)
  speedKmh: number; // airspeed in km/h
  sinkRateMs: number; // positive = descending m/s, negative = climbing
  pitchDeg: number; // nose angle in degrees (-16..+24)
  bankDeg: number; // subtle visual wing roll for 3D realism
  throttle: number; // 0..100%
  brakeActive: boolean;
  onGround: boolean;
  gearDeployed: boolean;
  isStalling: boolean;
  hasTakenOff: boolean;
  touchdownX: number | null;
  touchdownSinkRate: number | null;
  touchdownPitch: number | null;
  forces: ForceMagnitudes;
  trail: Array<{ x: number; altitude: number }>;
}

export interface FlightResult {
  id: string;
  missionId: MissionId;
  flightMode: FlightMode;
  routeId: RouteId;
  outcome: LandingOutcome;
  score: number; // 0..1000
  touchdownSinkRate: number;
  touchdownPitch: number;
  touchdownSpeed: number;
  withinRunway: boolean;
  missionPassed: boolean;
  explanation: string;
  tenagaKategori: 'kecil' | 'sedang' | 'besar';
  hidungKategori: 'naik' | 'datar' | 'turun';
  pilotName: string;
  timestamp: string;
}

export interface ExperimentLogEntry {
  id: string;
  tenaga: 'kecil' | 'sedang' | 'besar';
  hidung: 'naik' | 'datar' | 'turun';
  hasil: LandingOutcome;
  skor?: number;
  pelajaran: string;
  sumber: 'simulasi' | 'manual';
}

export interface DiagramPlacement {
  atas: ForceKey | null;
  bawah: ForceKey | null;
  depan: ForceKey | null;
  belakang: ForceKey | null;
}

export interface PaperPlaneTrial {
  denganPenjepitJarakCm: string;
  tanpaPenjepitJarakCm: string;
  pengamatanTerbang: string;
  hubunganGaya: string;
}

export interface StudentWorksheet {
  groupName: string;
  pilotNames: string[];
  activePilotIndex: number;
  pilotAttemptsSinceTurn: number;
  diagramPlacement: DiagramPlacement;
  experiments: ExperimentLogEntry[];
  questions: {
    q1: string;
    q2: string;
    q3: string;
  };
  tips: [string, string, string];
  paperPlane: PaperPlaneTrial;
  reflection: {
    learned: string;
    mostFun: string;
    stillConfused: string;
    afterCrash: string;
  };
}

export type RubricLevel = 1 | 2 | 3 | 4;

export interface GroupAssessment {
  id: string;
  groupName: string;
  memahamiGaya: RubricLevel;
  mencatatPercobaan: RubricLevel;
  kerjaSama: RubricLevel;
  menjelaskanHasil: RubricLevel;
  catatanGuru: string;
  updatedAt: string;
}
