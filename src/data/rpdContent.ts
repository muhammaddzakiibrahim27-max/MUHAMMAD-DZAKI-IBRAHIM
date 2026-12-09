import { ForceKey, RubricLevel } from '../types/learning';

export const IDENTITAS_RPD = {
  mataPelajaran: 'IPAS (Ilmu Pengetahuan Alam dan Sosial), dengan penguatan Informatika',
  topik: 'Gaya pada benda dan cara pesawat terbang dan mendarat',
  kelasFase: 'V–VI / Fase C (Usia 10–12 tahun)',
  alokasiWaktu: '2 pertemuan × 2 JP (2 × 35 menit per pertemuan)',
  pendekatan: 'Pembelajaran mendalam: berkesadaran, bermakna, menggembirakan',
  model: 'Pembelajaran berbasis permainan dan proyek mini',
  tautanReferensi: 'https://claude.ai/artifact/WthXxfpeg6gh3Yv2fdg5ag',
};

export const TUJUAN_PEMBELAJARAN = [
  'Menyebutkan empat gaya yang bekerja pada pesawat: gaya angkat, berat, dorong, dan hambatan.',
  'Menjelaskan dengan bahasa sendiri mengapa pesawat bisa melayang dan mengapa pesawat bisa jatuh jika terlalu pelan (stall).',
  'Mengubah pengaturan permainan (sudut hidung dan tenaga mesin) lalu mencatat akibatnya pada kecepatan dan laju turun.',
  'Bekerja sama dalam kelompok untuk mencapai target pendaratan dan menyampaikan hasil percobaan.',
];

export const PROFIL_LULUSAN = [
  {
    judul: 'Penalaran Kritis',
    deskripsi: 'Mengamati, menduga, lalu mengujinya lewat permainan simulasi.',
  },
  {
    judul: 'Kolaborasi',
    deskripsi: 'Bergantian bermain, berdiskusi, dan saling membantu dalam kelompok.',
  },
  {
    judul: 'Kemandirian',
    deskripsi: 'Mencoba ulang setelah gagal dan mencatat perbaikan sendiri.',
  },
  {
    judul: 'Komunikasi',
    deskripsi: 'Menjelaskan hasil percobaan secara lisan dan tulisan.',
  },
];

export const PERSIAPAN_GURU = [
  'Buka game simulator di laptop atau HP dan coba satu kali agar paham alur kendali dan kriterianya.',
  'Siapkan satu perangkat untuk tiap kelompok (3–4 siswa). Jika perangkat terbatas, gunakan layar proyektor dan mainkan bergantian.',
  'Cetak Lembar Kerja Siswa (tersedia tombol Cetak LKS di tab LKS Siswa) atau gunakan langsung versi digitalnya.',
  'Siapkan kertas HVS dan penjepit kertas untuk percobaan pesawat kertas pada Pertemuan 1 dan Pertemuan 2.',
  'Jika memakai perangkat terhubung internet, pastikan koneksi stabil atau gunakan simulator terintegrasi di aplikasi ini.',
];

export interface ForceDetail {
  key: ForceKey;
  nama: string;
  istilahInggris: string;
  arah: string;
  sumberGaya: string;
  penjelasanSederhana: string;
  efekDiGame: string;
  contohPesawatKertas: string;
  warnaHex: string;
}

export const FOUR_FORCES: ForceDetail[] = [
  {
    key: 'angkat',
    nama: 'Gaya Angkat',
    istilahInggris: 'Lift',
    arah: 'Ke atas',
    sumberGaya: 'Udara yang mengalir cepat melewati bentuk sayap pesawat.',
    penjelasanSederhana:
      'Gaya yang menahan pesawat agar tetap melayang di udara melawan tarikan ke bawah.',
    efekDiGame:
      'Membesar saat kecepatan cukup (> 150 km/h) dan hidung sedikit naik. Jika terlalu pelan, gaya angkat hilang dan terjadi stall!',
    contohPesawatKertas:
      'Sayap kertas yang lebar menangkap udara di bawahnya sehingga pesawat meluncur lebih lama.',
    warnaHex: '#0284C7',
  },
  {
    key: 'berat',
    nama: 'Gaya Berat',
    istilahInggris: 'Weight / Gravity',
    arah: 'Ke bawah',
    sumberGaya: 'Tarikan gravitasi bumi terhadap massa pesawat dan penumpangnya.',
    penjelasanSederhana:
      'Gaya yang selalu menarik pesawat ke bawah menuju tanah.',
    efekDiGame:
      'Selalu bekerja konstan ke bawah. Saat mendarat, kita menyeimbangkan gaya angkat agar turun perlahan (< 3 m/s).',
    contohPesawatKertas:
      'Menambah penjepit kertas di hidung membuat gaya berat bertambah di bagian depan sehingga pesawat menukik lebih cepat jika tidak seimbang.',
    warnaHex: '#D97706',
  },
  {
    key: 'dorong',
    nama: 'Gaya Dorong',
    istilahInggris: 'Thrust',
    arah: 'Ke depan',
    sumberGaya: 'Mesin jet atau baling-baling pesawat yang mendorong udara ke belakang.',
    penjelasanSederhana:
      'Gaya yang menggerakkan pesawat maju sehingga sayap bisa menghasilkan gaya angkat.',
    efekDiGame:
      'Diatur dengan tombol Tenaga − dan Tenaga +. Tambah tenaga jika kecepatan turun mendekati 150 km/h.',
    contohPesawatKertas:
      'Berasal dari dorongan tangan saat melemparkan pesawat kertas ke depan.',
    warnaHex: '#059669',
  },
  {
    key: 'hambatan',
    nama: 'Gaya Hambatan',
    istilahInggris: 'Drag',
    arah: 'Ke belakang (menahan gerak)',
    sumberGaya: 'Gesekan udara yang menabrak badan dan sayap pesawat, serta rem roda di darat.',
    penjelasanSederhana:
      'Gaya yang memperlambat laju pesawat saat bergerak menembus udara.',
    efekDiGame:
      'Membesar saat hidung terlalu mendongak atau saat tombol Rem roda ditekan di landasan.',
    contohPesawatKertas:
      'Sayap yang tertekuk atau permukaan kertas yang kusut memperbesar hambatan udara.',
    warnaHex: '#DC2626',
  },
];

export interface LessonPhase {
  id: string;
  pertemuan: 1 | 2;
  tahap: 'Memahami' | 'Mengaplikasikan' | 'Merefleksi';
  durasiMenit: number;
  aktivitas: string[];
  pertanyaanPancingan?: string[];
}

export const PERTEMUAN_FLOWS: LessonPhase[] = [
  {
    id: 'p1-memahami',
    pertemuan: 1,
    tahap: 'Memahami',
    durasiMenit: 20,
    aktivitas: [
      'Pemantik: guru bertanya, "Pesawat itu berat sekali. Kenapa tidak jatuh?" Jawaban siswa ditulis di papan.',
      'Guru memperagakan pesawat kertas. Siswa mengamati perbedaan pesawat yang melayang dan yang jatuh menukik.',
      'Guru memperkenalkan empat gaya: angkat (ke atas), berat (ke bawah), dorong (ke depan), dan hambatan (menahan gerak).',
      'Siswa mengisi Bagian 1 LKS: menempatkan tanda panah dan nama empat gaya pada gambar pesawat.',
    ],
    pertanyaanPancingan: [
      'Pesawat itu berat sekali. Menurut kalian, kenapa tidak langsung jatuh?',
      'Saat pesawat kertas dilempar pelan vs kencang, mana yang melayang lebih lama?',
    ],
  },
  {
    id: 'p1-mengaplikasikan',
    pertemuan: 1,
    tahap: 'Mengaplikasikan',
    durasiMenit: 35,
    aktivitas: [
      'Guru menunjukkan simulator Landing Challenge dan memperagakan satu contoh pendaratan di layar.',
      'Kelompok memainkan simulator secara bergantian; setiap siswa mendapat 2 kali percobaan.',
      'Setiap percobaan langsung dicatat ke tabel LKS: tenaga mesin, arah hidung, hasil (mulus, keras, stall, melewati landasan).',
      'Guru berkeliling mengajukan pertanyaan pancingan untuk menghubungkan tombol kontrol dengan perubahan gaya.',
    ],
    pertanyaanPancingan: [
      'Apa yang terjadi saat tenaga mesin kamu kurangi?',
      'Kenapa pesawat jatuh saat hidungnya terlalu naik dalam keadaan pelan?',
    ],
  },
  {
    id: 'p1-merefleksi',
    pertemuan: 1,
    tahap: 'Merefleksi',
    durasiMenit: 15,
    aktivitas: [
      'Setiap kelompok menyampaikan satu temuan terbaik mereka di depan kelas.',
      'Guru merangkum konsep kunci: tenaga mesin mengatur kecepatan, kecepatan memengaruhi gaya angkat, dan hidung terlalu tinggi saat pelan memicu stall.',
      'Siswa mengisi refleksi singkat di LKS: "Hari ini aku belajar..." dan "Yang masih aku bingung...".',
    ],
  },
  {
    id: 'p2-memahami',
    pertemuan: 2,
    tahap: 'Memahami',
    durasiMenit: 15,
    aktivitas: [
      'Mengulang temuan Pertemuan 1 melalui permainan Tebak Cepat Gaya (pakai papan kuis di tab Tebak Cepat).',
      'Guru menjelaskan misi hari ini dan sistem skor game (maksimal 1.000 poin).',
    ],
  },
  {
    id: 'p2-mengaplikasikan',
    pertemuan: 2,
    tahap: 'Mengaplikasikan',
    durasiMenit: 40,
    aktivitas: [
      'Kelompok menyelesaikan tantangan bertingkat: Misi 1 (selamat), Misi 2 (skor ≥ 650), dan Misi 3 (skor ≥ 850 sempurna).',
      'Kelompok menuliskan 3 strategi terbaik sebagai "Tips Pilot Cilik" pada LKS atau kertas besar.',
      'Mini proyek: membuat dua pesawat kertas — satu dengan penjepit kertas di hidung dan satu tanpa penjepit — lalu membandingkan jarak luncurnya dan mengaitkan dengan gaya berat & gaya angkat.',
    ],
  },
  {
    id: 'p2-merefleksi',
    pertemuan: 2,
    tahap: 'Merefleksi',
    durasiMenit: 15,
    aktivitas: [
      'Presentasi singkat tiap kelompok (maksimal 2 menit): strategi mendarat, kegagalan paling berkesan, dan hal yang dipelajari.',
      'Guru memberi penguatan pada proses mencoba dan belajar dari kegagalan, bukan hanya skor tertinggi.',
      'Siswa melengkapi refleksi akhir pada Bagian 5 LKS.',
    ],
  },
];

export interface QuickQuizScenario {
  id: string;
  kejadian: string;
  petunjuk: string;
  gayaBerubah: string;
  penjelasan: string;
}

export const TEBAK_CEPAT_SCENARIOS: QuickQuizScenario[] = [
  {
    id: 'q1',
    kejadian: 'Pesawat terbang terlalu pelan (kecepatan di bawah 150 km/h)!',
    petunjuk: 'Udara yang mengalir di sayap menjadi sangat sedikit.',
    gayaBerubah: 'Gaya Angkat berkurang drastis → Gaya Berat menang (Stall)',
    penjelasan:
      'Karena kecepatan rendah, sayap tidak cukup menghasilkan gaya angkat untuk menahan gaya berat, sehingga pesawat jatuh.',
  },
  {
    id: 'q2',
    kejadian: 'Pilot menekan tombol Tenaga + hingga mesin mencapai 90%!',
    petunjuk: 'Mesin bekerja lebih kuat mendorong pesawat ke depan.',
    gayaBerubah: 'Gaya Dorong membesar → Kecepatan dan Gaya Angkat ikut naik',
    penjelasan:
      'Tenaga mesin memperbesar gaya dorong, kecepatan bertambah, dan udara di sayap memperbesar gaya angkat.',
  },
  {
    id: 'q3',
    kejadian: 'Hidung pesawat ditarik terlalu tinggi saat kecepatan sudah pelan!',
    petunjuk: 'Sayap menabrak angin terlalu curam hingga aliran udara terganggu.',
    gayaBerubah: 'Gaya Hambatan melonjak dan Gaya Angkat mendadak hilang (Stall)',
    penjelasan:
      'Sudut terlalu curam saat pelan membuat hambatan udara besar sekali dan aliran udara di atas sayap terlepas sehingga pesawat jatuh.',
  },
  {
    id: 'q4',
    kejadian: 'Roda pesawat menyentuh aspal lalu pilot menekan Rem roda!',
    petunjuk: 'Ban bergesekan kuat dengan permukaan landasan.',
    gayaBerubah: 'Gaya Hambatan bertambah besar untuk menghentikan pesawat',
    penjelasan:
      'Rem roda menciptakan hambatan besar agar pesawat tidak melewati ujung landasan.',
  },
  {
    id: 'q5',
    kejadian: 'Pesawat kertas diberi tambahan 2 penjepit kertas di hidungnya!',
    petunjuk: 'Bagian depan pesawat kertas menjadi jauh lebih berat.',
    gayaBerubah: 'Gaya Berat bertambah di bagian depan',
    penjelasan:
      'Penjepit kertas menambah massa di hidung. Jika terlalu berat, gaya berat menarik hidung turun lebih cepat daripada gaya angkat sayap.',
  },
];

export const DIFERENSIASI_GUIDE = [
  {
    kondisi: 'Butuh dukungan lebih',
    strategi:
      'Bermain berpasangan; guru atau teman membagi tugas kendali (satu anak hanya mengatur Tenaga, anak lain mengatur Hidung), dengan target awal cukup Misi 1.',
  },
  {
    kondisi: 'Sudah mahir',
    strategi:
      'Diminta mencari kombinasi pengaturan tenaga dan sudut hidung yang menghasilkan skor ≥ 850 (Misi 3) lalu menjelaskan alasannya memakai konsep empat gaya.',
  },
  {
    kondisi: 'Perangkat terbatas',
    strategi:
      'Permainan dijalankan di layar proyektor; satu siswa bergantian menjadi pilot dan siswa lainnya berperan sebagai pengamat yang mencatat hasil ke LKS.',
  },
  {
    kondisi: 'Kesulitan menggunakan keyboard',
    strategi:
      'Gunakan tombol sentuh besar langsung di layar simulator (HP, tablet, atau klik mouse) tanpa perlu menekan tombol keyboard.',
  },
];

export interface RubricAspect {
  id: 'memahamiGaya' | 'mencatatPercobaan' | 'kerjaSama' | 'menjelaskanHasil';
  judul: string;
  levels: Record<RubricLevel, string>;
}

export const RUBRIC_CRITERIA: RubricAspect[] = [
  {
    id: 'memahamiGaya',
    judul: 'Memahami empat gaya',
    levels: {
      1: 'Menyebut 1 gaya',
      2: 'Menyebut 2–3 gaya',
      3: 'Menyebut 4 gaya',
      4: 'Menyebut 4 gaya dan menjelaskan fungsinya',
    },
  },
  {
    id: 'mencatatPercobaan',
    judul: 'Mencatat percobaan',
    levels: {
      1: 'Catatan tidak lengkap',
      2: 'Sebagian lengkap',
      3: 'Lengkap dan rapi',
      4: 'Lengkap, rapi, dan ada kesimpulan',
    },
  },
  {
    id: 'kerjaSama',
    judul: 'Kerja sama',
    levels: {
      1: 'Perlu diingatkan',
      2: 'Mau bergantian',
      3: 'Aktif membantu teman',
      4: 'Memimpin diskusi dengan santun',
    },
  },
  {
    id: 'menjelaskanHasil',
    judul: 'Menjelaskan hasil',
    levels: {
      1: 'Belum bisa',
      2: 'Dengan bantuan guru',
      3: 'Dengan kata sendiri',
      4: 'Dengan kata sendiri dan memakai bukti dari percobaan',
    },
  },
];

export const RUBRIC_LEVEL_NAMES: Record<RubricLevel, string> = {
  1: 'Perlu bimbingan',
  2: 'Cukup',
  3: 'Baik',
  4: 'Sangat baik',
};

export const SAFETY_NOTES = [
  'Batasi waktu bermain per siswa (2 percobaan per giliran) agar seluruh anggota kelompok bergantian dan tidak terlalu lama menatap layar.',
  'Tekankan bahwa simulator ini adalah model sederhana untuk belajar konsep gaya, bukan pelatihan menerbangkan pesawat sungguhan.',
  'Rayakan keberhasilan maupun kegagalan. Pesawat yang jatuh atau stall di dalam game adalah bahan belajar yang berharga!',
];

export const FOLLOWUP_ACTIVITIES = [
  {
    judul: 'Kunjungan atau Wawancara Bandara',
    deskripsi:
      'Kunjungan atau wawancara singkat bersama pegawai bandara atau pilot (misalnya Bandara Sultan Hasanuddin, Makassar) untuk melihat penerapan gaya pesawat secara nyata.',
  },
  {
    judul: 'Poster Kelas "Cara Pesawat Terbang"',
    deskripsi:
      'Membuat poster bergambar empat gaya dan Tips Pilot Cilik dari hasil kerja kelompok untuk dipajang di dinding kelas.',
  },
  {
    judul: 'Integrasi Matematika',
    deskripsi:
      'Menghubungkan pembacaan angka pada layar kokpit: mengonversi atau membandingkan kecepatan (km/jam), ketinggian (meter), serta selisih jarak luncur pesawat kertas (cm).',
  },
];
