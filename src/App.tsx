import { useCallback, useEffect, useState } from 'react';
import { GraduationCap, UserCheck, Users } from 'lucide-react';
import { FlightSimulator3D } from './components/FlightSimulator3D';
import { LearnForcesLab } from './components/LearnForcesLab';
import { StudentWorksheetPanel } from './components/StudentWorksheetPanel';
import { TeacherWorkspace } from './components/TeacherWorkspace';
import {
  AppTab,
  ExperimentLogEntry,
  FlightMode,
  FlightResult,
  GroupAssessment,
  MissionId,
  RouteId,
  StudentWorksheet,
  UserMode,
} from './types/learning';
import { formatOutcomeLabel } from './utils/flightPhysics';
import {
  createDefaultWorksheet,
  loadActiveMission,
  loadActiveRoute,
  loadAssessments,
  loadFlightHistory,
  loadFlightMode,
  loadMuted,
  loadWorksheet,
  saveActiveMission,
  saveActiveRoute,
  saveAssessments,
  saveFlightHistory,
  saveFlightMode,
  saveMuted,
  saveWorksheet,
} from './utils/storage';

export default function App() {
  const [userMode, setUserMode] = useState<UserMode>('siswa');
  const [activeTab, setActiveTab] = useState<AppTab>('simulator');
  const [missionId, setMissionId] = useState<MissionId>(() => loadActiveMission());
  const [routeId, setRouteId] = useState<RouteId>(() => loadActiveRoute());
  const [flightMode, setFlightMode] = useState<FlightMode>(() => loadFlightMode());
  const [muted, setMuted] = useState<boolean>(() => loadMuted());
  const [worksheet, setWorksheet] = useState<StudentWorksheet>(() => loadWorksheet());
  const [flightHistory, setFlightHistory] = useState<FlightResult[]>(() =>
    loadFlightHistory()
  );
  const [assessments, setAssessments] = useState<GroupAssessment[]>(() =>
    loadAssessments()
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveWorksheet(worksheet);
  }, [worksheet]);

  useEffect(() => {
    saveFlightHistory(flightHistory);
  }, [flightHistory]);

  useEffect(() => {
    saveAssessments(assessments);
  }, [assessments]);

  useEffect(() => {
    saveActiveMission(missionId);
  }, [missionId]);

  useEffect(() => {
    saveActiveRoute(routeId);
  }, [routeId]);

  useEffect(() => {
    saveFlightMode(flightMode);
  }, [flightMode]);

  useEffect(() => {
    saveMuted(muted);
  }, [muted]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  const activePilotName =
    worksheet.pilotNames[worksheet.activePilotIndex] ??
    worksheet.pilotNames[0] ??
    'Pilot 1';

  const handleModeChange = (mode: UserMode) => {
    setUserMode(mode);
    if (mode === 'guru') {
      setActiveTab('guru');
    } else if (activeTab === 'guru') {
      setActiveTab('simulator');
    }
  };

  const handleRecordAttempt = useCallback((result: FlightResult) => {
    setFlightHistory((prev) => [result, ...prev].slice(0, 25));
    setWorksheet((prev) => ({
      ...prev,
      pilotAttemptsSinceTurn: prev.pilotAttemptsSinceTurn + 1,
    }));
  }, []);

  const handleLogToWorksheet = useCallback(
    (result: FlightResult) => {
      const entry: ExperimentLogEntry = {
        id: `sim-${result.id}`,
        tenaga: result.tenagaKategori,
        hidung: result.hidungKategori,
        hasil: result.outcome,
        skor: result.score,
        pelajaran: `${formatOutcomeLabel(result.outcome)} (skor ${result.score}) — ${result.explanation}`,
        sumber: 'simulasi',
      };
      setWorksheet((prev) => ({
        ...prev,
        experiments: [...prev.experiments, entry],
      }));
      showToast('Hasil percobaan berhasil dicatat ke LKS Siswa.');
    },
    [showToast]
  );

  const handleSwitchPilot = useCallback(() => {
    setWorksheet((prev) => {
      const count = prev.pilotNames.length || 1;
      const nextIdx = (prev.activePilotIndex + 1) % count;
      return {
        ...prev,
        activePilotIndex: nextIdx,
        pilotAttemptsSinceTurn: 0,
      };
    });
  }, []);

  const handleResetWorksheet = useCallback(() => {
    const fresh = createDefaultWorksheet();
    setWorksheet(fresh);
    showToast('Lembar kerja kelompok telah dikosongkan.');
  }, [showToast]);

  const navItems: Array<{ id: AppTab; label: string }> = [
    { id: 'simulator', label: 'Simulator 3D' },
    { id: 'belajar', label: 'Belajar Gaya' },
    { id: 'lks', label: 'LKS Siswa' },
    { id: 'guru', label: 'Panduan Guru' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FBFF] text-slate-900">
      {/* Three-Zone Top Navigation Header */}
      <header className="bg-white border-b border-[#DCE6F2] no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('simulator')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Landing Challenge
          </button>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-semibold"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id === 'guru') setUserMode('guru');
                  }}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#0284C7] text-[#0284C7]'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() =>
                setActiveTab(activeTab === 'simulator' ? 'lks' : 'simulator')
              }
              className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeTab === 'simulator' ? 'Buka LKS' : 'Main Simulator'}
            </button>
          </div>
        </div>

        {/* Mobile Nav Row */}
        <nav
          aria-label="Navigasi seluler"
          className="md:hidden border-t border-[#DCE6F2] px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-semibold"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'guru') setUserMode('guru');
                }}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#0284C7]' : 'text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Workspace Mode & Group Bar (below Top Bar) */}
      <div className="bg-[#EFF6FF] border-b border-[#DCE6F2] no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Role Switcher */}
          <div className="flex items-center gap-1 bg-white border border-[#DCE6F2] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => handleModeChange('siswa')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                userMode === 'siswa'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Mode Siswa</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('guru')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                userMode === 'guru'
                  ? 'bg-[#0284C7] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Mode Guru</span>
            </button>
          </div>

          {/* Active Group & Pilot Controls */}
          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">Kelompok:</span>
              <input
                type="text"
                aria-label="Nama kelompok aktif"
                value={worksheet.groupName}
                onChange={(e) =>
                  setWorksheet((prev) => ({ ...prev, groupName: e.target.value }))
                }
                className="px-2.5 py-1 rounded-lg border border-[#DCE6F2] bg-white text-slate-900 font-semibold w-40 focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#0284C7]" />
              <span className="text-slate-700">
                Pilot: <strong>{activePilotName}</strong>
              </span>
              <button
                type="button"
                onClick={handleSwitchPilot}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-[#DCE6F2] text-xs font-semibold text-[#0284C7] whitespace-nowrap cursor-pointer"
              >
                Ganti Pilot
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'simulator' && (
          <FlightSimulator3D
            missionId={missionId}
            onChangeMission={setMissionId}
            routeId={routeId}
            onChangeRoute={setRouteId}
            flightMode={flightMode}
            onChangeFlightMode={setFlightMode}
            pilotName={activePilotName}
            pilotAttemptsSinceTurn={worksheet.pilotAttemptsSinceTurn}
            onRecordAttempt={handleRecordAttempt}
            onLogToWorksheet={handleLogToWorksheet}
            onSwitchPilot={handleSwitchPilot}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            recentHistory={flightHistory}
          />
        )}

        {activeTab === 'belajar' && (
          <LearnForcesLab
            onGoToSimulator={() => setActiveTab('simulator')}
            onGoToWorksheet={() => setActiveTab('lks')}
          />
        )}

        {activeTab === 'lks' && (
          <StudentWorksheetPanel
            worksheet={worksheet}
            onChange={setWorksheet}
            onResetWorksheet={handleResetWorksheet}
          />
        )}

        {activeTab === 'guru' && (
          <TeacherWorkspace
            assessments={assessments}
            onChangeAssessments={setAssessments}
            activeGroupName={worksheet.groupName}
          />
        )}
      </main>

      {/* Non-blocking Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-xl shadow-lg no-print"
        >
          {toastMessage}
        </div>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-[#DCE6F2] bg-white py-4 px-4 sm:px-6 text-center text-xs text-slate-500 no-print">
        Landing Challenge · Media Belajar IPAS & Informatika Kelas V–VI (Fase C) · Data percobaan dan LKS tersimpan otomatis di perangkat ini.
      </footer>
    </div>
  );
}
