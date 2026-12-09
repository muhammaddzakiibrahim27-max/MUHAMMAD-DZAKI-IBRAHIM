import React, { useState } from 'react';
import { ArrowRight, Compass, Info, Plane } from 'lucide-react';
import { FOLLOWUP_ACTIVITIES, FOUR_FORCES } from '../data/rpdContent';
import { ForceKey } from '../types/learning';
import { computeVisualForces } from '../utils/flightPhysics';

interface LearnForcesLabProps {
  onGoToSimulator: () => void;
  onGoToWorksheet: () => void;
}

export const LearnForcesLab: React.FC<LearnForcesLabProps> = ({
  onGoToSimulator,
  onGoToWorksheet,
}) => {
  const [selectedForce, setSelectedForce] = useState<ForceKey>('angkat');
  const [testThrottle, setTestThrottle] = useState<number>(60);
  const [testPitch, setTestPitch] = useState<number>(4);

  const simulatedSpeed = Math.round(115 + testThrottle * 1.45 - Math.max(0, testPitch) * 2.2);
  const isStallDemo = simulatedSpeed < 150 || (testPitch > 15 && simulatedSpeed < 175);
  const forces = computeVisualForces(
    simulatedSpeed,
    testPitch,
    testThrottle,
    isStallDemo,
    false
  );

  const activeForceDetail =
    FOUR_FORCES.find((f) => f.key === selectedForce) ?? FOUR_FORCES[0];

  return (
    <div className="space-y-8">
      {/* Intro Question Banner */}
      <section className="bg-white border border-[#DCE6F2] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-[#0284C7]">
            IPAS Kelas V–VI · Fase C · Eksplorasi Konsep
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            Pesawat Itu Berat Sekali. Kenapa Tidak Jatuh?
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Saat terbang di udara, pesawat dipengaruhi oleh empat gaya yang saling tarik-menarik dan dorong-mendorong. Coba atur tenaga mesin dan sudut hidung di bawah ini untuk melihat bagaimana keempat gaya bekerja bersama!
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={onGoToSimulator}
            className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Coba di Simulator</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onGoToWorksheet}
            className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-[#DCE6F2] text-slate-800 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            Buka LKS Siswa
          </button>
        </div>
      </section>

      {/* Interactive Two-Zone Force Lab */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive SVG Plane + Clickable 4 Forces */}
        <div className="lg:col-span-7 bg-white border border-[#DCE6F2] rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Laboratorium Mini Empat Gaya
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Klik salah satu panah gaya pada pesawat atau atur penggeser di sebelah kanan.
              </p>
            </div>
            <div className="text-right font-telemetry text-xs sm:text-sm">
              <span className="text-slate-500">Perkiraan Kecepatan: </span>
              <strong className={isStallDemo ? 'text-[#DC2626]' : 'text-slate-900'}>
                {simulatedSpeed} km/h
              </strong>
            </div>
          </div>

          <div className="relative rounded-xl bg-gradient-to-b from-[#BAE6FD] via-[#E0F2FE] to-[#F8FBFF] border border-[#DCE6F2] p-4 flex items-center justify-center min-h-[290px]">
            <svg
              viewBox="0 0 520 280"
              className="w-full max-w-[500px] h-auto overflow-visible"
              role="img"
              aria-label="Diagram interaktif empat gaya pada pesawat"
            >
              {/* Lift Arrow (Up) */}
              <g
                onClick={() => setSelectedForce('angkat')}
                className="cursor-pointer"
              >
                <line
                  x1="260"
                  y1="140"
                  x2="260"
                  y2={140 - (36 + forces.angkat * 0.72)}
                  stroke="#0284C7"
                  strokeWidth={selectedForce === 'angkat' ? 7 : 5}
                  strokeLinecap="round"
                />
                <polygon
                  points={`260,${140 - (46 + forces.angkat * 0.72)} 251,${
                    140 - (30 + forces.angkat * 0.72)
                  } 269,${140 - (30 + forces.angkat * 0.72)}`}
                  fill="#0284C7"
                />
                <text
                  x="274"
                  y={140 - (24 + forces.angkat * 0.72)}
                  fill="#0369A1"
                  fontSize="13"
                  fontWeight="700"
                >
                  Gaya Angkat ({forces.angkat})
                </text>
              </g>

              {/* Weight Arrow (Down) */}
              <g
                onClick={() => setSelectedForce('berat')}
                className="cursor-pointer"
              >
                <line
                  x1="260"
                  y1="140"
                  x2="260"
                  y2={140 + (36 + forces.berat * 0.72)}
                  stroke="#D97706"
                  strokeWidth={selectedForce === 'berat' ? 7 : 5}
                  strokeLinecap="round"
                />
                <polygon
                  points={`260,${140 + (46 + forces.berat * 0.72)} 251,${
                    140 + (30 + forces.berat * 0.72)
                  } 269,${140 + (30 + forces.berat * 0.72)}`}
                  fill="#D97706"
                />
                <text
                  x="274"
                  y={140 + (36 + forces.berat * 0.72)}
                  fill="#B45309"
                  fontSize="13"
                  fontWeight="700"
                >
                  Gaya Berat ({forces.berat})
                </text>
              </g>

              {/* Thrust Arrow (Forward / Right) */}
              <g
                onClick={() => setSelectedForce('dorong')}
                className="cursor-pointer"
              >
                <line
                  x1="260"
                  y1="140"
                  x2={260 + (54 + forces.dorong * 0.95)}
                  y2="140"
                  stroke="#059669"
                  strokeWidth={selectedForce === 'dorong' ? 7 : 5}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${260 + (66 + forces.dorong * 0.95)},140 ${
                    260 + (50 + forces.dorong * 0.95)
                  },132 ${260 + (50 + forces.dorong * 0.95)},148`}
                  fill="#059669"
                />
                <text
                  x={260 + (40 + forces.dorong * 0.95)}
                  y="124"
                  textAnchor="middle"
                  fill="#047857"
                  fontSize="13"
                  fontWeight="700"
                >
                  Gaya Dorong ({forces.dorong})
                </text>
              </g>

              {/* Drag Arrow (Backward / Left) */}
              <g
                onClick={() => setSelectedForce('hambatan')}
                className="cursor-pointer"
              >
                <line
                  x1="260"
                  y1="140"
                  x2={260 - (54 + forces.hambatan * 0.95)}
                  y2="140"
                  stroke="#DC2626"
                  strokeWidth={selectedForce === 'hambatan' ? 7 : 5}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${260 - (66 + forces.hambatan * 0.95)},140 ${
                    260 - (50 + forces.hambatan * 0.95)
                  },132 ${260 - (50 + forces.hambatan * 0.95)},148`}
                  fill="#DC2626"
                />
                <text
                  x={260 - (40 + forces.hambatan * 0.95)}
                  y="124"
                  textAnchor="middle"
                  fill="#B91C1C"
                  fontSize="13"
                  fontWeight="700"
                >
                  Hambatan ({forces.hambatan})
                </text>
              </g>

              {/* Airplane body rotated by testPitch */}
              <g transform={`translate(260, 140) rotate(${-testPitch})`}>
                <path
                  d="M-56,-5 L32,-10 Q66,-6 66,4 Q64,14 30,14 L-56,11 Z"
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  strokeWidth="2.4"
                />
                <path
                  d="M-52,-5 L-66,-34 L-44,-34 L-30,-7 Z"
                  fill="#0284C7"
                  stroke="#0F172A"
                  strokeWidth="2"
                />
                <path
                  d="M-8,3 L16,3 L0,22 L-22,22 Z"
                  fill="#38BDF8"
                  stroke="#0F172A"
                  strokeWidth="2"
                />
                <path d="M36,-8 L53,-2 L38,0 Z" fill="#0F172A" />
              </g>
            </svg>
          </div>

          {/* Sliders for real-time manipulation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-3 space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Tenaga Mesin</span>
                <span className="font-telemetry text-[#0284C7]">{testThrottle}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={testThrottle}
                onChange={(e) => setTestThrottle(Number(e.target.value))}
                className="w-full accent-[#0284C7] cursor-pointer"
              />
            </div>

            <div className="bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-3 space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Sudut Hidung Pesawat</span>
                <span className="font-telemetry text-[#0284C7]">{testPitch}°</span>
              </div>
              <input
                type="range"
                min={-12}
                max={20}
                value={testPitch}
                onChange={(e) => setTestPitch(Number(e.target.value))}
                className="w-full accent-[#0284C7] cursor-pointer"
              />
            </div>
          </div>

          {isStallDemo && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-[#DC2626] font-semibold">
              Kondisi Stall! Kecepatan terlalu pelan ({simulatedSpeed} km/h) atau hidung terlalu mendongak — gaya angkat melemah sehingga gaya berat menarik pesawat turun.
            </div>
          )}
        </div>

        {/* Right: Selected Force Explanation + Selector */}
        <div className="lg:col-span-5 bg-white border border-[#DCE6F2] rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {FOUR_FORCES.map((f) => {
                const active = f.key === selectedForce;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setSelectedForce(f.key)}
                    className={`px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] border-[#0284C7] text-slate-900'
                        : 'bg-white border-[#DCE6F2] text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-sm mr-2"
                      style={{ backgroundColor: f.warnaHex }}
                    />
                    {f.nama}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Arah: {activeForceDetail.arah} · Istilah: {activeForceDetail.istilahInggris}
                </p>
                <h3
                  className="text-xl font-bold mt-0.5"
                  style={{ color: activeForceDetail.warnaHex }}
                >
                  {activeForceDetail.nama}
                </h3>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {activeForceDetail.penjelasanSederhana}
              </p>

              <div className="bg-[#F8FBFF] border border-[#DCE6F2] rounded-xl p-3.5 space-y-2 text-xs sm:text-sm">
                <p className="text-slate-700">
                  <strong className="text-slate-900">Asal gaya: </strong>
                  {activeForceDetail.sumberGaya}
                </p>
                <p className="text-slate-700">
                  <strong className="text-slate-900">Pengaruh di simulator: </strong>
                  {activeForceDetail.efekDiGame}
                </p>
                <p className="text-slate-700">
                  <strong className="text-slate-900">Pada pesawat kertas: </strong>
                  {activeForceDetail.contohPesawatKertas}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#EFF6FF] rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-slate-700">
            <Info className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
            <span>
              <strong>Ringkasan Penting:</strong> Tenaga mesin mengatur kecepatan, kecepatan memengaruhi besarnya gaya angkat, dan hidung terlalu tinggi saat pelan membuat pesawat kehilangan daya angkat (<em>stall</em>).
            </span>
          </div>
        </div>
      </section>

      {/* Activities / Math & Follow-up Connections */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-[#0284C7]" />
          <h2 className="text-lg font-bold text-slate-900">
            Menghubungkan ke Kehidupan Nyata & Pelajaran Lain
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {FOLLOWUP_ACTIVITIES.map((act) => (
            <div
              key={act.judul}
              className="bg-white border border-[#DCE6F2] rounded-2xl p-5 space-y-2"
            >
              <div className="flex items-center gap-2 text-[#0284C7]">
                <Plane className="w-4 h-4" />
                <h3 className="text-sm font-bold text-slate-900">{act.judul}</h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{act.deskripsi}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
