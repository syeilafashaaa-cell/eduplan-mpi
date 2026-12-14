import type { AppConfig, DatabaseSchema, GradeScaleRange, GradingCategory, MpiModule, NotificationPreferences } from './types.ts';

export function createDefaultAppConfig(): AppConfig {
  return {
    appName: 'Education Planning Management Information',
    shortBrand: 'EduPlan MPI',
    tagline: 'Perencanaan Akademik & Pembelajaran Digital dalam Satu Kendali',
    description:
      'Platform digital terpadu untuk mengelola administrasi sekolah, kegiatan pembelajaran, jadwal, tugas, penilaian, dan informasi akademik dalam satu sistem.',
    logoDataUrl: null,
    themeAccent: 'blue',
    bannerHeadline: 'Pusat Kendali Akademik & Pembelajaran Digital',
    bannerSubtext: 'Kelola perencanaan kelas, materi, tugas, nilai, dan kalender pendidikan secara terpadu.',
    landingHighlight: 'Terhubung real-time untuk Admin, Guru, dan Siswa dalam satu ekosistem akademik.',
    schoolAddress: 'Jl. Pendidikan Digital No. 10, Nusantara',
    contactEmail: 'akademik@eduplan-mpi.id',
    contactPhone: '(021) 555-0192',
  };
}

export function createDefaultGradingCategories(): GradingCategory[] {
  return [
    { id: 'cat-tugas', name: 'Tugas & Latihan Harian', weightPercent: 40 },
    { id: 'cat-proyek', name: 'Proyek & Kuis Interaktif MPI', weightPercent: 25 },
    { id: 'cat-pts', name: 'Penilaian Tengah Semester (PTS)', weightPercent: 15 },
    { id: 'cat-pas', name: 'Penilaian Akhir Semester (PAS)', weightPercent: 20 },
  ];
}

export function createDefaultGradeScale(): GradeScaleRange[] {
  return [
    { grade: 'A', minScore: 90, maxScore: 100, label: 'Sangat Baik' },
    { grade: 'B', minScore: 80, maxScore: 89, label: 'Baik' },
    { grade: 'C', minScore: 70, maxScore: 79, label: 'Cukup' },
    { grade: 'D', minScore: 0, maxScore: 69, label: 'Perlu Bimbingan' },
  ];
}

export function createDefaultNotificationPrefs(): NotificationPreferences {
  return {
    notifyNewRegistration: true,
    notifySubmissions: true,
    notifyScheduleChanges: true,
    notifyAnnouncements: true,
  };
}

function toDataUrlText(content: string, mimeType = 'text/plain;charset=utf-8'): string {
  const b64 = Buffer.from(content, 'utf-8').toString('base64');
  return `data:${mimeType};base64,${b64}`;
}

export function createInitialModules(): MpiModule[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'mpi-kinematika-gerak',
      teacherId: 'system-curriculum',
      teacherEmail: 'kurikulum@eduplan-mpi.id',
      title: 'Hukum Newton & Gerak Lurus Terpadu',
      subject: 'Ilmu Pengetahuan Alam (IPA)',
      gradeLevel: 'Kelas VIII',
      durationMinutes: 45,
      learningObjective:
        'Peserta didik mampu membedakan gerak lurus beraturan dan gerak lurus berubah beraturan serta menerapkan Hukum Newton dalam kehidupan sehari-hari.',
      steps: [
        {
          id: 'step-1',
          title: 'Konsep Posisi, Jarak, dan Perpindahan',
          summary:
            'Jarak merupakan besaran skalar yang menghitung panjang seluruh lintasan, sedangkan perpindahan adalah besaran vektor dari posisi awal ke posisi akhir.',
          keyConcept: 'Δx = x_akhir - x_awal',
        },
        {
          id: 'step-2',
          title: 'Gerak Lurus Beraturan (GLB)',
          summary:
            'Pada GLB, percepatan bernilai nol (a = 0) sehingga kecepatan konstan sepanjang waktu.',
          keyConcept: 's = v × t',
        },
      ],
      quiz: [
        {
          id: 'q-1',
          prompt:
            'Sebuah sepeda bergerak konstan 5 m/s selama 12 detik. Berapakah jarak tempuh sepeda tersebut?',
          options: ['30 meter', '48 meter', '60 meter', '72 meter'],
          correctIndex: 2,
          explanation: 's = v × t = 5 × 12 = 60 meter.',
        },
        {
          id: 'q-2',
          prompt: 'Besaran vektor yang bergantung pada posisi awal dan posisi akhir disebut...',
          options: ['Jarak', 'Kelajuan', 'Perpindahan', 'Massa'],
          correctIndex: 2,
          explanation: 'Perpindahan mengukur perubahan posisi secara vektor.',
        },
      ],
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'mpi-persamaan-linear',
      teacherId: 'system-curriculum',
      teacherEmail: 'kurikulum@eduplan-mpi.id',
      title: 'Sistem Persamaan Linear Dua Variabel (SPLDV)',
      subject: 'Matematika',
      gradeLevel: 'Kelas VIII',
      durationMinutes: 40,
      learningObjective:
        'Peserta didik mampu menyusun model matematika SPLDV dan menyelesaikannya menggunakan metode substitusi serta eliminasi.',
      steps: [
        {
          id: 'step-1',
          title: 'Mengenal Variabel dan Koefisien',
          summary:
            'SPLDV terdiri atas dua persamaan linear yang masing-masing memiliki dua variabel berpangkat satu.',
          keyConcept: 'ax + by = c',
        },
        {
          id: 'step-2',
          title: 'Metode Eliminasi & Substitusi',
          summary:
            'Eliminasi menghilangkan salah satu variabel dengan menyamakan koefisien, lalu substitusi mencari variabel kedua.',
          keyConcept: 'Eliminasi -> Substitusi -> Verifikasi',
        },
      ],
      quiz: [
        {
          id: 'q-1',
          prompt: 'Jika x + y = 10 dan x - y = 4, maka nilai x adalah...',
          options: ['3', '5', '7', '8'],
          correctIndex: 2,
          explanation: 'Jumlahkan kedua persamaan: 2x = 14 sehingga x = 7.',
        },
      ],
      published: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'mpi-teks-eksposisi',
      teacherId: 'system-curriculum',
      teacherEmail: 'kurikulum@eduplan-mpi.id',
      title: 'Struktur & Kaidah Kebahasaan Teks Eksposisi',
      subject: 'Bahasa Indonesia',
      gradeLevel: 'Kelas VII',
      durationMinutes: 40,
      learningObjective:
        'Peserta didik mampu mengidentifikasi tesis, rangkaian argumen, dan penegasan ulang pada teks eksposisi.',
      steps: [
        {
          id: 'step-1',
          title: 'Tesis dan Argumen Pendukung',
          summary:
            'Tesis memuat sudut pandang penulis terhadap isu, diperkuat oleh fakta dan argumen logis pada paragraf isi.',
          keyConcept: 'Tesis -> Rangkaian Argumen -> Penegasan Ulang',
        },
      ],
      quiz: [
        {
          id: 'q-1',
          prompt: 'Bagian teks eksposisi yang berisi pernyataan pendapat awal penulis disebut...',
          options: ['Orientasi', 'Tesis', 'Koda', 'Resolusi'],
          correctIndex: 1,
          explanation: 'Tesis merupakan bagian pembuka yang memuat gagasan utama atau pendapat penulis.',
        },
      ],
      published: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialSeedDatabase(): DatabaseSchema {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const plusDays = (days: number) => {
    const d = new Date(Date.now() + days * 86400000);
    return d.toISOString().slice(0, 10);
  };

  const classes = [
    { id: 'cls-7a', name: 'Kelas VII A', grade: 'VII', homeroomTeacherId: 'tch-ahmad', roomName: 'Ruang 101', isSimulationData: true },
    { id: 'cls-7b', name: 'Kelas VII B', grade: 'VII', homeroomTeacherId: 'tch-siti', roomName: 'Ruang 102', isSimulationData: true },
    { id: 'cls-8a', name: 'Kelas VIII A', grade: 'VIII', homeroomTeacherId: 'tch-nur', roomName: 'Ruang 201', isSimulationData: true },
    { id: 'cls-8b', name: 'Kelas VIII B', grade: 'VIII', homeroomTeacherId: 'tch-dedi', roomName: 'Ruang 202', isSimulationData: true },
    { id: 'cls-9a', name: 'Kelas IX A', grade: 'IX', homeroomTeacherId: 'tch-rizki', roomName: 'Ruang 301', isSimulationData: true },
    { id: 'cls-9b', name: 'Kelas IX B', grade: 'IX', homeroomTeacherId: 'tch-rina', roomName: 'Ruang 302', isSimulationData: true },
  ];

  const allClassIds = classes.map((c) => c.id);

  const subjects = [
    { id: 'sub-pai', code: 'PAI-01', name: 'Pendidikan Agama Islam', teacherId: 'tch-rizki', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-pkn', code: 'PKN-02', name: 'Pendidikan Pancasila', teacherId: 'tch-dedi', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-bind', code: 'IND-03', name: 'Bahasa Indonesia', teacherId: 'tch-siti', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-mtk', code: 'MTK-04', name: 'Matematika', teacherId: 'tch-ahmad', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-ipa', code: 'IPA-05', name: 'Ilmu Pengetahuan Alam (IPA)', teacherId: 'tch-nur', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-ips', code: 'IPS-06', name: 'Ilmu Pengetahuan Sosial (IPS)', teacherId: 'tch-dedi', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-bing', code: 'ENG-07', name: 'Bahasa Inggris', teacherId: 'tch-rina', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-inf', code: 'INF-08', name: 'Informatika', teacherId: 'tch-ahmad', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-sbd', code: 'SBD-09', name: 'Seni Budaya', teacherId: 'tch-siti', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-pjok', code: 'PJK-10', name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', teacherId: 'tch-rizki', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-prk', code: 'PRK-11', name: 'Prakarya', teacherId: 'tch-nur', classIds: allClassIds, isSimulationData: true },
    { id: 'sub-bdr', code: 'BDA-12', name: 'Bahasa Daerah', teacherId: 'tch-rina', classIds: allClassIds, isSimulationData: true },
  ];

  const teachers = [
    {
      id: 'tch-ahmad',
      userId: null,
      name: 'Ahmad Fauzi, S.Pd.',
      email: 'ahmad.fauzi@simulasi.eduplan.id',
      nipSimulasi: 'SIM-G-1001',
      subjectIds: ['sub-mtk', 'sub-inf'],
      classIds: ['cls-7a', 'cls-7b', 'cls-8a', 'cls-9a'],
      status: 'active' as const,
      isSimulationData: true,
      createdAt: now,
    },
    {
      id: 'tch-siti',
      userId: null,
      name: 'Siti Rahmawati, S.Pd.',
      email: 'siti.rahmawati@simulasi.eduplan.id',
      nipSimulasi: 'SIM-G-1002',
      subjectIds: ['sub-bind', 'sub-sbd'],
      classIds: ['cls-7a', 'cls-7b', 'cls-8b'],
      status: 'active' as const,
      isSimulationData: true,
      createdAt: now,
    },
    {
      id: 'tch-rizki',
      userId: null,
      name: 'Muhammad Rizki, S.Pd.I.',
      email: 'm.rizki@simulasi.eduplan.id',
      nipSimulasi: 'SIM-G-1003',
      subjectIds: ['sub-pai', 'sub-pjok'],
      classIds: ['cls-7a', 'cls-8a', 'cls-9a', 'cls-9b'],
      status: 'active' as const,
      isSimulationData: true,
      createdAt: now,
    },
    {
      id: 'tch-nur',
      userId: null,
      name: 'Nur Aisyah, S.Pd.',
      email: 'nur.aisyah@simulasi.eduplan.id',
      nipSimulasi: 'SIM-G-1004',
      subjectIds: ['sub-ipa', 'sub-prk'],
      classIds: ['cls-7b', 'cls-8a', 'cls-8b', 'cls-9b'],
      status: 'active' as const,
      isSimulationData: true,
      createdAt: now,
    },
    {
      id: 'tch-dedi',
      userId: null,
      name: 'Dedi Kurniawan, S.Pd.',
      email: 'dedi.kurniawan@simulasi.eduplan.id',
      nipSimulasi: 'SIM-G-1005',
      subjectIds: ['sub-ips', 'sub-pkn'],
      classIds: ['cls-7a', 'cls-8b', 'cls-9a'],
      status: 'active' as const,
      isSimulationData: true,
      createdAt: now,
    },
    {
      id: 'tch-rina',
      userId: null,
      name: 'Rina Marlina, S.Pd.',
      email: 'rina.marlina@simulasi.eduplan.id',
      nipSimulasi: 'SIM-G-1006',
      subjectIds: ['sub-bing', 'sub-bdr'],
      classIds: ['cls-7b', 'cls-8a', 'cls-9a', 'cls-9b'],
      status: 'active' as const,
      isSimulationData: true,
      createdAt: now,
    },
  ];

  const students = [
    { id: 'stu-1', userId: null, name: 'Andi Pratama', email: 'andi.pratama@simulasi.eduplan.id', nisSimulasi: 'SIM-S-2401', classId: 'cls-7a', status: 'active' as const, isSimulationData: true, createdAt: now },
    { id: 'stu-2', userId: null, name: 'Siti Nurhaliza', email: 'siti.nurhaliza@simulasi.eduplan.id', nisSimulasi: 'SIM-S-2402', classId: 'cls-7a', status: 'active' as const, isSimulationData: true, createdAt: now },
    { id: 'stu-3', userId: null, name: 'Muhammad Fajar', email: 'm.fajar@simulasi.eduplan.id', nisSimulasi: 'SIM-S-2403', classId: 'cls-7b', status: 'active' as const, isSimulationData: true, createdAt: now },
    { id: 'stu-4', userId: null, name: 'Putri Amelia', email: 'putri.amelia@simulasi.eduplan.id', nisSimulasi: 'SIM-S-2404', classId: 'cls-8a', status: 'active' as const, isSimulationData: true, createdAt: now },
    { id: 'stu-5', userId: null, name: 'Rizky Ramadhan', email: 'rizky.ramadhan@simulasi.eduplan.id', nisSimulasi: 'SIM-S-2405', classId: 'cls-8b', status: 'active' as const, isSimulationData: true, createdAt: now },
    { id: 'stu-6', userId: null, name: 'Nabila Safitri', email: 'nabila.safitri@simulasi.eduplan.id', nisSimulasi: 'SIM-S-2406', classId: 'cls-9a', status: 'active' as const, isSimulationData: true, createdAt: now },
    { id: 'stu-7', userId: null, name: 'Dimas Saputra', email: 'dimas.saputra@simulasi.eduplan.id', nisSimulasi: 'SIM-S-2407', classId: 'cls-9a', status: 'active' as const, isSimulationData: true, createdAt: now },
    { id: 'stu-8', userId: null, name: 'Aulia Rahma', email: 'aulia.rahma@simulasi.eduplan.id', nisSimulasi: 'SIM-S-2408', classId: 'cls-9b', status: 'active' as const, isSimulationData: true, createdAt: now },
  ];

  // Conflict-free Senin-Sabtu Schedule
  const schedules = [
    { id: 'sch-1', day: 'Senin' as const, startTime: '07:30', endTime: '09:00', subjectId: 'sub-mtk', teacherId: 'tch-ahmad', classId: 'cls-7a', room: 'Ruang 101', isSimulationData: true },
    { id: 'sch-2', day: 'Senin' as const, startTime: '07:30', endTime: '09:00', subjectId: 'sub-bind', teacherId: 'tch-siti', classId: 'cls-7b', room: 'Ruang 102', isSimulationData: true },
    { id: 'sch-3', day: 'Senin' as const, startTime: '09:15', endTime: '10:45', subjectId: 'sub-ipa', teacherId: 'tch-nur', classId: 'cls-8a', room: 'Lab IPA', isSimulationData: true },
    { id: 'sch-4', day: 'Selasa' as const, startTime: '07:30', endTime: '09:00', subjectId: 'sub-bind', teacherId: 'tch-siti', classId: 'cls-7a', room: 'Ruang 101', isSimulationData: true },
    { id: 'sch-5', day: 'Selasa' as const, startTime: '09:15', endTime: '10:45', subjectId: 'sub-ips', teacherId: 'tch-dedi', classId: 'cls-8b', room: 'Ruang 202', isSimulationData: true },
    { id: 'sch-6', day: 'Rabu' as const, startTime: '07:30', endTime: '09:00', subjectId: 'sub-pai', teacherId: 'tch-rizki', classId: 'cls-9a', room: 'Ruang 301', isSimulationData: true },
    { id: 'sch-7', day: 'Rabu' as const, startTime: '09:15', endTime: '10:45', subjectId: 'sub-bing', teacherId: 'tch-rina', classId: 'cls-9b', room: 'Ruang 302', isSimulationData: true },
    { id: 'sch-8', day: 'Kamis' as const, startTime: '07:30', endTime: '09:00', subjectId: 'sub-inf', teacherId: 'tch-ahmad', classId: 'cls-8a', room: 'Lab Komputer', isSimulationData: true },
    { id: 'sch-9', day: 'Kamis' as const, startTime: '09:15', endTime: '10:45', subjectId: 'sub-pkn', teacherId: 'tch-dedi', classId: 'cls-7a', room: 'Ruang 101', isSimulationData: true },
    { id: 'sch-10', day: 'Jumat' as const, startTime: '07:30', endTime: '09:00', subjectId: 'sub-pjok', teacherId: 'tch-rizki', classId: 'cls-7a', room: 'Lapangan Utama', isSimulationData: true },
    { id: 'sch-11', day: 'Jumat' as const, startTime: '09:15', endTime: '10:30', subjectId: 'sub-prk', teacherId: 'tch-nur', classId: 'cls-9b', room: 'Ruang 302', isSimulationData: true },
    { id: 'sch-12', day: 'Sabtu' as const, startTime: '08:00', endTime: '09:30', subjectId: 'sub-sbd', teacherId: 'tch-siti', classId: 'cls-8b', room: 'Aula Seni', isSimulationData: true },
    { id: 'sch-13', day: 'Sabtu' as const, startTime: '09:45', endTime: '11:00', subjectId: 'sub-bdr', teacherId: 'tch-rina', classId: 'cls-7b', room: 'Ruang 102', isSimulationData: true },
  ];

  const files = [
    {
      id: 'file-mat-mtk',
      fileName: 'DATA_CONTOH_Modul_Aljabar_Matematika.txt',
      mimeType: 'text/plain',
      sizeBytes: 420,
      dataUrl: toDataUrlText(
        'DATA CONTOH / SIMULASI - EDUPLAN MPI\nMata Pelajaran: Matematika\nMateri: Operasi Bentuk Aljabar & Persamaan Linear\nGuru: Ahmad Fauzi, S.Pd.\n\nRingkasan:\n1. Kenali suku sejenis dan koefisien.\n2. Terapkan sifat distributif a(b + c) = ab + ac.\n3. Selesaikan latihan pada menu Tugas.'
      ),
      uploadedBy: 'ahmad.fauzi@simulasi.eduplan.id',
      createdAt: now,
    },
    {
      id: 'file-mat-bind',
      fileName: 'DATA_CONTOH_Panduan_Teks_Eksposisi.txt',
      mimeType: 'text/plain',
      sizeBytes: 380,
      dataUrl: toDataUrlText(
        'DATA CONTOH / SIMULASI - EDUPLAN MPI\nMata Pelajaran: Bahasa Indonesia\nMateri: Struktur Teks Eksposisi\nGuru: Siti Rahmawati, S.Pd.\n\nStruktur utama: Tesis, Rangkaian Argumen, dan Penegasan Ulang.'
      ),
      uploadedBy: 'siti.rahmawati@simulasi.eduplan.id',
      createdAt: now,
    },
    {
      id: 'file-sub-andi',
      fileName: 'DATA_CONTOH_Jawaban_Andi_Pratama.txt',
      mimeType: 'text/plain',
      sizeBytes: 220,
      dataUrl: toDataUrlText(
        'DATA CONTOH JAWABAN SISWA\nNama: Andi Pratama (Kelas VII A)\nTugas: Latihan Persamaan Linear Satu Variabel\nJawaban: x = 7, terbukti benar setelah substitusi.'
      ),
      uploadedBy: 'andi.pratama@simulasi.eduplan.id',
      createdAt: now,
    },
  ];

  const materials = [
    {
      id: 'mat-1',
      title: 'Pengenalan Aljabar & Persamaan Linear',
      description: 'Materi inti mengenai variabel, koefisien, konstanta, dan penyederhanaan bentuk aljabar. (DATA CONTOH)',
      subjectId: 'sub-mtk',
      classIds: ['cls-7a', 'cls-7b'],
      teacherId: 'tch-ahmad',
      teacherName: 'Ahmad Fauzi, S.Pd.',
      fileId: 'file-mat-mtk',
      fileName: 'DATA_CONTOH_Modul_Aljabar_Matematika.txt',
      fileType: 'PDF/Dokumen Simulasi',
      archived: false,
      createdAt: now,
      updatedAt: now,
      isSimulationData: true,
    },
    {
      id: 'mat-2',
      title: 'Teks Eksposisi & Argumentasi Ilmiah',
      description: 'Panduan menyusun paragraf eksposisi yang koheren beserta analisis kebahasaan. (DATA CONTOH)',
      subjectId: 'sub-bind',
      classIds: ['cls-7a', 'cls-7b'],
      teacherId: 'tch-siti',
      teacherName: 'Siti Rahmawati, S.Pd.',
      fileId: 'file-mat-bind',
      fileName: 'DATA_CONTOH_Panduan_Teks_Eksposisi.txt',
      fileType: 'PowerPoint/Dokumen Simulasi',
      archived: false,
      createdAt: now,
      updatedAt: now,
      isSimulationData: true,
    },
    {
      id: 'mat-3',
      title: 'Ekosistem & Interaksi Antar Komponen Biotik',
      description: 'Analisis rantai makanan, jaring-jaring makanan, dan keseimbangan lingkungan. (DATA CONTOH)',
      subjectId: 'sub-ipa',
      classIds: ['cls-8a', 'cls-8b'],
      teacherId: 'tch-nur',
      teacherName: 'Nur Aisyah, S.Pd.',
      fileId: null,
      fileName: null,
      fileType: 'Ringkasan Digital',
      archived: false,
      createdAt: now,
      updatedAt: now,
      isSimulationData: true,
    },
    {
      id: 'mat-4',
      title: 'Descriptive Text & Daily Routines',
      description: 'Penggunaan Simple Present Tense untuk mendeskripsikan tokoh dan lingkungan sekitar. (DATA CONTOH)',
      subjectId: 'sub-bing',
      classIds: ['cls-9a', 'cls-9b'],
      teacherId: 'tch-rina',
      teacherName: 'Rina Marlina, S.Pd.',
      fileId: null,
      fileName: null,
      fileType: 'Slide Pembelajaran',
      archived: false,
      createdAt: now,
      updatedAt: now,
      isSimulationData: true,
    },
  ];

  const assignments = [
    {
      id: 'asg-1',
      title: 'Latihan Soal Persamaan Linear Satu Variabel',
      description: 'Kerjakan 5 soal penyederhanaan aljabar dan tuliskan langkah penyelesaiannya secara sistematis. (DATA CONTOH)',
      subjectId: 'sub-mtk',
      classId: 'cls-7a',
      teacherId: 'tch-ahmad',
      teacherName: 'Ahmad Fauzi, S.Pd.',
      assignedDate: plusDays(-2),
      dueDate: plusDays(3),
      fileId: 'file-mat-mtk',
      fileName: 'DATA_CONTOH_Modul_Aljabar_Matematika.txt',
      maxScore: 100,
      createdAt: now,
      updatedAt: now,
      isSimulationData: true,
    },
    {
      id: 'asg-2',
      title: 'Analisis Struktur Teks Eksposisi Lingkungan',
      description: 'Identifikasi bagian tesis, tiga argumen utama, dan penegasan ulang dari artikel yang dilampirkan. (DATA CONTOH)',
      subjectId: 'sub-bind',
      classId: 'cls-7a',
      teacherId: 'tch-siti',
      teacherName: 'Siti Rahmawati, S.Pd.',
      assignedDate: plusDays(-1),
      dueDate: plusDays(4),
      fileId: 'file-mat-bind',
      fileName: 'DATA_CONTOH_Panduan_Teks_Eksposisi.txt',
      maxScore: 100,
      createdAt: now,
      updatedAt: now,
      isSimulationData: true,
    },
    {
      id: 'asg-3',
      title: 'Laporan Pengamatan Jaring Makanan',
      description: 'Buat bagan interaksi produsen, konsumen, dan dekomposer di lingkungan sekitar rumah. (DATA CONTOH)',
      subjectId: 'sub-ipa',
      classId: 'cls-8a',
      teacherId: 'tch-nur',
      teacherName: 'Nur Aisyah, S.Pd.',
      assignedDate: plusDays(-3),
      dueDate: plusDays(2),
      fileId: null,
      fileName: null,
      maxScore: 100,
      createdAt: now,
      updatedAt: now,
      isSimulationData: true,
    },
    {
      id: 'asg-4',
      title: 'Keragaman Budaya & Interaksi Sosial Nusantara',
      description: 'Rangkum faktor pendorong integrasi sosial di Indonesia beserta contoh nyata. (DATA CONTOH)',
      subjectId: 'sub-ips',
      classId: 'cls-8b',
      teacherId: 'tch-dedi',
      teacherName: 'Dedi Kurniawan, S.Pd.',
      assignedDate: plusDays(-2),
      dueDate: plusDays(5),
      fileId: null,
      fileName: null,
      maxScore: 100,
      createdAt: now,
      updatedAt: now,
      isSimulationData: true,
    },
    {
      id: 'asg-5',
      title: 'Adab Menuntut Ilmu dalam Islam',
      description: 'Tuliskan 3 dalil atau hikmah pentingnya menjaga etika kepada guru dan orang tua. (DATA CONTOH)',
      subjectId: 'sub-pai',
      classId: 'cls-9a',
      teacherId: 'tch-rizki',
      teacherName: 'Muhammad Rizki, S.Pd.I.',
      assignedDate: plusDays(-1),
      dueDate: plusDays(6),
      fileId: null,
      fileName: null,
      maxScore: 100,
      createdAt: now,
      updatedAt: now,
      isSimulationData: true,
    },
    {
      id: 'asg-6',
      title: 'Writing Essay: My School Environment',
      description: 'Tulis paragraf deskriptif dalam bahasa Inggris sepanjang 120–150 kata. (DATA CONTOH)',
      subjectId: 'sub-bing',
      classId: 'cls-9b',
      teacherId: 'tch-rina',
      teacherName: 'Rina Marlina, S.Pd.',
      assignedDate: plusDays(-2),
      dueDate: plusDays(4),
      fileId: null,
      fileName: null,
      maxScore: 100,
      createdAt: now,
      updatedAt: now,
      isSimulationData: true,
    },
  ];

  const submissions = [
    {
      id: 'subm-1',
      assignmentId: 'asg-1',
      studentId: 'stu-1',
      studentName: 'Andi Pratama',
      studentEmail: 'andi.pratama@simulasi.eduplan.id',
      classId: 'cls-7a',
      answerText: 'Penyelesaian 5 soal SPLV sudah dikerjakan lengkap beserta pembuktian substitusi.',
      fileId: 'file-sub-andi',
      fileName: 'DATA_CONTOH_Jawaban_Andi_Pratama.txt',
      submittedAt: now,
      status: 'graded' as const,
      score: 92,
      feedback: 'Langkah penyelesaian sangat runtut dan hasil tepat.',
      teacherComment: 'Pertahankan ketelitian saat memindahkan ruas persamaan.',
      gradedAt: now,
      gradedBy: 'Ahmad Fauzi, S.Pd.',
      locked: true,
      gradeHistory: [
        {
          score: 92,
          comment: 'Pertahankan ketelitian saat memindahkan ruas persamaan.',
          gradedAt: now,
          gradedBy: 'Ahmad Fauzi, S.Pd.',
        },
      ],
      isSimulationData: true,
    },
    {
      id: 'subm-2',
      assignmentId: 'asg-1',
      studentId: 'stu-2',
      studentName: 'Siti Nurhaliza',
      studentEmail: 'siti.nurhaliza@simulasi.eduplan.id',
      classId: 'cls-7a',
      answerText: 'Jawaban soal nomor 1 sampai 5 sudah selesai disusun.',
      fileId: null,
      fileName: null,
      submittedAt: now,
      status: 'submitted' as const,
      score: null,
      feedback: '',
      teacherComment: '',
      gradedAt: null,
      gradedBy: null,
      locked: false,
      gradeHistory: [],
      isSimulationData: true,
    },
    {
      id: 'subm-3',
      assignmentId: 'asg-2',
      studentId: 'stu-1',
      studentName: 'Andi Pratama',
      studentEmail: 'andi.pratama@simulasi.eduplan.id',
      classId: 'cls-7a',
      answerText: 'Identifikasi struktur tesis dan tiga argumen pendukung telah selesai.',
      fileId: null,
      fileName: null,
      submittedAt: now,
      status: 'graded' as const,
      score: 88,
      feedback: 'Analisis tesis sudah tepat, tambahkan kutipan fakta pendukung pada argumen kedua.',
      teacherComment: 'Sudah baik.',
      gradedAt: now,
      gradedBy: 'Siti Rahmawati, S.Pd.',
      locked: false,
      gradeHistory: [
        {
          score: 88,
          comment: 'Sudah baik.',
          gradedAt: now,
          gradedBy: 'Siti Rahmawati, S.Pd.',
        },
      ],
      isSimulationData: true,
    },
    {
      id: 'subm-4',
      assignmentId: 'asg-3',
      studentId: 'stu-4',
      studentName: 'Putri Amelia',
      studentEmail: 'putri.amelia@simulasi.eduplan.id',
      classId: 'cls-8a',
      answerText: 'Bagan ekosistem sawah dan hubungan trofik sudah dibuat lengkap.',
      fileId: null,
      fileName: null,
      submittedAt: now,
      status: 'graded' as const,
      score: 95,
      feedback: 'Sangat jelas dan akurat.',
      teacherComment: 'Bagan lengkap hingga tingkat dekomposer.',
      gradedAt: now,
      gradedBy: 'Nur Aisyah, S.Pd.',
      locked: true,
      gradeHistory: [
        {
          score: 95,
          comment: 'Bagan lengkap hingga tingkat dekomposer.',
          gradedAt: now,
          gradedBy: 'Nur Aisyah, S.Pd.',
        },
      ],
      isSimulationData: true,
    },
  ];

  const attendance = [
    { id: 'att-1', date: today, classId: 'cls-7a', subjectId: 'sub-mtk', teacherId: 'tch-ahmad', studentId: 'stu-1', status: 'Hadir' as const, note: '', updatedAt: now, isSimulationData: true },
    { id: 'att-2', date: today, classId: 'cls-7a', subjectId: 'sub-mtk', teacherId: 'tch-ahmad', studentId: 'stu-2', status: 'Hadir' as const, note: '', updatedAt: now, isSimulationData: true },
    { id: 'att-3', date: today, classId: 'cls-7b', subjectId: 'sub-bind', teacherId: 'tch-siti', studentId: 'stu-3', status: 'Hadir' as const, note: '', updatedAt: now, isSimulationData: true },
    { id: 'att-4', date: today, classId: 'cls-8a', subjectId: 'sub-ipa', teacherId: 'tch-nur', studentId: 'stu-4', status: 'Hadir' as const, note: '', updatedAt: now, isSimulationData: true },
    { id: 'att-5', date: today, classId: 'cls-8b', subjectId: 'sub-ips', teacherId: 'tch-dedi', studentId: 'stu-5', status: 'Izin' as const, note: 'Izin kegiatan lomba OSN', updatedAt: now, isSimulationData: true },
    { id: 'att-6', date: today, classId: 'cls-9a', subjectId: 'sub-pai', teacherId: 'tch-rizki', studentId: 'stu-6', status: 'Hadir' as const, note: '', updatedAt: now, isSimulationData: true },
    { id: 'att-7', date: today, classId: 'cls-9a', subjectId: 'sub-pai', teacherId: 'tch-rizki', studentId: 'stu-7', status: 'Sakit' as const, note: 'Surat keterangan orang tua', updatedAt: now, isSimulationData: true },
    { id: 'att-8', date: today, classId: 'cls-9b', subjectId: 'sub-bing', teacherId: 'tch-rina', studentId: 'stu-8', status: 'Hadir' as const, note: '', updatedAt: now, isSimulationData: true },
  ];

  const calendarEvents = [
    {
      id: 'cal-1',
      title: 'Rapat Koordinasi Kurikulum Semester Ganjil (DATA CONTOH)',
      date: plusDays(1),
      endDate: plusDays(1),
      type: 'Kegiatan Sekolah' as const,
      description: 'Evaluasi kesiapan modul MPI dan jadwal pembelajaran seluruh kelas.',
      createdBy: 'Admin Sistem',
      isSimulationData: true,
    },
    {
      id: 'cal-2',
      title: 'Penilaian Tengah Semester (PTS) Digital (DATA CONTOH)',
      date: plusDays(7),
      endDate: plusDays(11),
      type: 'Ujian' as const,
      description: 'Pelaksanaan ujian tengah semester terintegrasi untuk kelas VII, VIII, dan IX.',
      createdBy: 'Admin Sistem',
      isSimulationData: true,
    },
    {
      id: 'cal-3',
      title: 'Hari Libur Nasional Akademik (DATA CONTOH)',
      date: plusDays(14),
      endDate: plusDays(14),
      type: 'Libur Akademik' as const,
      description: 'Kegiatan belajar mengajar diliburkan sesuai kalender pendidikan.',
      createdBy: 'Admin Sistem',
      isSimulationData: true,
    },
    {
      id: 'cal-4',
      title: 'Workshop Literasi Sains & Informatika (DATA CONTOH)',
      date: plusDays(4),
      endDate: plusDays(4),
      type: 'Pembelajaran' as const,
      description: 'Praktik proyek terpadu kelas VIII di Laboratorium IPA dan Komputer.',
      createdBy: 'Admin Sistem',
      isSimulationData: true,
    },
  ];

  const announcements = [
    {
      id: 'ann-1',
      title: 'Pembaruan Jadwal Semester Ganjil Tahun Ajaran 2026/2027 (DATA CONTOH)',
      content: 'Seluruh Guru dan Siswa diimbau memeriksa jadwal pelajaran terbaru pada menu Jadwal. Tidak ada perubahan ruangan untuk kelas VII A dan VIII A.',
      targetRole: 'all' as const,
      authorEmail: 'admin@eduplan-mpi.id',
      createdAt: now,
      isSimulationData: true,
    },
    {
      id: 'ann-2',
      title: 'Batas Finalisasi Penilaian Tugas Minggu Ini (DATA CONTOH)',
      content: 'Bapak/Ibu Guru mohon melakukan finalisasi penilaian tugas sebelum hari Sabtu pukul 16:00.',
      targetRole: 'guru' as const,
      authorEmail: 'admin@eduplan-mpi.id',
      createdAt: now,
      isSimulationData: true,
    },
  ];

  const notifications = [
    {
      id: 'not-1',
      title: 'Pengumuman Akademik Baru',
      message: 'Jadwal pelajaran Semester Ganjil 2026/2027 telah diperbarui.',
      category: 'pengumuman' as const,
      targetRole: 'all' as const,
      targetUserId: null,
      targetClassId: null,
      readByUserIds: [],
      createdAt: now,
      isSimulationData: true,
    },
    {
      id: 'not-2',
      title: 'Tugas Baru: Persamaan Linear Satu Variabel',
      message: 'Ahmad Fauzi, S.Pd. menambahkan tugas Matematika untuk Kelas VII A.',
      category: 'tugas' as const,
      targetRole: 'siswa' as const,
      targetUserId: null,
      targetClassId: 'cls-7a',
      readByUserIds: [],
      createdAt: now,
      isSimulationData: true,
    },
    {
      id: 'not-3',
      title: 'Kalender Akademik: PTS Digital',
      message: 'Penilaian Tengah Semester dijadwalkan mulai 7 hari lagi.',
      category: 'kalender' as const,
      targetRole: 'all' as const,
      targetUserId: null,
      targetClassId: null,
      readByUserIds: [],
      createdAt: now,
      isSimulationData: true,
    },
  ];

  const activityLogs = [
    {
      id: 'log-1',
      actorEmail: 'sistem@eduplan-mpi.id',
      actorRole: 'system' as const,
      action: 'INISIALISASI_DATA_CONTOH',
      detail: 'Data simulasi sekolah (6 kelas, 12 mapel, 6 guru, 8 siswa, jadwal Senin-Sabtu) dimuat.',
      timestamp: now,
    },
  ];

  return {
    users: [],
    adminConfig: {
      claimedAdmin: null,
    },
    classes,
    subjects,
    teachers,
    students,
    schedules,
    materials,
    assignments,
    submissions,
    attendance,
    calendarEvents,
    announcements,
    notifications,
    activityLogs,
    settings: {
      schoolName: 'SMP EduPlan Digital (DATA SIMULASI)',
      academicYear: '2026/2027',
      semester: 'Ganjil',
      passingGradeKkm: 75,
      requireAdminApproval: false,
      rooms: ['Ruang 101', 'Ruang 102', 'Ruang 201', 'Ruang 202', 'Ruang 301', 'Ruang 302', 'Lab IPA', 'Lab Komputer', 'Lapangan Utama', 'Aula Seni'],
      appConfig: createDefaultAppConfig(),
      gradingCategories: createDefaultGradingCategories(),
      gradeScale: createDefaultGradeScale(),
      notificationPrefs: createDefaultNotificationPrefs(),
    },
    files,
    modules: createInitialModules(),
    progress: [],
    passwordResets: [],
  };
}
