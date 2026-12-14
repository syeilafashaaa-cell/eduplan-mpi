import crypto from 'node:crypto';
import { Router } from 'express';
import type { Response } from 'express';
import { authenticate, hashSecret, isValidEmail, requireRole } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { findScheduleConflict, VALID_DAYS } from '../scheduleUtils.ts';
import {
  createDefaultAppConfig,
  createDefaultGradeScale,
  createDefaultGradingCategories,
  createDefaultNotificationPrefs,
} from '../seed.ts';
import { appendActivityLog, readDb, toSafeUser, writeDb } from '../store.ts';
import type { ApprovalStatus, GradingCategory, GradeScaleRange, ScheduleSlot } from '../types.ts';

export function createAdminRouter(): Router {
  const router = Router();
  router.use(authenticate, requireRole('admin'));

  // Full Admin Workspace Bootstrap Payload
  router.get('/workspace', (_req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const safeUsers = db.users.map(toSafeUser);
    const gradedSubmissions = db.submissions.filter((s) => s.score !== null);
    const ungradedSubmissions = db.submissions.filter((s) => s.score === null);

    res.json({
      stats: {
        totalTeachers: db.teachers.length,
        totalStudents: db.students.length,
        totalClasses: db.classes.length,
        totalSubjects: db.subjects.length,
        totalSchedules: db.schedules.length,
        totalAssignments: db.assignments.length,
        totalMaterials: db.materials.length + db.modules.length,
        submittedTasks: db.submissions.length,
        ungradedTasks: ungradedSubmissions.length,
        gradedTasks: gradedSubmissions.length,
        pendingApprovals: safeUsers.filter((u) => u.approvalStatus === 'pending').length,
        pendingResets: db.passwordResets.filter((r) => r.status === 'pending').length,
      },
      users: safeUsers,
      classes: db.classes,
      subjects: db.subjects,
      teachers: db.teachers,
      students: db.students,
      schedules: db.schedules,
      materials: db.materials,
      modules: db.modules.map((m) => ({
        id: m.id,
        title: m.title,
        subject: m.subject,
        gradeLevel: m.gradeLevel,
        teacherEmail: m.teacherEmail,
        published: m.published,
        stepCount: m.steps.length,
        questionCount: m.quiz.length,
        updatedAt: m.updatedAt,
      })),
      assignments: db.assignments,
      submissions: db.submissions,
      attendance: db.attendance,
      calendarEvents: db.calendarEvents,
      announcements: db.announcements,
      activityLogs: db.activityLogs.slice(0, 120),
      settings: db.settings,
      passwordResets: db.passwordResets
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((r) => ({
          id: r.id,
          userId: r.userId,
          email: r.email,
          role: r.role,
          status: r.status,
          expiresAt: r.expiresAt,
          createdAt: r.createdAt,
        })),
    });
  });

  // Legacy overview alias preserved
  router.get('/overview', (_req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const safeUsers = db.users.map(toSafeUser);
    res.json({
      stats: {
        guruCount: safeUsers.filter((u) => u.role === 'guru').length,
        siswaCount: safeUsers.filter((u) => u.role === 'siswa').length,
        moduleCount: db.modules.length,
        publishedModuleCount: db.modules.filter((m) => m.published).length,
        totalSubmissions: db.progress.filter((p) => p.submittedAt !== null).length,
        pendingResets: db.passwordResets.filter((r) => r.status === 'pending').length,
      },
      users: safeUsers,
      modules: db.modules.map((m) => ({
        id: m.id,
        title: m.title,
        subject: m.subject,
        gradeLevel: m.gradeLevel,
        teacherEmail: m.teacherEmail,
        published: m.published,
        stepCount: m.steps.length,
        questionCount: m.quiz.length,
        updatedAt: m.updatedAt,
      })),
      passwordResets: db.passwordResets.map((r) => ({
        id: r.id,
        userId: r.userId,
        email: r.email,
        role: r.role,
        status: r.status,
        expiresAt: r.expiresAt,
        createdAt: r.createdAt,
      })),
    });
  });

  // ---- TEACHERS CRUD ----
  router.post('/teachers', (req: AuthenticatedRequest, res: Response) => {
    const { name, email, subjectIds, classIds } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 3 || typeof email !== 'string' || !isValidEmail(email)) {
      res.status(400).json({ error: 'Nama dan email Guru harus valid.' });
      return;
    }
    const db = readDb();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.teachers.some((t) => t.email === normalizedEmail)) {
      res.status(409).json({ error: 'Email Guru sudah terdaftar pada direktori.' });
      return;
    }
    const newTeacher = {
      id: `tch-${crypto.randomUUID().slice(0, 8)}`,
      userId: db.users.find((u) => u.email === normalizedEmail && u.role === 'guru')?.id ?? null,
      name: name.trim().slice(0, 100),
      email: normalizedEmail,
      nipSimulasi: `SIM-G-${Math.floor(1000 + Math.random() * 8999)}`,
      subjectIds: Array.isArray(subjectIds) ? subjectIds.filter((s) => typeof s === 'string') : [],
      classIds: Array.isArray(classIds) ? classIds.filter((c) => typeof c === 'string') : [],
      status: 'active' as const,
      isSimulationData: false,
      createdAt: new Date().toISOString(),
    };
    db.teachers.push(newTeacher);
    appendActivityLog(db, req.authUser!.email, 'admin', 'TAMBAH_GURU', `Menambahkan data guru ${newTeacher.name}`);
    writeDb(db);
    res.status(201).json({ teacher: newTeacher });
  });

  router.put('/teachers/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const teacher = db.teachers.find((t) => t.id === req.params.id);
    if (!teacher) {
      res.status(404).json({ error: 'Data Guru tidak ditemukan.' });
      return;
    }
    const { name, subjectIds, classIds, status } = req.body ?? {};
    if (typeof name === 'string' && name.trim().length >= 3) teacher.name = name.trim().slice(0, 100);
    if (Array.isArray(subjectIds)) teacher.subjectIds = subjectIds.filter((s) => typeof s === 'string');
    if (Array.isArray(classIds)) teacher.classIds = classIds.filter((c) => typeof c === 'string');
    if (status === 'active' || status === 'inactive') teacher.status = status;

    appendActivityLog(db, req.authUser!.email, 'admin', 'EDIT_GURU', `Memperbarui data guru ${teacher.name}`);
    writeDb(db);
    res.json({ teacher });
  });

  router.delete('/teachers/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const idx = db.teachers.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Data Guru tidak ditemukan.' });
      return;
    }
    const removed = db.teachers[idx]!;
    db.teachers.splice(idx, 1);
    db.schedules = db.schedules.filter((s) => s.teacherId !== removed.id);
    for (const c of db.classes) {
      if (c.homeroomTeacherId === removed.id) c.homeroomTeacherId = null;
    }
    for (const s of db.subjects) {
      if (s.teacherId === removed.id) s.teacherId = null;
    }
    appendActivityLog(db, req.authUser!.email, 'admin', 'HAPUS_GURU', `Menghapus data guru ${removed.name}`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- STUDENTS CRUD ----
  router.post('/students', (req: AuthenticatedRequest, res: Response) => {
    const { name, email, classId } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2 || typeof email !== 'string' || !isValidEmail(email)) {
      res.status(400).json({ error: 'Nama dan email Siswa harus valid.' });
      return;
    }
    const db = readDb();
    const cls = db.classes.find((c) => c.id === classId) ?? db.classes[0];
    if (!cls) {
      res.status(400).json({ error: 'Buat kelas terlebih dahulu sebelum menambahkan siswa.' });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (db.students.some((s) => s.email === normalizedEmail)) {
      res.status(409).json({ error: 'Email Siswa sudah terdaftar.' });
      return;
    }
    const student = {
      id: `stu-${crypto.randomUUID().slice(0, 8)}`,
      userId: db.users.find((u) => u.email === normalizedEmail && u.role === 'siswa')?.id ?? null,
      name: name.trim().slice(0, 100),
      email: normalizedEmail,
      nisSimulasi: `SIM-S-${Math.floor(2400 + Math.random() * 7500)}`,
      classId: cls.id,
      status: 'active' as const,
      isSimulationData: false,
      createdAt: new Date().toISOString(),
    };
    db.students.push(student);
    appendActivityLog(db, req.authUser!.email, 'admin', 'TAMBAH_SISWA', `Menambahkan siswa ${student.name} ke ${cls.name}`);
    writeDb(db);
    res.status(201).json({ student });
  });

  router.put('/students/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const student = db.students.find((s) => s.id === req.params.id);
    if (!student) {
      res.status(404).json({ error: 'Data Siswa tidak ditemukan.' });
      return;
    }
    const { name, classId, status } = req.body ?? {};
    if (typeof name === 'string' && name.trim().length >= 2) student.name = name.trim().slice(0, 100);
    if (typeof classId === 'string' && db.classes.some((c) => c.id === classId)) student.classId = classId;
    if (status === 'active' || status === 'inactive') student.status = status;

    appendActivityLog(db, req.authUser!.email, 'admin', 'EDIT_SISWA', `Memperbarui data siswa ${student.name}`);
    writeDb(db);
    res.json({ student });
  });

  router.delete('/students/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const idx = db.students.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Data Siswa tidak ditemukan.' });
      return;
    }
    const removed = db.students[idx]!;
    db.students.splice(idx, 1);
    db.submissions = db.submissions.filter((sub) => sub.studentId !== removed.id);
    db.attendance = db.attendance.filter((att) => att.studentId !== removed.id);
    appendActivityLog(db, req.authUser!.email, 'admin', 'HAPUS_SISWA', `Menghapus siswa ${removed.name}`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- CLASSES CRUD ----
  router.post('/classes', (req: AuthenticatedRequest, res: Response) => {
    const { name, grade, homeroomTeacherId, roomName } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Nama kelas minimal 2 karakter.' });
      return;
    }
    const db = readDb();
    if (db.classes.some((c) => c.name.toLowerCase() === name.trim().toLowerCase())) {
      res.status(409).json({ error: 'Nama kelas sudah ada.' });
      return;
    }
    const newClass = {
      id: `cls-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim().slice(0, 60),
      grade: typeof grade === 'string' && grade.trim() ? grade.trim().slice(0, 20) : 'VII',
      homeroomTeacherId: typeof homeroomTeacherId === 'string' && homeroomTeacherId ? homeroomTeacherId : null,
      roomName: typeof roomName === 'string' && roomName.trim() ? roomName.trim().slice(0, 40) : 'Ruang 101',
      isSimulationData: false,
    };
    db.classes.push(newClass);
    appendActivityLog(db, req.authUser!.email, 'admin', 'TAMBAH_KELAS', `Menambahkan kelas ${newClass.name}`);
    writeDb(db);
    res.status(201).json({ schoolClass: newClass });
  });

  router.put('/classes/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const cls = db.classes.find((c) => c.id === req.params.id);
    if (!cls) {
      res.status(404).json({ error: 'Kelas tidak ditemukan.' });
      return;
    }
    const { name, grade, homeroomTeacherId, roomName } = req.body ?? {};
    if (typeof name === 'string' && name.trim().length >= 2) cls.name = name.trim().slice(0, 60);
    if (typeof grade === 'string' && grade.trim()) cls.grade = grade.trim().slice(0, 20);
    if (homeroomTeacherId === null || typeof homeroomTeacherId === 'string') {
      cls.homeroomTeacherId = homeroomTeacherId || null;
    }
    if (typeof roomName === 'string' && roomName.trim()) cls.roomName = roomName.trim().slice(0, 40);
    appendActivityLog(db, req.authUser!.email, 'admin', 'EDIT_KELAS', `Memperbarui kelas ${cls.name}`);
    writeDb(db);
    res.json({ schoolClass: cls });
  });

  router.delete('/classes/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const idx = db.classes.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Kelas tidak ditemukan.' });
      return;
    }
    const removed = db.classes[idx]!;
    db.classes.splice(idx, 1);
    db.schedules = db.schedules.filter((s) => s.classId !== removed.id);
    appendActivityLog(db, req.authUser!.email, 'admin', 'HAPUS_KELAS', `Menghapus kelas ${removed.name}`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- SUBJECTS CRUD ----
  router.post('/subjects', (req: AuthenticatedRequest, res: Response) => {
    const { code, name, teacherId, classIds } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Nama mata pelajaran wajib diisi.' });
      return;
    }
    const db = readDb();
    const newSubject = {
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      code: typeof code === 'string' && code.trim() ? code.trim().toUpperCase().slice(0, 16) : `MAPEL-${db.subjects.length + 1}`,
      name: name.trim().slice(0, 80),
      teacherId: typeof teacherId === 'string' && teacherId ? teacherId : null,
      classIds: Array.isArray(classIds) ? classIds.filter((c) => typeof c === 'string') : db.classes.map((c) => c.id),
      isSimulationData: false,
    };
    db.subjects.push(newSubject);
    if (newSubject.teacherId) {
      const tch = db.teachers.find((t) => t.id === newSubject.teacherId);
      if (tch && !tch.subjectIds.includes(newSubject.id)) {
        tch.subjectIds.push(newSubject.id);
      }
    }
    appendActivityLog(db, req.authUser!.email, 'admin', 'TAMBAH_MAPEL', `Menambahkan mata pelajaran ${newSubject.name}`);
    writeDb(db);
    res.status(201).json({ subject: newSubject });
  });

  router.put('/subjects/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const subject = db.subjects.find((s) => s.id === req.params.id);
    if (!subject) {
      res.status(404).json({ error: 'Mata pelajaran tidak ditemukan.' });
      return;
    }
    const { code, name, teacherId, classIds } = req.body ?? {};
    if (typeof code === 'string' && code.trim()) subject.code = code.trim().toUpperCase().slice(0, 16);
    if (typeof name === 'string' && name.trim().length >= 2) subject.name = name.trim().slice(0, 80);
    if (teacherId === null || typeof teacherId === 'string') subject.teacherId = teacherId || null;
    if (Array.isArray(classIds)) subject.classIds = classIds.filter((c) => typeof c === 'string');

    appendActivityLog(db, req.authUser!.email, 'admin', 'EDIT_MAPEL', `Memperbarui mata pelajaran ${subject.name}`);
    writeDb(db);
    res.json({ subject });
  });

  router.delete('/subjects/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const idx = db.subjects.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Mata pelajaran tidak ditemukan.' });
      return;
    }
    const removed = db.subjects[idx]!;
    db.subjects.splice(idx, 1);
    db.schedules = db.schedules.filter((s) => s.subjectId !== removed.id);
    appendActivityLog(db, req.authUser!.email, 'admin', 'HAPUS_MAPEL', `Menghapus mata pelajaran ${removed.name}`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- SCHEDULES CRUD WITH CONFLICT DETECTION ----
  router.post('/schedules', (req: AuthenticatedRequest, res: Response) => {
    const { day, startTime, endTime, subjectId, teacherId, classId, room } = req.body ?? {};
    if (!VALID_DAYS.includes(day)) {
      res.status(400).json({ error: 'Hari harus antara Senin sampai Sabtu.' });
      return;
    }
    const db = readDb();
    if (!db.subjects.some((s) => s.id === subjectId) || !db.teachers.some((t) => t.id === teacherId) || !db.classes.some((c) => c.id === classId)) {
      res.status(400).json({ error: 'Mata pelajaran, Guru, atau Kelas tidak valid.' });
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
      teacherId,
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

    const subj = db.subjects.find((s) => s.id === subjectId)?.name ?? 'Pelajaran';
    const cls = db.classes.find((c) => c.id === classId)?.name ?? 'Kelas';
    db.notifications.unshift({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      title: 'Perubahan Jadwal Pelajaran',
      message: `Jadwal ${subj} untuk ${cls} pada hari ${day} (${slot.startTime}–${slot.endTime}) di ${slot.room} telah ditambahkan.`,
      category: 'jadwal',
      targetRole: 'all',
      targetUserId: null,
      targetClassId: classId,
      readByUserIds: [],
      createdAt: new Date().toISOString(),
    });
    appendActivityLog(db, req.authUser!.email, 'admin', 'TAMBAH_JADWAL', `${day} ${slot.startTime}-${slot.endTime} ${subj} (${cls})`);
    writeDb(db);
    res.status(201).json({ schedule: slot });
  });

  router.put('/schedules/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const existing = db.schedules.find((s) => s.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
      return;
    }
    const { day, startTime, endTime, subjectId, teacherId, classId, room } = req.body ?? {};
    const candidate: Omit<ScheduleSlot, 'id'> = {
      day: VALID_DAYS.includes(day) ? day : existing.day,
      startTime: typeof startTime === 'string' ? startTime : existing.startTime,
      endTime: typeof endTime === 'string' ? endTime : existing.endTime,
      subjectId: typeof subjectId === 'string' ? subjectId : existing.subjectId,
      teacherId: typeof teacherId === 'string' ? teacherId : existing.teacherId,
      classId: typeof classId === 'string' ? classId : existing.classId,
      room: typeof room === 'string' && room.trim() ? room.trim().slice(0, 50) : existing.room,
      isSimulationData: false,
    };

    const conflict = findScheduleConflict(db.schedules, candidate, existing.id);
    if (conflict) {
      res.status(409).json({ error: conflict });
      return;
    }

    Object.assign(existing, candidate);
    db.notifications.unshift({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      title: 'Pembaruan Jadwal Pelajaran',
      message: `Jadwal hari ${existing.day} pukul ${existing.startTime}–${existing.endTime} di ${existing.room} diperbarui oleh Admin.`,
      category: 'jadwal',
      targetRole: 'all',
      targetUserId: null,
      targetClassId: existing.classId,
      readByUserIds: [],
      createdAt: new Date().toISOString(),
    });
    appendActivityLog(db, req.authUser!.email, 'admin', 'EDIT_JADWAL', `Memperbarui jadwal ${existing.day} ${existing.startTime}`);
    writeDb(db);
    res.json({ schedule: existing });
  });

  router.delete('/schedules/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const idx = db.schedules.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
      return;
    }
    const removed = db.schedules[idx]!;
    db.schedules.splice(idx, 1);
    appendActivityLog(db, req.authUser!.email, 'admin', 'HAPUS_JADWAL', `Menghapus jadwal ${removed.day} ${removed.startTime}`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- MATERIALS MODERATION ----
  router.patch('/materials/:id/archive', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const mat = db.materials.find((m) => m.id === req.params.id);
    if (!mat) {
      res.status(404).json({ error: 'Materi tidak ditemukan.' });
      return;
    }
    mat.archived = Boolean(req.body?.archived);
    mat.updatedAt = new Date().toISOString();
    appendActivityLog(db, req.authUser!.email, 'admin', 'ARSIP_MATERI', `${mat.archived ? 'Mengarsipkan' : 'Mengaktifkan'} materi ${mat.title}`);
    writeDb(db);
    res.json({ material: mat });
  });

  router.delete('/materials/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const idx = db.materials.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Materi tidak ditemukan.' });
      return;
    }
    const removed = db.materials[idx]!;
    db.materials.splice(idx, 1);
    appendActivityLog(db, req.authUser!.email, 'admin', 'HAPUS_MATERI', `Menghapus materi ${removed.title}`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- CALENDAR EVENTS CRUD ----
  router.post('/calendar', (req: AuthenticatedRequest, res: Response) => {
    const { title, date, endDate, type, description } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 3 || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Judul kegiatan dan tanggal (YYYY-MM-DD) wajib diisi.' });
      return;
    }
    const db = readDb();
    const ev = {
      id: `cal-${crypto.randomUUID().slice(0, 8)}`,
      title: title.trim().slice(0, 120),
      date,
      endDate: typeof endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(endDate) ? endDate : date,
      type: (['Kegiatan Sekolah', 'Ujian', 'Libur Akademik', 'Pembelajaran'].includes(type) ? type : 'Kegiatan Sekolah') as 'Kegiatan Sekolah' | 'Ujian' | 'Libur Akademik' | 'Pembelajaran',
      description: typeof description === 'string' ? description.trim().slice(0, 500) : '',
      createdBy: req.authUser!.email,
      isSimulationData: false,
    };
    db.calendarEvents.push(ev);
    db.notifications.unshift({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      title: `Kalender Akademik: ${ev.title}`,
      message: `${ev.type} dijadwalkan pada ${ev.date}.`,
      category: 'kalender',
      targetRole: 'all',
      targetUserId: null,
      targetClassId: null,
      readByUserIds: [],
      createdAt: new Date().toISOString(),
    });
    appendActivityLog(db, req.authUser!.email, 'admin', 'TAMBAH_KALENDER', `Menambahkan agenda ${ev.title} (${ev.date})`);
    writeDb(db);
    res.status(201).json({ event: ev });
  });

  router.delete('/calendar/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const idx = db.calendarEvents.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Agenda kalender tidak ditemukan.' });
      return;
    }
    const removed = db.calendarEvents[idx]!;
    db.calendarEvents.splice(idx, 1);
    appendActivityLog(db, req.authUser!.email, 'admin', 'HAPUS_KALENDER', `Menghapus agenda ${removed.title}`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- ANNOUNCEMENTS ----
  router.post('/announcements', (req: AuthenticatedRequest, res: Response) => {
    const { title, content, targetRole, publishDate } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 3 || typeof content !== 'string' || content.trim().length < 5) {
      res.status(400).json({ error: 'Judul dan isi pengumuman wajib diisi.' });
      return;
    }
    const roleScope = targetRole === 'guru' || targetRole === 'siswa' ? targetRole : 'all';
    const db = readDb();
    const now = new Date().toISOString();
    const validPublishDate =
      typeof publishDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(publishDate) ? publishDate : now.slice(0, 10);
    const ann = {
      id: `ann-${crypto.randomUUID().slice(0, 8)}`,
      title: title.trim().slice(0, 140),
      content: content.trim().slice(0, 1000),
      targetRole: roleScope as 'all' | 'guru' | 'siswa',
      publishDate: validPublishDate,
      authorEmail: req.authUser!.email,
      createdAt: now,
      isSimulationData: false,
    };
    db.announcements.unshift(ann);
    if (db.settings.notificationPrefs?.notifyAnnouncements !== false) {
      db.notifications.unshift({
        id: `not-${crypto.randomUUID().slice(0, 8)}`,
        title: `Pengumuman: ${ann.title}`,
        message: ann.content.slice(0, 140),
        category: 'pengumuman',
        targetRole: roleScope,
        targetUserId: null,
        targetClassId: null,
        readByUserIds: [],
        createdAt: ann.createdAt,
      });
    }
    appendActivityLog(db, req.authUser!.email, 'admin', 'BUAT_PENGUMUMAN', `Menerbitkan pengumuman "${ann.title}"`);
    writeDb(db);
    res.status(201).json({ announcement: ann });
  });

  router.put('/announcements/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const ann = db.announcements.find((a) => a.id === req.params.id);
    if (!ann) {
      res.status(404).json({ error: 'Pengumuman tidak ditemukan.' });
      return;
    }
    const { title, content, targetRole, publishDate } = req.body ?? {};
    if (typeof title === 'string' && title.trim().length >= 3) ann.title = title.trim().slice(0, 140);
    if (typeof content === 'string' && content.trim().length >= 5) ann.content = content.trim().slice(0, 1000);
    if (targetRole === 'all' || targetRole === 'guru' || targetRole === 'siswa') {
      ann.targetRole = targetRole;
    }
    if (typeof publishDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(publishDate)) {
      ann.publishDate = publishDate;
    }
    appendActivityLog(db, req.authUser!.email, 'admin', 'EDIT_PENGUMUMAN', `Memperbarui pengumuman "${ann.title}"`);
    writeDb(db);
    res.json({ announcement: ann });
  });

  router.delete('/announcements/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const idx = db.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pengumuman tidak ditemukan.' });
      return;
    }
    const removed = db.announcements[idx]!;
    db.announcements.splice(idx, 1);
    appendActivityLog(db, req.authUser!.email, 'admin', 'HAPUS_PENGUMUMAN', `Menghapus pengumuman "${removed.title}"`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- ADMIN USER ACCOUNT MANAGEMENT (CREATE / EDIT / ROLE) ----
  router.post('/users', (req: AuthenticatedRequest, res: Response) => {
    const { email, displayName, password, role, classId } = req.body ?? {};
    if (typeof email !== 'string' || !isValidEmail(email)) {
      res.status(400).json({ error: 'Format email tidak valid.' });
      return;
    }
    if (role === 'admin') {
      res.status(403).json({ error: 'Pembuatan akun Admin tambahan tidak diizinkan dari antarmuka.' });
      return;
    }
    if (role !== 'guru' && role !== 'siswa') {
      res.status(400).json({ error: 'Role pengguna harus Guru atau Siswa.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Password minimal 8 karakter.' });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const db = readDb();
    const adminEmail = db.adminConfig.claimedAdmin?.email;
    if (adminEmail === normalizedEmail || db.users.some((u) => u.email === normalizedEmail)) {
      res.status(409).json({ error: 'Email sudah terdaftar pada sistem.' });
      return;
    }

    const cleanName =
      typeof displayName === 'string' && displayName.trim().length >= 2
        ? displayName.trim().slice(0, 80)
        : normalizedEmail.split('@')[0]!;
    const now = new Date().toISOString();
    const newUser = {
      id: `usr-${crypto.randomUUID()}`,
      email: normalizedEmail,
      displayName: cleanName,
      avatarUrl: null,
      role,
      passwordHash: hashSecret(password),
      active: true,
      emailVerified: true,
      approvalStatus: 'approved' as ApprovalStatus,
      tokenVersion: 1,
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(newUser);

    if (role === 'guru') {
      const existingTeacher = db.teachers.find((t) => t.email === normalizedEmail);
      if (existingTeacher) {
        existingTeacher.userId = newUser.id;
        existingTeacher.name = cleanName;
      } else {
        db.teachers.push({
          id: `tch-${newUser.id.slice(0, 12)}`,
          userId: newUser.id,
          name: cleanName,
          email: normalizedEmail,
          nipSimulasi: `SIM-G-${Math.floor(1100 + Math.random() * 8800)}`,
          subjectIds: db.subjects[0] ? [db.subjects[0].id] : [],
          classIds: db.classes.slice(0, 2).map((c) => c.id),
          status: 'active',
          isSimulationData: false,
          createdAt: now,
        });
      }
    } else {
      const targetClassId =
        typeof classId === 'string' && db.classes.some((c) => c.id === classId)
          ? classId
          : db.classes[0]?.id ?? 'cls-7a';
      const existingStudent = db.students.find((s) => s.email === normalizedEmail);
      if (existingStudent) {
        existingStudent.userId = newUser.id;
        existingStudent.name = cleanName;
        existingStudent.classId = targetClassId;
      } else {
        db.students.push({
          id: `stu-${newUser.id.slice(0, 12)}`,
          userId: newUser.id,
          name: cleanName,
          email: normalizedEmail,
          nisSimulasi: `SIM-S-${Math.floor(2500 + Math.random() * 7400)}`,
          classId: targetClassId,
          status: 'active',
          isSimulationData: false,
          createdAt: now,
        });
      }
    }

    appendActivityLog(
      db,
      req.authUser!.email,
      'admin',
      'TAMBAH_AKUN_PENGGUNA',
      `Menambahkan akun ${role.toUpperCase()} untuk ${cleanName} (${normalizedEmail})`
    );
    writeDb(db);
    res.status(201).json({ user: toSafeUser(newUser) });
  });

  router.patch('/users/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'Akun pengguna tidak ditemukan.' });
      return;
    }
    const { displayName, role, active, approvalStatus } = req.body ?? {};
    if (role !== undefined) {
      if (role === 'admin' || user.role === 'admin') {
        res.status(403).json({ error: 'Role Admin tidak dapat diubah atau diberikan melalui manajemen pengguna.' });
        return;
      }
      if (role !== 'guru' && role !== 'siswa') {
        res.status(400).json({ error: 'Role harus guru atau siswa.' });
        return;
      }
      if (role !== user.role) {
        user.role = role;
        user.tokenVersion += 1;
      }
    }
    if (typeof displayName === 'string' && displayName.trim().length >= 2) {
      user.displayName = displayName.trim().slice(0, 80);
    }
    if (typeof active === 'boolean') {
      user.active = active;
      if (!active) user.tokenVersion += 1;
    }
    if (approvalStatus === 'approved' || approvalStatus === 'pending' || approvalStatus === 'rejected') {
      user.approvalStatus = approvalStatus;
      if (approvalStatus === 'approved') user.active = true;
      if (approvalStatus === 'rejected') {
        user.active = false;
        user.tokenVersion += 1;
      }
    }
    user.updatedAt = new Date().toISOString();

    if (user.role === 'guru') {
      const tch = db.teachers.find((t) => t.userId === user.id || t.email === user.email);
      if (tch) {
        tch.name = user.displayName;
        tch.userId = user.id;
      }
    } else if (user.role === 'siswa') {
      const stu = db.students.find((s) => s.userId === user.id || s.email === user.email);
      if (stu) {
        stu.name = user.displayName;
        stu.userId = user.id;
      }
    }

    appendActivityLog(
      db,
      req.authUser!.email,
      'admin',
      'EDIT_AKUN_PENGGUNA',
      `Memperbarui profil akun ${user.email} (role=${user.role}, aktif=${user.active})`
    );
    writeDb(db);
    res.json({ user: toSafeUser(user) });
  });

  // ---- ACCOUNT VERIFICATION / APPROVAL / STATUS / PASSWORD RESET ----
  router.patch('/users/:id/status', (req: AuthenticatedRequest, res: Response) => {
    const { active, approvalStatus, emailVerified } = req.body ?? {};
    const db = readDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'Akun pengguna tidak ditemukan.' });
      return;
    }
    if (typeof active === 'boolean') {
      user.active = active;
      if (!active) user.tokenVersion += 1;
    }
    if (approvalStatus === 'approved' || approvalStatus === 'pending' || approvalStatus === 'rejected') {
      user.approvalStatus = approvalStatus as ApprovalStatus;
      if (approvalStatus === 'approved') user.active = true;
      if (approvalStatus === 'rejected') {
        user.active = false;
        user.tokenVersion += 1;
      }
    }
    if (typeof emailVerified === 'boolean') {
      user.emailVerified = emailVerified;
    }
    user.updatedAt = new Date().toISOString();
    appendActivityLog(
      db,
      req.authUser!.email,
      'admin',
      'VERIFIKASI_AKUN',
      `Mengatur akun ${user.email} -> status=${user.approvalStatus}, aktif=${user.active}`
    );
    writeDb(db);
    res.json({ user: toSafeUser(user) });
  });

  router.post('/password-resets/:id/issue', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const resetReq = db.passwordResets.find((r) => r.id === req.params.id);
    if (!resetReq || resetReq.status === 'completed') {
      res.status(404).json({ error: 'Permintaan reset tidak ditemukan atau sudah selesai.' });
      return;
    }
    const rawCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    resetReq.status = 'code_issued';
    resetReq.codeHash = hashSecret(rawCode);
    resetReq.expiresAt = expiresAt;
    resetReq.updatedAt = new Date().toISOString();
    appendActivityLog(db, req.authUser!.email, 'admin', 'TERBITKAN_KODE_RESET', `Menerbitkan kode reset untuk ${resetReq.email}`);
    writeDb(db);
    res.json({ id: resetReq.id, email: resetReq.email, resetCode: rawCode, expiresAt });
  });

  // ---- MPI MODULES MODERATION ----
  router.patch('/modules/:id/publish', (req: AuthenticatedRequest, res: Response) => {
    const { published } = req.body ?? {};
    if (typeof published !== 'boolean') {
      res.status(400).json({ error: 'Status publikasi harus boolean.' });
      return;
    }
    const db = readDb();
    const mod = db.modules.find((m) => m.id === req.params.id);
    if (!mod) {
      res.status(404).json({ error: 'Modul MPI tidak ditemukan.' });
      return;
    }
    mod.published = published;
    mod.updatedAt = new Date().toISOString();
    appendActivityLog(db, req.authUser!.email, 'admin', 'MODERASI_MPI', `${published ? 'Mempublikasikan' : 'Menarik ke draf'} ${mod.title}`);
    writeDb(db);
    res.json({ module: mod });
  });

  router.delete('/modules/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const idx = db.modules.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Modul MPI tidak ditemukan.' });
      return;
    }
    const removed = db.modules[idx]!;
    db.modules.splice(idx, 1);
    db.progress = db.progress.filter((p) => p.moduleId !== removed.id);
    appendActivityLog(db, req.authUser!.email, 'admin', 'HAPUS_MPI', `Menghapus modul MPI ${removed.title}`);
    writeDb(db);
    res.json({ ok: true });
  });

  // ---- SETTINGS, APP CONFIG & BACKUP / RESTORE ----
  router.put('/settings', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const { schoolName, academicYear, semester, passingGradeKkm, requireAdminApproval, rooms } = req.body ?? {};
    if (typeof schoolName === 'string' && schoolName.trim().length >= 3) {
      db.settings.schoolName = schoolName.trim().slice(0, 120);
    }
    if (typeof academicYear === 'string' && academicYear.trim().length >= 4) {
      db.settings.academicYear = academicYear.trim().slice(0, 20);
    }
    if (semester === 'Ganjil' || semester === 'Genap') {
      db.settings.semester = semester;
    }
    const kkm = Number(passingGradeKkm);
    if (Number.isFinite(kkm) && kkm >= 50 && kkm <= 95) {
      db.settings.passingGradeKkm = Math.round(kkm);
    }
    if (typeof requireAdminApproval === 'boolean') {
      db.settings.requireAdminApproval = requireAdminApproval;
    }
    if (Array.isArray(rooms)) {
      db.settings.rooms = Array.from(
        new Set(rooms.filter((r): r is string => typeof r === 'string' && r.trim().length > 0).map((r) => r.trim().slice(0, 40)))
      );
    }
    appendActivityLog(db, req.authUser!.email, 'admin', 'UBAH_PENGATURAN', `TA ${db.settings.academicYear} (${db.settings.semester}), KKM ${db.settings.passingGradeKkm}`);
    writeDb(db);
    res.json({ settings: db.settings });
  });

  router.put('/app-config', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const {
      appConfig,
      schoolName,
      academicYear,
      semester,
      passingGradeKkm,
      requireAdminApproval,
      rooms,
      gradingCategories,
      gradeScale,
      notificationPrefs,
    } = req.body ?? {};

    const currentAppConfig = db.settings.appConfig ?? createDefaultAppConfig();
    if (appConfig && typeof appConfig === 'object') {
      const cfg = appConfig as Record<string, unknown>;
      if (cfg.logoDataUrl !== undefined) {
        if (cfg.logoDataUrl === null || cfg.logoDataUrl === '') {
          currentAppConfig.logoDataUrl = null;
        } else if (
          typeof cfg.logoDataUrl === 'string' &&
          /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(cfg.logoDataUrl) &&
          cfg.logoDataUrl.length <= 1_400_000
        ) {
          currentAppConfig.logoDataUrl = cfg.logoDataUrl;
        } else {
          res.status(400).json({ error: 'Logo aplikasi harus berupa gambar PNG/JPG/WEBP/GIF maksimal 1 MB.' });
          return;
        }
      }
      if (typeof cfg.appName === 'string' && cfg.appName.trim().length >= 3) {
        currentAppConfig.appName = cfg.appName.trim().slice(0, 120);
      }
      if (typeof cfg.shortBrand === 'string' && cfg.shortBrand.trim().length >= 2) {
        currentAppConfig.shortBrand = cfg.shortBrand.trim().slice(0, 40);
      }
      if (typeof cfg.tagline === 'string' && cfg.tagline.trim().length >= 3) {
        currentAppConfig.tagline = cfg.tagline.trim().slice(0, 160);
      }
      if (typeof cfg.description === 'string' && cfg.description.trim().length >= 5) {
        currentAppConfig.description = cfg.description.trim().slice(0, 400);
      }
      if (
        cfg.themeAccent === 'blue' ||
        cfg.themeAccent === 'pink' ||
        cfg.themeAccent === 'purple' ||
        cfg.themeAccent === 'teal' ||
        cfg.themeAccent === 'orange'
      ) {
        currentAppConfig.themeAccent = cfg.themeAccent;
      }
      if (typeof cfg.bannerHeadline === 'string' && cfg.bannerHeadline.trim().length >= 3) {
        currentAppConfig.bannerHeadline = cfg.bannerHeadline.trim().slice(0, 120);
      }
      if (typeof cfg.bannerSubtext === 'string' && cfg.bannerSubtext.trim().length >= 3) {
        currentAppConfig.bannerSubtext = cfg.bannerSubtext.trim().slice(0, 220);
      }
      if (typeof cfg.landingHighlight === 'string' && cfg.landingHighlight.trim().length >= 3) {
        currentAppConfig.landingHighlight = cfg.landingHighlight.trim().slice(0, 220);
      }
      if (typeof cfg.schoolAddress === 'string') {
        currentAppConfig.schoolAddress = cfg.schoolAddress.trim().slice(0, 200);
      }
      if (typeof cfg.contactEmail === 'string') {
        currentAppConfig.contactEmail = cfg.contactEmail.trim().slice(0, 100);
      }
      if (typeof cfg.contactPhone === 'string') {
        currentAppConfig.contactPhone = cfg.contactPhone.trim().slice(0, 40);
      }
    }
    db.settings.appConfig = currentAppConfig;

    if (typeof schoolName === 'string' && schoolName.trim().length >= 3) {
      db.settings.schoolName = schoolName.trim().slice(0, 120);
    }
    if (typeof academicYear === 'string' && academicYear.trim().length >= 4) {
      db.settings.academicYear = academicYear.trim().slice(0, 20);
    }
    if (semester === 'Ganjil' || semester === 'Genap') {
      db.settings.semester = semester;
    }
    const kkm = Number(passingGradeKkm);
    if (Number.isFinite(kkm) && kkm >= 50 && kkm <= 95) {
      db.settings.passingGradeKkm = Math.round(kkm);
    }
    if (typeof requireAdminApproval === 'boolean') {
      db.settings.requireAdminApproval = requireAdminApproval;
    }
    if (Array.isArray(rooms)) {
      db.settings.rooms = Array.from(
        new Set(rooms.filter((r): r is string => typeof r === 'string' && r.trim().length > 0).map((r) => r.trim().slice(0, 40)))
      );
    }
    if (Array.isArray(gradingCategories) && gradingCategories.length > 0) {
      const cleaned: GradingCategory[] = [];
      for (const raw of gradingCategories.slice(0, 8)) {
        const item = raw as Record<string, unknown>;
        const name = typeof item?.name === 'string' ? item.name.trim().slice(0, 60) : '';
        const weight = Number(item?.weightPercent);
        if (name && Number.isFinite(weight) && weight >= 0 && weight <= 100) {
          cleaned.push({
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 30) : `cat-${cleaned.length + 1}`,
            name,
            weightPercent: Math.round(weight),
          });
        }
      }
      if (cleaned.length > 0) {
        db.settings.gradingCategories = cleaned;
      }
    }
    if (Array.isArray(gradeScale) && gradeScale.length > 0) {
      const cleanedScale: GradeScaleRange[] = [];
      for (const raw of gradeScale.slice(0, 8)) {
        const item = raw as Record<string, unknown>;
        const grade = typeof item?.grade === 'string' ? item.grade.trim().slice(0, 8) : '';
        const label = typeof item?.label === 'string' ? item.label.trim().slice(0, 40) : '';
        const minScore = Number(item?.minScore);
        const maxScore = Number(item?.maxScore);
        if (grade && Number.isFinite(minScore) && Number.isFinite(maxScore) && minScore >= 0 && maxScore <= 100 && minScore <= maxScore) {
          cleanedScale.push({
            grade,
            minScore: Math.round(minScore),
            maxScore: Math.round(maxScore),
            label: label || grade,
          });
        }
      }
      if (cleanedScale.length > 0) {
        db.settings.gradeScale = cleanedScale;
      }
    }
    if (notificationPrefs && typeof notificationPrefs === 'object') {
      const np = notificationPrefs as Record<string, unknown>;
      const prev = db.settings.notificationPrefs ?? createDefaultNotificationPrefs();
      db.settings.notificationPrefs = {
        notifyNewRegistration: typeof np.notifyNewRegistration === 'boolean' ? np.notifyNewRegistration : prev.notifyNewRegistration,
        notifySubmissions: typeof np.notifySubmissions === 'boolean' ? np.notifySubmissions : prev.notifySubmissions,
        notifyScheduleChanges: typeof np.notifyScheduleChanges === 'boolean' ? np.notifyScheduleChanges : prev.notifyScheduleChanges,
        notifyAnnouncements: typeof np.notifyAnnouncements === 'boolean' ? np.notifyAnnouncements : prev.notifyAnnouncements,
      };
    }

    appendActivityLog(
      db,
      req.authUser!.email,
      'admin',
      'UBAH_PENGATURAN_APLIKASI',
      `Memperbarui identitas & pengaturan aplikasi (${currentAppConfig.shortBrand} · tema ${currentAppConfig.themeAccent})`
    );
    writeDb(db);
    res.json({ settings: db.settings });
  });

  router.post('/app-config/reset', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    db.settings.appConfig = createDefaultAppConfig();
    db.settings.gradingCategories = createDefaultGradingCategories();
    db.settings.gradeScale = createDefaultGradeScale();
    db.settings.notificationPrefs = createDefaultNotificationPrefs();
    appendActivityLog(
      db,
      req.authUser!.email,
      'admin',
      'PULIHKAN_PENGATURAN_APLIKASI',
      'Memulihkan pengaturan identitas, tema, bobot nilai, dan notifikasi aplikasi ke konfigurasi standar.'
    );
    writeDb(db);
    res.json({ settings: db.settings });
  });

  router.get('/backup', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    appendActivityLog(db, req.authUser!.email, 'admin', 'BACKUP_DATA', 'Mengunduh snapshot cadangan data akademik (tanpa kredensial password).');
    writeDb(db);
    res.json({
      exportedAt: new Date().toISOString(),
      version: 'eduplan-mpi-v2',
      data: {
        classes: db.classes,
        subjects: db.subjects,
        teachers: db.teachers,
        students: db.students,
        schedules: db.schedules,
        materials: db.materials,
        assignments: db.assignments,
        submissions: db.submissions,
        attendance: db.attendance,
        calendarEvents: db.calendarEvents,
        announcements: db.announcements,
        settings: db.settings,
        modules: db.modules,
      },
    });
  });

  router.post('/restore', (req: AuthenticatedRequest, res: Response) => {
    const payload = req.body?.data;
    if (!payload || typeof payload !== 'object') {
      res.status(400).json({ error: 'Format file backup tidak valid.' });
      return;
    }
    const db = readDb();
    if (Array.isArray(payload.classes)) db.classes = payload.classes;
    if (Array.isArray(payload.subjects)) db.subjects = payload.subjects;
    if (Array.isArray(payload.teachers)) db.teachers = payload.teachers;
    if (Array.isArray(payload.students)) db.students = payload.students;
    if (Array.isArray(payload.schedules)) db.schedules = payload.schedules;
    if (Array.isArray(payload.materials)) db.materials = payload.materials;
    if (Array.isArray(payload.assignments)) db.assignments = payload.assignments;
    if (Array.isArray(payload.submissions)) db.submissions = payload.submissions;
    if (Array.isArray(payload.attendance)) db.attendance = payload.attendance;
    if (Array.isArray(payload.calendarEvents)) db.calendarEvents = payload.calendarEvents;
    if (Array.isArray(payload.announcements)) db.announcements = payload.announcements;
    if (payload.settings && typeof payload.settings === 'object') {
      db.settings = { ...db.settings, ...payload.settings };
    }
    if (Array.isArray(payload.modules)) db.modules = payload.modules;

    appendActivityLog(db, req.authUser!.email, 'admin', 'RESTORE_DATA', 'Memulihkan data operasional dari file cadangan.');
    writeDb(db);
    res.json({ ok: true, message: 'Data akademik berhasil dipulihkan dari backup.' });
  });

  return router;
}
