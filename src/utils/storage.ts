import {
  FlightMode,
  FlightResult,
  GroupAssessment,
  MissionId,
  RouteId,
  StudentWorksheet,
} from '../types/learning';

const KEYS = {
  WORKSHEET: 'lc_rpd_worksheet_v1',
  FLIGHT_HISTORY: 'lc_rpd_flight_history_v1',
  ASSESSMENTS: 'lc_rpd_assessments_v1',
  MISSION: 'lc_rpd_active_mission_v1',
  ROUTE: 'lc_rpd_active_route_v1',
  FLIGHT_MODE: 'lc_rpd_flight_mode_v1',
  MUTED: 'lc_rpd_muted_v1',
};

export function createDefaultWorksheet(): StudentWorksheet {
  return {
    groupName: 'Kelompok Garuda',
    pilotNames: ['Pilot 1', 'Pilot 2', 'Pilot 3'],
    activePilotIndex: 0,
    pilotAttemptsSinceTurn: 0,
    diagramPlacement: {
      atas: null,
      bawah: null,
      depan: null,
      belakang: null,
    },
    experiments: [],
    questions: {
      q1: '',
      q2: '',
      q3: '',
    },
    tips: ['', '', ''],
    paperPlane: {
      denganPenjepitJarakCm: '',
      tanpaPenjepitJarakCm: '',
      pengamatanTerbang: '',
      hubunganGaya: '',
    },
    reflection: {
      learned: '',
      mostFun: '',
      stillConfused: '',
      afterCrash: '',
    },
  };
}

export function createDefaultAssessments(): GroupAssessment[] {
  return [
    {
      id: 'grp-1',
      groupName: 'Kelompok Garuda',
      memahamiGaya: 3,
      mencatatPercobaan: 3,
      kerjaSama: 3,
      menjelaskanHasil: 3,
      catatanGuru: '',
      updatedAt: new Date().toLocaleDateString('id-ID'),
    },
  ];
}

export function loadWorksheet(): StudentWorksheet {
  try {
    const raw = localStorage.getItem(KEYS.WORKSHEET);
    if (!raw) return createDefaultWorksheet();
    const parsed = JSON.parse(raw);
    return { ...createDefaultWorksheet(), ...parsed };
  } catch {
    return createDefaultWorksheet();
  }
}

export function saveWorksheet(data: StudentWorksheet) {
  try {
    localStorage.setItem(KEYS.WORKSHEET, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function loadFlightHistory(): FlightResult[] {
  try {
    const raw = localStorage.getItem(KEYS.FLIGHT_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFlightHistory(history: FlightResult[]) {
  try {
    localStorage.setItem(KEYS.FLIGHT_HISTORY, JSON.stringify(history.slice(0, 25)));
  } catch {
    // ignore
  }
}

export function loadAssessments(): GroupAssessment[] {
  try {
    const raw = localStorage.getItem(KEYS.ASSESSMENTS);
    if (!raw) return createDefaultAssessments();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : createDefaultAssessments();
  } catch {
    return createDefaultAssessments();
  }
}

export function saveAssessments(list: GroupAssessment[]) {
  try {
    localStorage.setItem(KEYS.ASSESSMENTS, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadActiveMission(): MissionId {
  try {
    const raw = localStorage.getItem(KEYS.MISSION);
    if (raw === 'latihan' || raw === 'misi1' || raw === 'misi2' || raw === 'misi3') {
      return raw;
    }
    return 'misi1';
  } catch {
    return 'misi1';
  }
}

export function saveActiveMission(mission: MissionId) {
  try {
    localStorage.setItem(KEYS.MISSION, mission);
  } catch {
    // ignore
  }
}

export function loadActiveRoute(): RouteId {
  try {
    const raw = localStorage.getItem(KEYS.ROUTE);
    if (
      raw === 'makassar_bali' ||
      raw === 'jakarta_jogja' ||
      raw === 'surabaya_bajo' ||
      raw === 'jayapura_wamena'
    ) {
      return raw;
    }
    return 'makassar_bali';
  } catch {
    return 'makassar_bali';
  }
}

export function saveActiveRoute(route: RouteId) {
  try {
    localStorage.setItem(KEYS.ROUTE, route);
  } catch {
    // ignore
  }
}

export function loadFlightMode(): FlightMode {
  try {
    const raw = localStorage.getItem(KEYS.FLIGHT_MODE);
    if (raw === 'takeoff_landing' || raw === 'landing' || raw === 'takeoff') {
      return raw;
    }
    return 'takeoff_landing';
  } catch {
    return 'takeoff_landing';
  }
}

export function saveFlightMode(mode: FlightMode) {
  try {
    localStorage.setItem(KEYS.FLIGHT_MODE, mode);
  } catch {
    // ignore
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(KEYS.MUTED) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean) {
  try {
    localStorage.setItem(KEYS.MUTED, muted ? 'true' : 'false');
  } catch {
    // ignore
  }
}
