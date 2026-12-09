import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  ClipboardCheck,
  ExternalLink,
  Eye,
  Pause,
  Play,
  Plus,
  Printer,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  DIFERENSIASI_GUIDE,
  FOLLOWUP_ACTIVITIES,
  IDENTITAS_RPD,
  PERSIAPAN_GURU,
  PERTEMUAN_FLOWS,
  PROFIL_LULUSAN,
  RUBRIC_CRITERIA,
  RUBRIC_LEVEL_NAMES,
  SAFETY_NOTES,
  TEBAK_CEPAT_SCENARIOS,
  TUJUAN_PEMBELAJARAN,
} from '../data/rpdContent';
import { GroupAssessment, RubricLevel } from '../types/learning';

interface TeacherWorkspaceProps {
  assessments: GroupAssessment[];
  onChangeAssessments: (next: GroupAssessment[]) => void;
  activeGroupName: string;
}

type TeacherSubTab = 'rpd' | 'tebak' | 'rubrik';

export const TeacherWorkspace: React.FC<TeacherWorkspaceProps> = ({
  assessments,
  onChangeAssessments,
  activeGroupName,
}) => {
  const [subTab, setSubTab] = useState<TeacherSubTab>('rpd');
  const [pertemuan, setPertemuan] = useState<1 | 2>(1);
  const [prepChecks, setPrepChecks] = useState<Record<number, boolean>>({});

  // Classroom Phase Timer State
  const [activePhaseId, setActivePhaseId] = useState<string>('p1-memahami');
  const [secondsLeft, setSecondsLeft] = useState<number>(20 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Tebak Cepat Quiz State
  const [quizIndex, setQuizIndex] = useState<number>(0);
  const [revealQuizAnswer, setRevealQuizAnswer] = useState<boolean>(false);

  // Rubric State
  const [newGroupName, setNewGroupName] = useState<string>('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    assessments[0]?.id ?? ''
  );

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const selectPhaseForTimer = (phaseId: string, minutes: number) => {
    setActivePhaseId(phaseId);
    setSecondsLeft(minutes * 60);
    setTimerRunning(false);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentFlows = PERTEMUAN_FLOWS.filter((f) => f.pertemuan === pertemuan);
  const activeScenario = TEBAK_CEPAT_SCENARIOS[quizIndex] ?? TEBAK_CEPAT_SCENARIOS[0];

  const selectedAssessment =
    assessments.find((a) => a.id === selectedGroupId) ?? assessments[0];

  const addAssessmentGroup = () => {
    const name = newGroupName.trim() || `Kelompok ${assessments.length + 1}`;
    const created: GroupAssessment = {
      id: `grp-${Date.now()}`,
      groupName: name,
      memahamiGaya: 3,
      mencatatPercobaan: 3,
      kerjaSama: 3,
      menjelaskanHasil: 3,
      catatanGuru: '',
      updatedAt: new Date().toLocaleDateString('id-ID'),
    };
    const next = [...assessments, created];
    onChangeAssessments(next);
    setSelectedGroupId(created.id);
    setNewGroupName('');
  };

  const updateSelectedAssessment = (patch: Partial<GroupAssessment>) => {
    if (!selectedAssessment) return;
    const next = assessments.map((item) =>
      item.id === selectedAssessment.id
        ? {
            ...item,
            ...patch,
            updatedAt: new Date().toLocaleDateString('id-ID'),
          }
        : item
    );
    onChangeAssessments(next);
  };

  const deleteAssessmentGroup = (id: string) => {
    if (assessments.length <= 1) return;
    const next = assessments.filter((a) => a.id !== id);
    onChangeAssessments(next);
    if (selectedGroupId === id) {
      setSelectedGroupId(next[0].id);
    }
  };

  const calcTotalScore = (a: GroupAssessment) =>
    a.memahamiGaya + a.mencatatPercobaan + a.kerjaSama + a.menjelaskanHasil;

  const describeTotalLevel = (total: number) => {
    if (total >= 14) return 'Sangat Baik';
    if (total >= 11) return 'Baik';
    if (total >= 7) return 'Cukup';
    return 'Perlu Bimbingan';
  };

  return (
    <div className="space-y-6 print-container">
      {/* Sub-navigation bar */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold text-[#0284C7]">
            Ruang Kerja Guru · Fase C (Kelas V–VI SD)
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Panduan RPD, Kuis Kelas & Rubrik Penilaian
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[#EFF6FF] p-1 rounded-xl">
          {[
            { id: 'rpd', label: 'RPD & Timer Kelas', icon: BookOpen },
            { id: 'tebak', label: 'Tebak Cepat & Adaptasi', icon: Sparkles },
            { id: 'rubrik', label: 'Rubrik Penilaian', icon: ClipboardCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as TeacherSubTab)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#0284C7] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: RPD & Classroom Timer */}
      {subTab === 'rpd' && (
        <div className="space-y-6">
          {/* Identity + Live Classroom Timer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">
                A. Identitas & Tujuan Pembelajaran
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-3">
                  <p className="text-xs text-slate-500">Mata Pelajaran</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {IDENTITAS_RPD.mataPelajaran}
                  </p>
                </div>
                <div className="bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-3">
                  <p className="text-xs text-slate-500">Alokasi Waktu & Kelas</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {IDENTITAS_RPD.kelasFase} · {IDENTITAS_RPD.alokasiWaktu}
                  </p>
                </div>
                <div className="bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-3">
                  <p className="text-xs text-slate-500">Pendekatan & Model</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {IDENTITAS_RPD.pendekatan} ({IDENTITAS_RPD.model})
                  </p>
                </div>
                <div className="bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-3">
                  <p className="text-xs text-slate-500">Media Game Referensi</p>
                  <a
                    href={IDENTITAS_RPD.tautanReferensi}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#0284C7] hover:underline mt-0.5 break-all"
                  >
                    <span>Referensi Landing Challenge</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <h3 className="text-sm font-bold text-slate-900">
                  B. Tujuan Pembelajaran
                </h3>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700">
                  {TUJUAN_PEMBELAJARAN.map((t, i) => (
                    <li key={i} className="leading-relaxed">
                      {t}
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Classroom Phase Timer */}
            <div className="lg:col-span-4 bg-white border border-[#DCE6F2] rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#0284C7]" />
                    <span>Pengatur Waktu Kelas</span>
                  </h2>
                  <span className="text-xs font-semibold text-slate-500">
                    Pertemuan {pertemuan}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Klik salah satu tahap pembelajaran di bawah untuk mengatur waktu otomatis.
                </p>
              </div>

              <div className="bg-[#EFF6FF] border border-[#DCE6F2] rounded-2xl py-6 px-4 text-center">
                <p className="text-xs font-semibold text-[#0284C7]">
                  {PERTEMUAN_FLOWS.find((f) => f.id === activePhaseId)?.tahap ?? 'Memahami'}
                </p>
                <p className="font-telemetry text-4xl sm:text-5xl font-bold text-slate-900 mt-1">
                  {formatTimer(secondsLeft)}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{timerRunning ? 'Jeda' : 'Mulai'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const found = PERTEMUAN_FLOWS.find((f) => f.id === activePhaseId);
                    setSecondsLeft((found?.durasiMenit ?? 20) * 60);
                    setTimerRunning(false);
                  }}
                  className="py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-[#DCE6F2] text-slate-700 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>

          {/* Meeting 1 & 2 Activities */}
          <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  E. Alur Kegiatan Pembelajaran (70 Menit / Pertemuan)
                </h2>
                <p className="text-sm text-slate-600">
                  Pilih pertemuan untuk melihat langkah kegiatan, pertanyaan pancingan, dan mengatur timer.
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-[#EFF6FF] p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setPertemuan(1);
                    selectPhaseForTimer('p1-memahami', 20);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    pertemuan === 1
                      ? 'bg-white text-[#0284C7] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pertemuan 1: Mengenal Gaya
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPertemuan(2);
                    selectPhaseForTimer('p2-memahami', 15);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    pertemuan === 2
                      ? 'bg-white text-[#0284C7] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pertemuan 2: Tantangan & Mini Proyek
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {currentFlows.map((flow) => {
                const isTimerActive = activePhaseId === flow.id;
                return (
                  <div
                    key={flow.id}
                    className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 transition-colors ${
                      isTimerActive
                        ? 'bg-[#F8FBFF] border-[#0284C7]'
                        : 'bg-white border-[#DCE6F2]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900">
                          {flow.tahap}
                        </h3>
                        <span className="font-telemetry text-xs font-semibold text-[#0284C7]">
                          {flow.durasiMenit} menit
                        </span>
                      </div>

                      <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
                        {flow.aktivitas.map((act, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {act}
                          </li>
                        ))}
                      </ul>

                      {flow.pertanyaanPancingan && (
                        <div className="bg-[#EFF6FF] rounded-xl p-3 space-y-1">
                          <p className="text-xs font-bold text-[#0284C7]">
                            Pertanyaan Pancingan Guru:
                          </p>
                          {flow.pertanyaanPancingan.map((q, qi) => (
                            <p key={qi} className="text-xs text-slate-700 italic">
                              "{q}"
                            </p>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => selectPhaseForTimer(flow.id, flow.durasiMenit)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        isTimerActive
                          ? 'bg-[#0284C7] text-white border-[#0284C7]'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-[#DCE6F2]'
                      }`}
                    >
                      {isTimerActive ? 'Dipasang di Timer' : `Pasang Timer ${flow.durasiMenit} Menit`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Checklist Persiapan Guru & Profil Lulusan */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">
                D. Checklist Persiapan Guru
              </h2>
              <div className="space-y-2.5">
                {PERSIAPAN_GURU.map((item, idx) => {
                  const checked = Boolean(prepChecks[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setPrepChecks((p) => ({ ...p, [idx]: !checked }))
                      }
                      className="w-full text-left flex items-start gap-3 p-3 rounded-xl bg-[#F8FBFF] border border-[#DCE6F2] hover:border-sky-300 transition-colors cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          checked
                            ? 'bg-[#059669] border-[#059669] text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`text-sm leading-relaxed ${
                          checked ? 'line-through text-slate-400' : 'text-slate-700'
                        }`}
                      >
                        {item}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">
                C. Dimensi Profil Lulusan
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PROFIL_LULUSAN.map((p) => (
                  <div
                    key={p.judul}
                    className="bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-4 space-y-1"
                  >
                    <h3 className="text-sm font-bold text-[#0284C7]">{p.judul}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {p.deskripsi}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Tebak Cepat Gaya & Diferensiasi & Keselamatan */}
      {subTab === 'tebak' && (
        <div className="space-y-6">
          {/* Projector Quick Quiz Game */}
          <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0284C7]">
                  Pertemuan 2 · Kegiatan Pembuka Proyektor
                </p>
                <h2 className="text-xl font-bold text-slate-900">
                  Permainan Tebak Cepat Gaya
                </h2>
              </div>
              <span className="font-telemetry text-sm font-semibold text-slate-600">
                Soal {quizIndex + 1} dari {TEBAK_CEPAT_SCENARIOS.length}
              </span>
            </div>

            <div className="bg-[#EFF6FF] border border-[#DCE6F2] rounded-2xl p-6 space-y-4">
              <p className="text-xs font-semibold text-slate-500">
                Guru membacakan kejadian berikut, siswa menebak gaya mana yang berubah:
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 text-balance">
                "{activeScenario.kejadian}"
              </h3>
              <p className="text-sm text-slate-600">
                Petunjuk kelas: {activeScenario.petunjuk}
              </p>

              {revealQuizAnswer && (
                <div className="bg-white border border-emerald-200 rounded-xl p-4 space-y-1.5">
                  <p className="text-sm font-bold text-[#059669]">
                    Jawaban: {activeScenario.gayaBerubah}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {activeScenario.penjelasan}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setRevealQuizAnswer((r) => !r)}
                className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>
                  {revealQuizAnswer ? 'Sembunyikan Jawaban' : 'Tampilkan Jawaban'}
                </span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuizIndex((i) =>
                      i === 0 ? TEBAK_CEPAT_SCENARIOS.length - 1 : i - 1
                    );
                    setRevealQuizAnswer(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-[#DCE6F2] text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuizIndex((i) => (i + 1) % TEBAK_CEPAT_SCENARIOS.length);
                    setRevealQuizAnswer(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-[#DCE6F2] text-slate-900 text-sm font-semibold cursor-pointer"
                >
                  Soal Berikutnya
                </button>
              </div>
            </div>
          </section>

          {/* Differentiation Guide (Bagian F) */}
          <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-[#0284C7]" />
              <span>F. Penyesuaian untuk Siswa yang Berbeda</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DIFERENSIASI_GUIDE.map((item) => (
                <div
                  key={item.kondisi}
                  className="bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-4 space-y-1.5"
                >
                  <h3 className="text-sm font-bold text-slate-900">{item.kondisi}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.strategi}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Safety Notes & Followup (Bagian I & J) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-[#D97706]" />
                <span>I. Catatan Keselamatan & Penggunaan Layar</span>
              </h2>
              <ul className="space-y-2.5 text-sm text-slate-700 list-disc list-inside">
                {SAFETY_NOTES.map((note, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {note}
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-3">
              <h2 className="text-lg font-bold text-slate-900">
                J. Kegiatan Lanjutan (Opsional)
              </h2>
              <div className="space-y-2.5">
                {FOLLOWUP_ACTIVITIES.map((act) => (
                  <div
                    key={act.judul}
                    className="bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-3"
                  >
                    <p className="text-sm font-bold text-slate-900">{act.judul}</p>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      {act.deskripsi}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: Interactive Rubric Assessment */}
      {subTab === 'rubrik' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">
                G. Asesmen & Rubrik Penilaian Kelompok
              </h2>
              <p className="text-sm text-slate-600">
                Pilih atau tambahkan nama kelompok, lalu klik capaian siswa pada keempat aspek penilaian.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Rekap Nilai</span>
            </button>
          </div>

          {/* Group Selector & Add Group */}
          <div className="bg-white border border-[#DCE6F2] rounded-2xl p-5 space-y-4 no-print">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {assessments.map((grp) => {
                  const active = grp.id === selectedAssessment?.id;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => setSelectedGroupId(grp.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EFF6FF] border-[#0284C7] text-[#0284C7]'
                          : 'bg-white border-[#DCE6F2] text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {grp.groupName} ({calcTotalScore(grp)}/16)
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder={`Kelompok baru (mis. ${activeGroupName})`}
                  className="px-3 py-2 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                />
                <button
                  type="button"
                  onClick={addAssessmentGroup}
                  className="px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah</span>
                </button>
              </div>
            </div>
          </div>

          {/* Active Group Rubric Scorer */}
          {selectedAssessment && (
            <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-5 no-print">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={selectedAssessment.groupName}
                    onChange={(e) =>
                      updateSelectedAssessment({ groupName: e.target.value })
                    }
                    className="text-lg font-bold text-slate-900 bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl px-3 py-1.5 focus:outline-none focus:border-[#0284C7]"
                  />
                  {assessments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteAssessmentGroup(selectedAssessment.id)}
                      aria-label="Hapus kelompok"
                      className="p-2 text-slate-400 hover:text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-xs text-slate-500">Total Skor Rubrik</p>
                  <p className="font-telemetry text-xl font-bold text-[#0284C7]">
                    {calcTotalScore(selectedAssessment)} / 16 ·{' '}
                    <span className="text-slate-900">
                      {describeTotalLevel(calcTotalScore(selectedAssessment))}
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {RUBRIC_CRITERIA.map((aspect) => {
                  const currentVal = selectedAssessment[aspect.id];
                  return (
                    <div
                      key={aspect.id}
                      className="border border-[#DCE6F2] rounded-xl p-4 space-y-2.5"
                    >
                      <p className="text-sm font-bold text-slate-900">{aspect.judul}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {([1, 2, 3, 4] as RubricLevel[]).map((lvl) => {
                          const selected = currentVal === lvl;
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() =>
                                updateSelectedAssessment({ [aspect.id]: lvl })
                              }
                              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#EFF6FF] border-[#0284C7] text-slate-900'
                                  : 'bg-[#F8FBFF] border-[#DCE6F2] text-slate-600 hover:bg-white'
                              }`}
                            >
                              <p
                                className={`text-xs font-bold ${
                                  selected ? 'text-[#0284C7]' : 'text-slate-500'
                                }`}
                              >
                                {lvl}. {RUBRIC_LEVEL_NAMES[lvl]}
                              </p>
                              <p className="text-xs text-slate-700 mt-1 leading-snug">
                                {aspect.levels[lvl]}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Catatan Pengamatan Guru (Formatif / Sumatif)
                </label>
                <textarea
                  rows={2}
                  value={selectedAssessment.catatanGuru}
                  onChange={(e) =>
                    updateSelectedAssessment({ catatanGuru: e.target.value })
                  }
                  placeholder="Contoh: Kelompok aktif berdiskusi dan menjelaskan penyebab stall memakai hasil percobaan 2..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            </div>
          )}

          {/* Printable Summary Table of All Groups */}
          <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 print-break-inside-avoid">
            <h3 className="text-base font-bold text-slate-900 mb-3">
              Rekap Nilai Seluruh Kelompok
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE6F2] text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Kelompok</th>
                    <th className="py-2 pr-3 font-semibold">4 Gaya</th>
                    <th className="py-2 pr-3 font-semibold">Mencatat</th>
                    <th className="py-2 pr-3 font-semibold">Kerja Sama</th>
                    <th className="py-2 pr-3 font-semibold">Menjelaskan</th>
                    <th className="py-2 pr-3 font-semibold">Total</th>
                    <th className="py-2 font-semibold">Catatan Guru</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE6F2]">
                  {assessments.map((grp) => {
                    const total = calcTotalScore(grp);
                    return (
                      <tr key={grp.id}>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">
                          {grp.groupName}
                        </td>
                        <td className="py-2.5 pr-3 font-telemetry">{grp.memahamiGaya}</td>
                        <td className="py-2.5 pr-3 font-telemetry">{grp.mencatatPercobaan}</td>
                        <td className="py-2.5 pr-3 font-telemetry">{grp.kerjaSama}</td>
                        <td className="py-2.5 pr-3 font-telemetry">{grp.menjelaskanHasil}</td>
                        <td className="py-2.5 pr-3 font-telemetry font-bold text-[#0284C7]">
                          {total}/16 ({describeTotalLevel(total)})
                        </td>
                        <td className="py-2.5 text-slate-600">
                          {grp.catatanGuru || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
