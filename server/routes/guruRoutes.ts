import crypto from 'node:crypto';
import { Router } from 'express';
import type { Response } from 'express';
import { authenticate, requireRole } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { findScheduleConflict, VALID_DAYS } from '../scheduleUtils.ts';
import { appendActivityLog, readDb, writeDb } from '../store.ts';
import type { AttendanceStatus, DatabaseSchema, LessonStep, MpiModule, QuizQuestion, SafeUser, ScheduleSlot, TeacherProfile } from '../types.ts';

function saveUploadedFile(
  db: DatabaseSchema,
  file: unknown,
  uploadedBy: string
): { fileId: string; fileName: string; fileType: string } | null {
  if (!file || typeof file !== 'object') return null;
  const f = file as Record<string, unknown>;
  const fileName = typeof f.fileName === 'string' ? f.fileName.trim().slice(0, 120) : '';
  const mimeType = typeof f.mimeType === 'string' ? f.mimeType.trim().slice(0, 120) : 'application/octet-stream';
  const dataUrl = typeof f.dataUrl === 'string' ? f.dataUrl : '';
  if (!fileName || !dataUrl.startsWith('data:') || dataUrl.length > 3_000_000) {
    return null;
  }
  const id = `file-${crypto.randomUUID().slice(0, 10)}`;
  db.files.push({
    id,
    fileName,
    mimeType,
    sizeBytes: Math.round((dataUrl.length * 3) / 4),
    dataUrl,
    uploadedBy,
    createdAt: new Date().toISOString(),
  });
  const ext = fileName.split('.').pop()?.toUpperCase() || 'DOKUMEN';
  return { fileId: id, fileName, fileType: ext };
}

export function ensureTeacherProfile(db: DatabaseSchema, authUser: SafeUser): TeacherProfile {
  let profile = db.teachers.find((t) => t.userId === authUser.id || t.email === authUser.email);
  if (!profile) {
    const defaultSubj = db.subjects[7]?.id ?? db.subjects[0]?.id ?? 'sub-inf';
    const defaultClasses = db.classes.slice(0, 2).map((c) => c.id);
    profile = {
      id: `tch-${authUser.id.slice(0, 12)}`,
      userId: authUser.id,
      name: authUser.displayName,
      email: authUser.email,
      nipSimulasi: `SIM-G-${Math.floor(1100 + Math.random() * 8800)}`,
      subjectIds: [defaultSubj],
      classIds: defaultClasses,
      status: 'active',
      isSimulationData: false,
      createdAt: new Date().toISOString(),
    };
    db.teachers.push(profile);
    writeDb(db);
  } else if (!profile.userId) {
    profile.userId = authUser.id;
    writeDb(db);
  }
  return profile;
}

function validateMpiModulePayload(body: unknown): {
  error?: string;
  data?: Omit<MpiModule, 'id' | 'teacherId' | 'teacherEmail' | 'createdAt' | 'updatedAt'>;
} {
  if (!body || typeof body !== 'object') return { error: 'Payload modul tidak valid.' };
  const b = body as Record<string, unknown>;
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  const subject = typeof b.subject === 'string' ? b.subject.trim() : '';
  const gradeLevel = typeof b.gradeLevel === 'string' ? b.gradeLevel.trim() : '';
  const learningObjective = typeof b.learningObjective === 'string' ? b.learningObjective.trim() : '';
  const durationMinutes = Number(b.durationMinutes);
  const published = typeof b.published === 'boolean' ? b.published : true;

  if (title.length < 4 || title.length > 140) return { error: 'Judul modul harus 4 hingga 140 karakter.' };
  if (subject.length < 2 || subject.length > 80) return { error: 'Mata pelajaran wajib diisi.' };
  if (gradeLevel.length < 2 || gradeLevel.length > 60) return { error: 'Jenjang/kelas wajib diisi.' };
  if (learningObjective.length < 10 || learningObjective.length > 600) {
    return { error: 'Tujuan pembelajaran minimal 10 karakter.' };
  }
  if (!Number.isFinite(durationMinutes) || durationMinutes < 5 || durationMinutes > 240) {
    return { error: 'Durasi harus antara 5 hingga 240 menit.' };
  }
  if (!Array.isArray(b.steps) || b.steps.length < 1 || b.steps.length > 10) {
    return { error: 'Modul wajib memiliki 1 hingga 10 langkah materi.' };
  }
  const steps: LessonStep[] = [];
  for (let i = 0; i < b.steps.length; i++) {
    const raw = b.steps[i] as Record<string, unknown>;
    const stepTitle = typeof raw?.title === 'string' ? raw.title.trim() : '';
    const summary = typeof raw?.summary === 'string' ? raw.summary.trim() : '';
    const keyConcept = typeof raw?.keyConcept === 'string' ? raw.keyConcept.trim() : '';
    if (stepTitle.length < 3 || summary.length < 10) {
      return { error: `Langkah materi #${i + 1} belum lengkap.` };
    }
    steps.push({
      id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 40) : `step-${i + 1}`,
      title: stepTitle.slice(0, 120),
      summary: summary.slice(0, 1000),
      keyConcept: keyConcept.slice(0, 200),
    });
  }

  if (!Array.isArray(b.quiz) || b.quiz.length < 1 || b.quiz.length > 15) {
    return { error: 'Modul wajib memiliki 1 hingga 15 soal kuis.' };
  }
  const quiz: QuizQuestion[] = [];
  for (let i = 0; i < b.quiz.length; i++) {
    const raw = b.quiz[i] as Record<string, unknown>;
    const prompt = typeof raw?.prompt === 'string' ? raw.prompt.trim() : '';
    const explanation = typeof raw?.explanation === 'string' ? raw.explanation.trim() : '';
    const options = Array.isArray(raw?.options)
      ? raw.options.map((o) => (typeof o === 'string' ? o.trim() : '')).filter(Boolean)
      : [];
    const correctIndex = Number(raw?.correctIndex);
    if (
      prompt.length < 5 ||
      options.length < 2 ||
      options.length > 5 ||
      !Number.isInteger(correctIndex) ||
      correctIndex < 0 ||
      correctIndex >= options.length
    ) {
      return { error: `Soal kuis #${i + 1} belum valid.` };
    }
    quiz.push({
      id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 40) : `q-${i + 1}`,
      prompt: prompt.slice(0, 400),
      options: options.map((o) => o.slice(0, 200)),
      correctIndex,
      explanation: explanation.slice(0, 400) || 'Tinjau kembali ringkasan materi.',
    });
  }

  return {
    data: {
      title,
      subject,
      gradeLevel,
      durationMinutes: Math.round(durationMinutes),
      learningObjective,
      steps,
      quiz,
      published,
    },
  };
}

export function createGuruRouter(): Router {
  const router = Router();
  router.use(authenticate, requireRole('guru'));

  router.get('/workspace', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);

    const teacherSchedules = db.schedules.filter((s) => s.teacherId === teacher.id);
    const taughtClassIds = Array.from(
      new Set([...teacher.classIds, ...teacherSchedules.map((s) => s.classId)])
    );
    const taughtSubjectIds = Array.from(
      new Set([...teacher.subjectIds, ...teacherSchedules.map((s) => s.subjectId)])
    );

    const myClasses = db.classes.filter((c) => taughtClassIds.includes(c.id));
    const mySubjects = db.subjects.filter((s) => taughtSubjectIds.includes(s.id));
    const myStudents = db.students.filter((s) => taughtClassIds.includes(s.classId));

    const myMaterials = db.materials.filter((m) => m.teacherId === teacher.id || m.teacherId === req.authUser!.id);
    const myAssignments = db.assignments.filter((a) => a.teacherId === teacher.id || a.teacherId === req.authUser!.id);
    const myAssignmentIds = new Set(myAssignments.map((a) => a.id));
    const mySubmissions = db.submissions.filter((sub) => myAssignmentIds.has(sub.assignmentId));
    const ungradedSubmissions = mySubmissions.filter((sub) => sub.score === null);

    res.json({
      teacher,
      stats: {
        classesCount: myClasses.length,
        subjectsCount: mySubjects.length,
        assignmentsCount: myAssignments.length,
        submittedCount: mySubmissions.length,
        ungradedCount: ungradedSubmissions.length,
        studentsCount: myStudents.length,
      },
      allClasses: db.classes,
      allSubjects: db.subjects,
      myClasses,
      mySubjects,
      myStudents,
      allTeachers: db.teachers,
      schedules: teacherSchedules,
      materials: myMaterials,
      assignments: myAssignments,
      submissions: mySubmissions,
      attendance: db.attendance.filter((a) => taughtClassIds.includes(a.classId)),
      announcements: db.announcements.filter((a) => a.targetRole === 'all' || a.targetRole === 'guru'),
      calendarEvents: db.calendarEvents,
      settings: db.settings,
      appConfig: db.settings.appConfig,
      activityLogs: db.activityLogs
        .filter((log) => log.actorEmail === req.authUser!.email || log.actorRole === 'siswa')
        .slice(0, 15),
    });
  });

  // ---- GURU TEACHING SCHEDULE CRUD (SCOPED TO OWN TEACHER ID) ----
  router.post('/schedules', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const { day, startTime, endTime, subjectId, classId, room } = req.body ?? {};
    if (!VALID_DAYS.includes(day)) {
      res.status(400).json({ error: 'Hari harus antara Senin sampai Sabtu.' });
      return;
    }
    if (!db.subjects.some((s) => s.id === subjectId) || !db.classes.some((c) => c.id === classId)) {
      res.status(400).json({ error: 'Mata pelajaran atau kelas tidak valid.' });
      return;
    }
    if (typeof room !== 'string' || room.trim().length < 2) {
      res.status(400).json({ error: 'Ruangan wajib dipilih atau diisi.' });
      return;
    }

    const candidate: Omit<ScheduleSlot, 'id'> = {
      day,
      startTime: String(startTime ?? ''),
      endTime: String(endTime ?? ''),
      subjectId,
      teacherId: teacher.id,
      classId,
      room: room.trim().slice(0, 50),
      isSimulationData: false,
    };

    const conflict = findScheduleConflict(db.schedules, candidate);
    if (conflict) {
      res.status(409).json({ error: conflict });
      return;
    }

    const slot: ScheduleSlot = { id: `sch-${crypto.randomUUID().slice(0, 8)}`, ...candidate };
    db.schedules.push(slot);
    if (!teacher.classIds.includes(classId)) teacher.classIds.push(classId);
    if (!teacher.subjectIds.includes(subjectId)) teacher.subjectIds.push(subjectId);

    const subj = db.subjects.find((s) => s.id === subjectId)?.name ?? 'Pelajaran';
    const cls = db.classes.find((c) => c.id === classId)?.name ?? 'Kelas';
    const now = new Date().toISOString();
    if (db.settings.notificationPrefs?.notifyScheduleChanges !== false) {
      db.notifications.unshift(
        {
          id: `not-${crypto.randomUUID().slice(0, 8)}`,
          title: 'Jadwal Mengajar Baru',
          message: `${teacher.name} menambahkan jadwal ${subj} untuk ${cls} (${day}, ${slot.startTime}–${slot.endTime} di ${slot.room}).`,
          category: 'jadwal',
          targetRole: 'siswa',
          targetUserId: null,
          targetClassId: classId,
          readByUserIds: [],
          createdAt: now,
        },
        {
          id: `not-${crypto.randomUUID().slice(0, 8)}`,
          title: 'Aktivitas Jadwal Guru',
          message: `${teacher.name} menambahkan jadwal ${subj} (${cls}, ${day} ${slot.startTime}–${slot.endTime}).`,
          category: 'jadwal',
          targetRole: 'admin',
          targetUserId: null,
          targetClassId: null,
          readByUserIds: [],
          createdAt: now,
        }
      );
    }

    appendActivityLog(db, req.authUser!.email, 'guru', 'TAMBAH_JADWAL_GURU', `${day} ${slot.startTime}-${slot.endTime} ${subj} (${cls})`);
    writeDb(db);
    res.status(201).json({ schedule: slot });
  });

  router.put('/schedules/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const existing = db.schedules.find((s) => s.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
      return;
    }
    if (existing.teacherId !== teacher.id) {
      res.status(403).json({ error: 'Anda hanya berwenang mengubah jadwal mengajar milik Anda sendiri.' });
      return;
    }
    const { day, startTime, endTime, subjectId, classId, room } = req.body ?? {};
    const nextSubjectId = typeof subjectId === 'string' && db.subjects.some((s) => s.id === subjectId) ? subjectId : existing.subjectId;
    const nextClassId = typeof classId === 'string' && db.classes.some((c) => c.id === classId) ? classId : existing.classId;
    const candidate: Omit<ScheduleSlot, 'id'> = {
      day: VALID_DAYS.includes(day) ? day : existing.day,
      startTime: typeof startTime === 'string' ? startTime : existing.startTime,
      endTime: typeof endTime === 'string' ? endTime : existing.endTime,
      subjectId: nextSubjectId,
      teacherId: teacher.id,
      classId: nextClassId,
      room: typeof room === 'string' && room.trim() ? room.trim().slice(0, 50) : existing.room,
      isSimulationData: false,
    };

    const conflict = findScheduleConflict(db.schedules, candidate, existing.id);
    if (conflict) {
      res.status(409).json({ error: conflict });
      return;
    }

    Object.assign(existing, candidate);
    if (!teacher.classIds.includes(nextClassId)) teacher.classIds.push(nextClassId);
    if (!teacher.subjectIds.includes(nextSubjectId)) teacher.subjectIds.push(nextSubjectId);

    const subj = db.subjects.find((s) => s.id === existing.subjectId)?.name ?? 'Pelajaran';
    const cls = db.classes.find((c) => c.id === existing.classId)?.name ?? 'Kelas';
    const now = new Date().toISOString();
    if (db.settings.notificationPrefs?.notifyScheduleChanges !== false) {
      db.notifications.unshift({
        id: `not-${crypto.randomUUID().slice(0, 8)}`,
        title: 'Pembaruan Jadwal Pelajaran',
        message: `${teacher.name} memperbarui jadwal ${subj} (${cls}) menjadi ${existing.day} ${existing.startTime}–${existing.endTime} di ${existing.room}.`,
        category: 'jadwal',
        targetRole: 'siswa',
        targetUserId: null,
        targetClassId: existing.classId,
        readByUserIds: [],
        createdAt: now,
      });
    }
    appendActivityLog(db, req.authUser!.email, 'guru', 'EDIT_JADWAL_GURU', `Memperbarui jadwal ${existing.day} ${existing.startTime} (${subj})`);
    writeDb(db);
    res.json({ schedule: existing });
  });

  router.delete('/schedules/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const idx = db.schedules.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
      return;
    }
    const removed = db.schedules[idx]!;
    if (removed.teacherId !== teacher.id) {
      res.status(403).json({ error: 'Anda hanya berwenang menghapus jadwal mengajar milik Anda sendiri.' });
      return;
    }
    db.schedules.splice(idx, 1);
    appendActivityLog(db, req.authUser!.email, 'guru', 'HAPUS_JADWAL_GURU', `Menghapus jadwal ${removed.day} ${removed.startTime}-${removed.endTime}`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- MATERIALS CRUD ----
  router.post('/materials', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const { title, description, subjectId, classIds, file } = req.body ?? {};

    if (typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ error: 'Judul materi minimal 3 karakter.' });
      return;
    }
    if (!db.subjects.some((s) => s.id === subjectId)) {
      res.status(400).json({ error: 'Pilih mata pelajaran yang valid.' });
      return;
    }
    const targetClasses = Array.isArray(classIds)
      ? classIds.filter((id): id is string => typeof id === 'string' && db.classes.some((c) => c.id === id))
      : [];
    if (targetClasses.length === 0) {
      res.status(400).json({ error: 'Pilih minimal 1 kelas penerima materi.' });
      return;
    }

    const uploaded = saveUploadedFile(db, file, req.authUser!.email);
    const now = new Date().toISOString();
    const mat = {
      id: `mat-${crypto.randomUUID().slice(0, 8)}`,
      title: title.trim().slice(0, 140),
      description: typeof description === 'string' ? description.trim().slice(0, 1000) : '',
      subjectId,
      classIds: targetClasses,
      teacherId: teacher.id,
      teacherName: teacher.name,
      fileId: uploaded?.fileId ?? null,
      fileName: uploaded?.fileName ?? null,
      fileType: uploaded?.fileType ?? 'Materi Digital',
      archived: false,
      createdAt: now,
      updatedAt: now,
      isSimulationData: false,
    };
    db.materials.unshift(mat);

    const subjName = db.subjects.find((s) => s.id === subjectId)?.name ?? 'Pelajaran';
    for (const clsId of targetClasses) {
      db.notifications.unshift({
        id: `not-${crypto.randomUUID().slice(0, 8)}`,
        title: `Materi Baru: ${mat.title}`,
        message: `${teacher.name} mengunggah materi ${subjName}.`,
        category: 'materi',
        targetRole: 'siswa',
        targetUserId: null,
        targetClassId: clsId,
        readByUserIds: [],
        createdAt: now,
      });
    }

    appendActivityLog(db, req.authUser!.email, 'guru', 'UNGGAH_MATERI', `Mengunggah materi "${mat.title}"`);
    writeDb(db);
    res.status(201).json({ material: mat });
  });

  router.put('/materials/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const mat = db.materials.find((m) => m.id === req.params.id);
    if (!mat) {
      res.status(404).json({ error: 'Materi tidak ditemukan.' });
      return;
    }
    if (mat.teacherId !== teacher.id && mat.teacherId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda hanya berwenang mengubah materi milik Anda sendiri.' });
      return;
    }
    const { title, description, subjectId, classIds, file } = req.body ?? {};
    if (typeof title === 'string' && title.trim().length >= 3) mat.title = title.trim().slice(0, 140);
    if (typeof description === 'string') mat.description = description.trim().slice(0, 1000);
    if (typeof subjectId === 'string' && db.subjects.some((s) => s.id === subjectId)) mat.subjectId = subjectId;
    if (Array.isArray(classIds)) {
      const validIds = classIds.filter((id): id is string => typeof id === 'string' && db.classes.some((c) => c.id === id));
      if (validIds.length > 0) mat.classIds = validIds;
    }
    const uploaded = saveUploadedFile(db, file, req.authUser!.email);
    if (uploaded) {
      mat.fileId = uploaded.fileId;
      mat.fileName = uploaded.fileName;
      mat.fileType = uploaded.fileType;
    }
    mat.updatedAt = new Date().toISOString();
    appendActivityLog(db, req.authUser!.email, 'guru', 'EDIT_MATERI', `Memperbarui materi "${mat.title}"`);
    writeDb(db);
    res.json({ material: mat });
  });

  router.delete('/materials/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const idx = db.materials.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Materi tidak ditemukan.' });
      return;
    }
    const mat = db.materials[idx]!;
    if (mat.teacherId !== teacher.id && mat.teacherId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda hanya berwenang menghapus materi milik Anda sendiri.' });
      return;
    }
    db.materials.splice(idx, 1);
    appendActivityLog(db, req.authUser!.email, 'guru', 'HAPUS_MATERI', `Menghapus materi "${mat.title}"`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- ASSIGNMENTS CRUD ----
  router.post('/assignments', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const { title, description, subjectId, classId, assignedDate, dueDate, file } = req.body ?? {};

    if (typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ error: 'Judul tugas minimal 3 karakter.' });
      return;
    }
    if (!db.subjects.some((s) => s.id === subjectId) || !db.classes.some((c) => c.id === classId)) {
      res.status(400).json({ error: 'Pilih mata pelajaran dan kelas yang valid.' });
      return;
    }
    if (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      res.status(400).json({ error: 'Batas pengumpulan (YYYY-MM-DD) wajib diisi.' });
      return;
    }

    const uploaded = saveUploadedFile(db, file, req.authUser!.email);
    const now = new Date().toISOString();
    const asg = {
      id: `asg-${crypto.randomUUID().slice(0, 8)}`,
      title: title.trim().slice(0, 140),
      description: typeof description === 'string' ? description.trim().slice(0, 1500) : '',
      subjectId,
      classId,
      teacherId: teacher.id,
      teacherName: teacher.name,
      assignedDate: typeof assignedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(assignedDate) ? assignedDate : now.slice(0, 10),
      dueDate,
      fileId: uploaded?.fileId ?? null,
      fileName: uploaded?.fileName ?? null,
      maxScore: 100,
      createdAt: now,
      updatedAt: now,
      isSimulationData: false,
    };
    db.assignments.unshift(asg);

    const subjName = db.subjects.find((s) => s.id === subjectId)?.name ?? 'Mapel';
    db.notifications.unshift({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      title: `Tugas Baru: ${asg.title}`,
      message: `${teacher.name} memberikan tugas ${subjName}. Batas pengumpulan: ${asg.dueDate}.`,
      category: 'tugas',
      targetRole: 'siswa',
      targetUserId: null,
      targetClassId: classId,
      readByUserIds: [],
      createdAt: now,
    });
    appendActivityLog(db, req.authUser!.email, 'guru', 'BUAT_TUGAS', `Membuat tugas "${asg.title}"`);
    writeDb(db);
    res.status(201).json({ assignment: asg });
  });

  router.put('/assignments/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const asg = db.assignments.find((a) => a.id === req.params.id);
    if (!asg) {
      res.status(404).json({ error: 'Tugas tidak ditemukan.' });
      return;
    }
    if (asg.teacherId !== teacher.id && asg.teacherId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda hanya berwenang mengubah tugas milik Anda sendiri.' });
      return;
    }
    const { title, description, subjectId, classId, assignedDate, dueDate, file } = req.body ?? {};
    if (typeof title === 'string' && title.trim().length >= 3) asg.title = title.trim().slice(0, 140);
    if (typeof description === 'string') asg.description = description.trim().slice(0, 1500);
    if (typeof subjectId === 'string' && db.subjects.some((s) => s.id === subjectId)) asg.subjectId = subjectId;
    if (typeof classId === 'string' && db.classes.some((c) => c.id === classId)) asg.classId = classId;
    if (typeof assignedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(assignedDate)) asg.assignedDate = assignedDate;
    if (typeof dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dueDate)) asg.dueDate = dueDate;
    const uploaded = saveUploadedFile(db, file, req.authUser!.email);
    if (uploaded) {
      asg.fileId = uploaded.fileId;
      asg.fileName = uploaded.fileName;
    }
    asg.updatedAt = new Date().toISOString();
    appendActivityLog(db, req.authUser!.email, 'guru', 'EDIT_TUGAS', `Memperbarui tugas "${asg.title}"`);
    writeDb(db);
    res.json({ assignment: asg });
  });

  router.delete('/assignments/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const idx = db.assignments.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Tugas tidak ditemukan.' });
      return;
    }
    const asg = db.assignments[idx]!;
    if (asg.teacherId !== teacher.id && asg.teacherId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda hanya berwenang menghapus tugas milik Anda sendiri.' });
      return;
    }
    db.assignments.splice(idx, 1);
    db.submissions = db.submissions.filter((s) => s.assignmentId !== asg.id);
    appendActivityLog(db, req.authUser!.email, 'guru', 'HAPUS_TUGAS', `Menghapus tugas "${asg.title}"`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- GRADING SUBMISSIONS WITH LOCKING & HISTORY ----
  router.put('/submissions/:id/grade', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const sub = db.submissions.find((s) => s.id === req.params.id);
    if (!sub) {
      res.status(404).json({ error: 'Pengumpulan tugas tidak ditemukan.' });
      return;
    }
    const asg = db.assignments.find((a) => a.id === sub.assignmentId);
    if (!asg || (asg.teacherId !== teacher.id && asg.teacherId !== req.authUser!.id)) {
      res.status(403).json({ error: 'Anda tidak berwenang menilai tugas dari Guru lain.' });
      return;
    }
    if (sub.locked) {
      res.status(403).json({ error: 'Nilai sudah dikunci setelah finalisasi dan tidak dapat diubah lagi.' });
      return;
    }

    const score = Number(req.body?.score);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      res.status(400).json({ error: 'Nilai harus berupa angka 0 sampai 100.' });
      return;
    }
    const teacherComment = typeof req.body?.teacherComment === 'string' ? req.body.teacherComment.trim().slice(0, 600) : '';
    const feedback = typeof req.body?.feedback === 'string' ? req.body.feedback.trim().slice(0, 600) : teacherComment;
    const lockNow = Boolean(req.body?.locked);
    const now = new Date().toISOString();

    sub.score = Math.round(score);
    sub.teacherComment = teacherComment;
    sub.feedback = feedback;
    sub.status = 'graded';
    sub.gradedAt = now;
    sub.gradedBy = teacher.name;
    sub.locked = lockNow;
    sub.gradeHistory.push({
      score: sub.score,
      comment: teacherComment || feedback,
      gradedAt: now,
      gradedBy: teacher.name,
    });

    const studentRec = db.students.find((st) => st.id === sub.studentId);
    db.notifications.unshift({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      title: `Nilai Keluar: ${asg.title}`,
      message: `Nilai Anda: ${sub.score}/100${lockNow ? ' (Final)' : ''}. ${teacherComment}`,
      category: 'nilai',
      targetRole: 'siswa',
      targetUserId: studentRec?.userId ?? null,
      targetClassId: sub.classId,
      readByUserIds: [],
      createdAt: now,
    });
    appendActivityLog(
      db,
      req.authUser!.email,
      'guru',
      lockNow ? 'KUNCI_NILAI' : 'NILAI_TUGAS',
      `Memberi nilai ${sub.score} untuk ${sub.studentName} pada "${asg.title}"`
    );
    writeDb(db);
    res.json({ submission: sub });
  });

  // ---- ATTENDANCE RECORDING ----
  router.post('/attendance', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = ensureTeacherProfile(db, req.authUser!);
    const { date, classId, subjectId, entries } = req.body ?? {};
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Tanggal absensi tidak valid (YYYY-MM-DD).' });
      return;
    }
    if (!db.classes.some((c) => c.id === classId) || !db.subjects.some((s) => s.id === subjectId)) {
      res.status(400).json({ error: 'Kelas atau mata pelajaran tidak valid.' });
      return;
    }
    if (!Array.isArray(entries) || entries.length === 0) {
      res.status(400).json({ error: 'Daftar kehadiran siswa wajib diisi.' });
      return;
    }

    const validStatuses: AttendanceStatus[] = ['Hadir', 'Izin', 'Sakit', 'Alpa'];
    const now = new Date().toISOString();
    let count = 0;

    for (const raw of entries) {
      const entry = raw as Record<string, unknown>;
      const studentId = typeof entry?.studentId === 'string' ? entry.studentId : '';
      const status = entry?.status as AttendanceStatus;
      const note = typeof entry?.note === 'string' ? entry.note.trim().slice(0, 200) : '';
      if (!db.students.some((s) => s.id === studentId && s.classId === classId) || !validStatuses.includes(status)) {
        continue;
      }

      const existing = db.attendance.find(
        (a) => a.date === date && a.classId === classId && a.subjectId === subjectId && a.studentId === studentId
      );
      if (existing) {
        existing.status = status;
        existing.note = note;
        existing.teacherId = teacher.id;
        existing.updatedAt = now;
      } else {
        db.attendance.push({
          id: `att-${crypto.randomUUID().slice(0, 8)}`,
          date,
          classId,
          subjectId,
          teacherId: teacher.id,
          studentId,
          status,
          note,
          updatedAt: now,
          isSimulationData: false,
        });
      }
      count += 1;
    }

    appendActivityLog(db, req.authUser!.email, 'guru', 'CATAT_ABSENSI', `Menyimpan ${count} catatan absensi (${date})`);
    writeDb(db);
    res.json({ ok: true, savedCount: count });
  });

  // ---- EXISTING INTERACTIVE MPI MODULES (PRESERVED) ----
  router.get('/modules', (req: AuthenticatedRequest, res: Response) => {
    const teacherId = req.authUser!.id;
    const db = readDb();
    const ownModules = db.modules.filter((m) => m.teacherId === teacherId);
    const referenceModules = db.modules.filter((m) => m.teacherId === 'system-curriculum');
    const submissionsByModule: Record<string, number> = Object.create(null);
    for (const mod of ownModules) {
      submissionsByModule[mod.id] = db.progress.filter((p) => p.moduleId === mod.id && p.submittedAt !== null).length;
    }
    res.json({
      ownModules: ownModules.map((m) => ({ ...m, submissionCount: submissionsByModule[m.id] ?? 0 })),
      referenceModules,
    });
  });

  router.post('/modules', (req: AuthenticatedRequest, res: Response) => {
    const validated = validateMpiModulePayload(req.body);
    if (validated.error || !validated.data) {
      res.status(400).json({ error: validated.error });
      return;
    }
    const db = readDb();
    const now = new Date().toISOString();
    const newModule: MpiModule = {
      id: `mpi-${crypto.randomUUID().slice(0, 12)}`,
      teacherId: req.authUser!.id,
      teacherEmail: req.authUser!.email,
      ...validated.data,
      createdAt: now,
      updatedAt: now,
    };
    db.modules.unshift(newModule);
    writeDb(db);
    res.status(201).json({ module: newModule });
  });

  router.put('/modules/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const mod = db.modules.find((m) => m.id === req.params.id);
    if (!mod) {
      res.status(404).json({ error: 'Modul tidak ditemukan.' });
      return;
    }
    if (mod.teacherId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda hanya berwenang mengubah modul MPI milik Anda sendiri.' });
      return;
    }
    const validated = validateMpiModulePayload(req.body);
    if (validated.error || !validated.data) {
      res.status(400).json({ error: validated.error });
      return;
    }
    Object.assign(mod, validated.data, { updatedAt: new Date().toISOString() });
    writeDb(db);
    res.json({ module: mod });
  });

  router.delete('/modules/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const idx = db.modules.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Modul tidak ditemukan.' });
      return;
    }
    if (db.modules[idx]!.teacherId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda hanya berwenang menghapus modul MPI milik Anda sendiri.' });
      return;
    }
    const modId = db.modules[idx]!.id;
    db.modules.splice(idx, 1);
    db.progress = db.progress.filter((p) => p.moduleId !== modId);
    writeDb(db);
    res.json({ ok: true });
  });

  router.get('/modules/:id/submissions', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const mod = db.modules.find((m) => m.id === req.params.id);
    if (!mod) {
      res.status(404).json({ error: 'Modul tidak ditemukan.' });
      return;
    }
    if (mod.teacherId !== req.authUser!.id) {
      res.status(403).json({ error: 'Anda hanya dapat melihat nilai untuk modul milik Anda sendiri.' });
      return;
    }
    const submissions = db.progress
      .filter((p) => p.moduleId === mod.id)
      .map((p) => ({
        studentEmail: p.studentEmail,
        completedSteps: p.completedStepIds.length,
        totalSteps: mod.steps.length,
        quizScore: p.quizScore,
        totalQuestions: p.totalQuestions,
        submittedAt: p.submittedAt,
        updatedAt: p.updatedAt,
      }));
    res.json({ moduleTitle: mod.title, submissions });
  });

  return router;
}
