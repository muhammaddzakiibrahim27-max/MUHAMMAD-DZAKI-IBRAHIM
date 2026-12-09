import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { FOUR_FORCES } from '../data/rpdContent';
import {
  DiagramPlacement,
  ExperimentLogEntry,
  ForceKey,
  StudentWorksheet,
} from '../types/learning';
import { formatOutcomeLabel } from '../utils/flightPhysics';

interface StudentWorksheetPanelProps {
  worksheet: StudentWorksheet;
  onChange: (updated: StudentWorksheet) => void;
  onResetWorksheet: () => void;
}

const SLOT_META: Array<{
  slot: keyof DiagramPlacement;
  arahLabel: string;
  correctForce: ForceKey;
}> = [
  { slot: 'atas', arahLabel: 'Panah ke Atas', correctForce: 'angkat' },
  { slot: 'bawah', arahLabel: 'Panah ke Bawah', correctForce: 'berat' },
  { slot: 'depan', arahLabel: 'Panah ke Depan', correctForce: 'dorong' },
  { slot: 'belakang', arahLabel: 'Panah ke Belakang', correctForce: 'hambatan' },
];

export const StudentWorksheetPanel: React.FC<StudentWorksheetPanelProps> = ({
  worksheet,
  onChange,
  onResetWorksheet,
}) => {
  const [showDiagramCheck, setShowDiagramCheck] = useState(false);
  const [showQuestionHints, setShowQuestionHints] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const updateDiagram = (slot: keyof DiagramPlacement, val: ForceKey | null) => {
    onChange({
      ...worksheet,
      diagramPlacement: {
        ...worksheet.diagramPlacement,
        [slot]: val,
      },
    });
  };

  const addManualRow = () => {
    const entry: ExperimentLogEntry = {
      id: `manual-${Date.now()}`,
      tenaga: 'sedang',
      hidung: 'datar',
      hasil: 'mulus',
      pelajaran: '',
      sumber: 'manual',
    };
    onChange({
      ...worksheet,
      experiments: [...worksheet.experiments, entry],
    });
  };

  const updateExperimentRow = (
    id: string,
    patch: Partial<ExperimentLogEntry>
  ) => {
    onChange({
      ...worksheet,
      experiments: worksheet.experiments.map((row) =>
        row.id === id ? { ...row, ...patch } : row
      ),
    });
  };

  const removeExperimentRow = (id: string) => {
    onChange({
      ...worksheet,
      experiments: worksheet.experiments.filter((row) => row.id !== id),
    });
  };

  const diagramCorrectCount = SLOT_META.filter(
    (s) => worksheet.diagramPlacement[s.slot] === s.correctForce
  ).length;

  const clipDist = Number(worksheet.paperPlane.denganPenjepitJarakCm);
  const noClipDist = Number(worksheet.paperPlane.tanpaPenjepitJarakCm);
  const hasBothDistances =
    worksheet.paperPlane.denganPenjepitJarakCm.trim() !== '' &&
    worksheet.paperPlane.tanpaPenjepitJarakCm.trim() !== '' &&
    !Number.isNaN(clipDist) &&
    !Number.isNaN(noClipDist);

  return (
    <div className="space-y-6 print-container">
      {/* Header & Print / Reset Bar */}
      <div className="bg-white border border-[#DCE6F2] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#0284C7]">
            Bagian H · Lembar Kerja Siswa (LKS) Digital
          </p>
          <h1 className="text-2xl font-bold text-slate-900">
            Lembar Kerja Percobaan Landing Challenge
          </h1>
          <p className="text-sm text-slate-600">
            Kelompok aktif: <strong className="text-slate-900">{worksheet.groupName}</strong> · Seluruh jawaban otomatis tersimpan di perangkat ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak LKS</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-[#DCE6F2] text-slate-700 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset LKS</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5">
              <span className="text-xs font-semibold text-red-700">Hapus semua isian?</span>
              <button
                type="button"
                onClick={() => {
                  onResetWorksheet();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 bg-[#DC2626] text-white rounded-md text-xs font-semibold cursor-pointer"
              >
                Ya, Hapus
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 rounded-md text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Group Identity Input for Printed Sheet */}
      <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4 print-break-inside-avoid">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Nama Kelompok
          </label>
          <input
            type="text"
            value={worksheet.groupName}
            onChange={(e) => onChange({ ...worksheet, groupName: e.target.value })}
            placeholder="Contoh: Kelompok Elang"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0284C7]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Anggota / Pilot Kelompok (pisahkan dengan koma)
          </label>
          <input
            type="text"
            value={worksheet.pilotNames.join(', ')}
            onChange={(e) => {
              const list = e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
              onChange({
                ...worksheet,
                pilotNames: list.length > 0 ? list : ['Pilot 1'],
                activePilotIndex: 0,
              });
            }}
            placeholder="Misal: Budi, Siti, Andi"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0284C7]"
          />
        </div>
      </section>

      {/* Section 1: Label 4 Forces Diagram */}
      <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-4 print-break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              1. Gambar Pesawat dan Empat Gaya
            </h2>
            <p className="text-sm text-slate-600">
              Pasangkan nama gaya yang tepat untuk setiap arah tanda panah pada pesawat.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDiagramCheck((v) => !v)}
            className="no-print px-4 py-2 rounded-xl bg-[#EFF6FF] hover:bg-sky-100 text-[#0284C7] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            {showDiagramCheck ? 'Sembunyikan Cek' : 'Cek Jawaban'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-4 flex items-center justify-center">
            <svg viewBox="0 0 420 240" className="w-full max-w-[380px] h-auto">
              {/* Up */}
              <line x1="210" y1="120" x2="210" y2="38" stroke="#0284C7" strokeWidth="4" />
              <polygon points="210,28 202,44 218,44" fill="#0284C7" />
              <text x="210" y="20" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0369A1">
                {worksheet.diagramPlacement.atas
                  ? FOUR_FORCES.find((f) => f.key === worksheet.diagramPlacement.atas)?.nama
                  : 'Panah ke Atas (?)'}
              </text>

              {/* Down */}
              <line x1="210" y1="120" x2="210" y2="202" stroke="#D97706" strokeWidth="4" />
              <polygon points="210,212 202,196 218,196" fill="#D97706" />
              <text x="210" y="230" textAnchor="middle" fontSize="12" fontWeight="700" fill="#B45309">
                {worksheet.diagramPlacement.bawah
                  ? FOUR_FORCES.find((f) => f.key === worksheet.diagramPlacement.bawah)?.nama
                  : 'Panah ke Bawah (?)'}
              </text>

              {/* Right (Forward) */}
              <line x1="210" y1="120" x2="328" y2="120" stroke="#059669" strokeWidth="4" />
              <polygon points="340,120 324,112 324,128" fill="#059669" />
              <text x="346" y="124" textAnchor="start" fontSize="11" fontWeight="700" fill="#047857">
                {worksheet.diagramPlacement.depan
                  ? FOUR_FORCES.find((f) => f.key === worksheet.diagramPlacement.depan)?.nama
                  : 'Ke Depan (?)'}
              </text>

              {/* Left (Backward) */}
              <line x1="210" y1="120" x2="92" y2="120" stroke="#DC2626" strokeWidth="4" />
              <polygon points="80,120 96,112 96,128" fill="#DC2626" />
              <text x="74" y="124" textAnchor="end" fontSize="11" fontWeight="700" fill="#B91C1C">
                {worksheet.diagramPlacement.belakang
                  ? FOUR_FORCES.find((f) => f.key === worksheet.diagramPlacement.belakang)?.nama
                  : 'Ke Belakang (?)'}
              </text>

              {/* Plane icon */}
              <path
                d="M168,116 L236,112 Q262,115 262,122 Q260,128 234,128 L168,126 Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="2"
              />
              <path
                d="M170,116 L160,94 L176,94 L186,115 Z"
                fill="#0284C7"
                stroke="#0F172A"
                strokeWidth="1.8"
              />
              <path
                d="M202,122 L222,122 L208,136 L192,136 Z"
                fill="#38BDF8"
                stroke="#0F172A"
                strokeWidth="1.8"
              />
            </svg>
          </div>

          <div className="lg:col-span-6 space-y-3">
            {SLOT_META.map((item) => {
              const selected = worksheet.diagramPlacement[item.slot] ?? '';
              const isCorrect = selected === item.correctForce;
              return (
                <div
                  key={item.slot}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-3"
                >
                  <span className="text-sm font-semibold text-slate-800">
                    {item.arahLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={selected}
                      onChange={(e) =>
                        updateDiagram(
                          item.slot,
                          (e.target.value || null) as ForceKey | null
                        )
                      }
                      className="px-3 py-2 rounded-lg border border-[#DCE6F2] bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0284C7] cursor-pointer"
                    >
                      <option value="">Pilih nama gaya...</option>
                      {FOUR_FORCES.map((f) => (
                        <option key={f.key} value={f.key}>
                          {f.nama}
                        </option>
                      ))}
                    </select>
                    {showDiagramCheck && selected && (
                      <span
                        className={`text-xs font-bold ${
                          isCorrect ? 'text-[#059669]' : 'text-[#DC2626]'
                        }`}
                      >
                        {isCorrect ? 'Benar' : 'Coba lagi'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {showDiagramCheck && (
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 pt-1">
                <CheckCircle2 className="w-4 h-4 text-[#0284C7]" />
                <span>Skor Diagram: {diagramCorrectCount} dari 4 panah tepat.</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Catatan Percobaan di Game */}
      <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              2. Catatan Percobaan di Game
            </h2>
            <p className="text-sm text-slate-600">
              Gunakan tombol <strong>Catat ke LKS</strong> setelah mendarat di simulator, atau tambahkan baris secara manual.
            </p>
          </div>
          <button
            type="button"
            onClick={addManualRow}
            className="no-print px-3.5 py-2 rounded-xl bg-[#EFF6FF] hover:bg-sky-100 text-[#0284C7] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Baris</span>
          </button>
        </div>

        {worksheet.experiments.length === 0 ? (
          <div className="bg-[#F8FBFF] border border-dashed border-[#DCE6F2] rounded-xl p-6 text-center text-sm text-slate-500">
            Belum ada catatan percobaan. Mainkan simulator lalu tekan <strong>Catat ke LKS</strong>, atau tekan <strong>Tambah Baris</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#DCE6F2] text-slate-600">
                  <th className="py-2.5 pr-3 font-semibold">No</th>
                  <th className="py-2.5 pr-3 font-semibold">Tenaga Mesin</th>
                  <th className="py-2.5 pr-3 font-semibold">Hidung</th>
                  <th className="py-2.5 pr-3 font-semibold">Hasil</th>
                  <th className="py-2.5 pr-3 font-semibold min-w-[220px]">
                    Apa yang kamu pelajari?
                  </th>
                  <th className="py-2.5 font-semibold text-right no-print">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE6F2]">
                {worksheet.experiments.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-3 pr-3 font-telemetry font-bold text-slate-700">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 pr-3">
                      <select
                        value={row.tenaga}
                        onChange={(e) =>
                          updateExperimentRow(row.id, {
                            tenaga: e.target.value as ExperimentLogEntry['tenaga'],
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[#DCE6F2] bg-[#F8FBFF] text-slate-900"
                      >
                        <option value="kecil">Kecil</option>
                        <option value="sedang">Sedang</option>
                        <option value="besar">Besar</option>
                      </select>
                    </td>
                    <td className="py-2.5 pr-3">
                      <select
                        value={row.hidung}
                        onChange={(e) =>
                          updateExperimentRow(row.id, {
                            hidung: e.target.value as ExperimentLogEntry['hidung'],
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[#DCE6F2] bg-[#F8FBFF] text-slate-900"
                      >
                        <option value="naik">Naik</option>
                        <option value="datar">Datar</option>
                        <option value="turun">Turun</option>
                      </select>
                    </td>
                    <td className="py-2.5 pr-3">
                      <select
                        value={row.hasil}
                        onChange={(e) =>
                          updateExperimentRow(row.id, {
                            hasil: e.target.value as ExperimentLogEntry['hasil'],
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[#DCE6F2] bg-[#F8FBFF] text-slate-900"
                      >
                        <option value="mulus">Mulus</option>
                        <option value="lepas_landas_sukses">Lepas landas sukses</option>
                        <option value="keras">Keras</option>
                        <option value="stall">Stall</option>
                        <option value="melewati_landasan">Melewati landasan</option>
                      </select>
                      {typeof row.skor === 'number' && (
                        <span className="block text-[11px] font-telemetry text-slate-500 mt-1">
                          Skor: {row.skor} ({formatOutcomeLabel(row.hasil)})
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <input
                        type="text"
                        value={row.pelajaran}
                        onChange={(e) =>
                          updateExperimentRow(row.id, { pelajaran: e.target.value })
                        }
                        placeholder="Tulis kesimpulan dari percobaan ini..."
                        className="w-full px-3 py-1.5 rounded-lg border border-[#DCE6F2] bg-[#F8FBFF] text-slate-900 focus:outline-none focus:border-[#0284C7]"
                      />
                    </td>
                    <td className="py-2.5 text-right no-print">
                      <button
                        type="button"
                        onClick={() => removeExperimentRow(row.id)}
                        aria-label="Hapus baris percobaan"
                        className="p-1.5 text-slate-400 hover:text-[#DC2626] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 3: Pertanyaan Pemahaman */}
      <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-4 print-break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">3. Pertanyaan Pemahaman</h2>
          <button
            type="button"
            onClick={() => setShowQuestionHints((v) => !v)}
            className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>{showQuestionHints ? 'Sembunyikan Petunjuk' : 'Butuh Petunjuk?'}</span>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              a. Apa yang terjadi saat tenaga mesin terlalu kecil?
            </label>
            {showQuestionHints && (
              <p className="text-xs text-[#0284C7] mb-1.5">
                Petunjuk: Amati kecepatan pesawat (km/h) dan besarnya gaya angkat saat tenaga dikurangi.
              </p>
            )}
            <textarea
              rows={2}
              value={worksheet.questions.q1}
              onChange={(e) =>
                onChange({
                  ...worksheet,
                  questions: { ...worksheet.questions, q1: e.target.value },
                })
              }
              placeholder="Tulis jawaban kelompokmu dengan bahasa sendiri..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              b. Apa yang terjadi saat hidung pesawat terlalu naik dan pesawat pelan?
            </label>
            {showQuestionHints && (
              <p className="text-xs text-[#0284C7] mb-1.5">
                Petunjuk: Ingat kejadian saat kecepatan turun di bawah 150 km/h (stall).
              </p>
            )}
            <textarea
              rows={2}
              value={worksheet.questions.q2}
              onChange={(e) =>
                onChange({
                  ...worksheet,
                  questions: { ...worksheet.questions, q2: e.target.value },
                })
              }
              placeholder="Tulis jawaban kelompokmu dengan bahasa sendiri..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              c. Gaya apa yang membuat pesawat turun ke bawah?
            </label>
            {showQuestionHints && (
              <p className="text-xs text-[#0284C7] mb-1.5">
                Petunjuk: Gaya ini selalu menarik benda ke arah bumi.
              </p>
            )}
            <input
              type="text"
              value={worksheet.questions.q3}
              onChange={(e) =>
                onChange({
                  ...worksheet,
                  questions: { ...worksheet.questions, q3: e.target.value },
                })
              }
              placeholder="Nama gaya..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
            />
          </div>
        </div>
      </section>

      {/* Section 4 & Pertemuan 2 Paper Plane Mini Project */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-4 print-break-inside-avoid">
          <div>
            <h2 className="text-lg font-bold text-slate-900">4. Tips Pilot Cilik</h2>
            <p className="text-sm text-slate-600">
              Tuliskan 3 tips andalan kelompokmu agar pendaratan selalu mulus.
            </p>
          </div>
          <div className="space-y-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-[#EFF6FF] text-[#0284C7] font-telemetry font-bold text-sm flex items-center justify-center shrink-0">
                  {index + 1}
                </span>
                <input
                  type="text"
                  value={worksheet.tips[index]}
                  onChange={(e) => {
                    const nextTips = [...worksheet.tips] as [string, string, string];
                    nextTips[index] = e.target.value;
                    onChange({ ...worksheet, tips: nextTips });
                  }}
                  placeholder={`Tips mendarat mulus ke-${index + 1}...`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
                />
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-4 print-break-inside-avoid">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Proyek Mini: Dua Pesawat Kertas (Pertemuan 2)
            </h2>
            <p className="text-sm text-slate-600">
              Bandingkan jarak luncur pesawat kertas dengan penjepit di hidung dan tanpa penjepit.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dengan penjepit (cm)
              </label>
              <input
                type="number"
                value={worksheet.paperPlane.denganPenjepitJarakCm}
                onChange={(e) =>
                  onChange({
                    ...worksheet,
                    paperPlane: {
                      ...worksheet.paperPlane,
                      denganPenjepitJarakCm: e.target.value,
                    },
                  })
                }
                placeholder="Misal: 320"
                className="w-full px-3 py-2 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] font-telemetry text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanpa penjepit (cm)
              </label>
              <input
                type="number"
                value={worksheet.paperPlane.tanpaPenjepitJarakCm}
                onChange={(e) =>
                  onChange({
                    ...worksheet,
                    paperPlane: {
                      ...worksheet.paperPlane,
                      tanpaPenjepitJarakCm: e.target.value,
                    },
                  })
                }
                placeholder="Misal: 240"
                className="w-full px-3 py-2 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] font-telemetry text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
              />
            </div>
          </div>

          {hasBothDistances && (
            <div className="bg-[#EFF6FF] rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800">
              Selisih jarak luncur:{' '}
              <span className="font-telemetry text-[#0284C7]">
                {Math.abs(clipDist - noClipDist)} cm
              </span>{' '}
              ({clipDist > noClipDist
                ? 'pesawat dengan penjepit meluncur lebih jauh'
                : clipDist < noClipDist
                ? 'pesawat tanpa penjepit meluncur lebih jauh'
                : 'jaraknya sama jauh'})
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Hubungan dengan Gaya Berat & Gaya Angkat
            </label>
            <textarea
              rows={2}
              value={worksheet.paperPlane.hubunganGaya}
              onChange={(e) =>
                onChange({
                  ...worksheet,
                  paperPlane: {
                    ...worksheet.paperPlane,
                    hubunganGaya: e.target.value,
                  },
                })
              }
              placeholder="Jelaskan mengapa penjepit di hidung memengaruhi luncuran pesawat..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
            />
          </div>
        </section>
      </div>

      {/* Section 5: Refleksi Akhir */}
      <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 space-y-4 print-break-inside-avoid">
        <h2 className="text-lg font-bold text-slate-900">5. Refleksi Belajar</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Hari ini aku belajar:
            </label>
            <textarea
              rows={2}
              value={worksheet.reflection.learned}
              onChange={(e) =>
                onChange({
                  ...worksheet,
                  reflection: { ...worksheet.reflection, learned: e.target.value },
                })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Yang paling seru:
            </label>
            <textarea
              rows={2}
              value={worksheet.reflection.mostFun}
              onChange={(e) =>
                onChange({
                  ...worksheet,
                  reflection: { ...worksheet.reflection, mostFun: e.target.value },
                })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Yang masih aku bingung:
            </label>
            <textarea
              rows={2}
              value={worksheet.reflection.stillConfused}
              onChange={(e) =>
                onChange({
                  ...worksheet,
                  reflection: {
                    ...worksheet.reflection,
                    stillConfused: e.target.value,
                  },
                })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1">
              Setelah gagal mendarat, aku...
            </label>
            <textarea
              rows={2}
              value={worksheet.reflection.afterCrash}
              onChange={(e) =>
                onChange({
                  ...worksheet,
                  reflection: { ...worksheet.reflection, afterCrash: e.target.value },
                })
              }
              className="w-full px-3.5 py-2 rounded-xl border border-[#DCE6F2] bg-[#F8FBFF] text-sm text-slate-900 focus:outline-none focus:border-[#0284C7]"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
