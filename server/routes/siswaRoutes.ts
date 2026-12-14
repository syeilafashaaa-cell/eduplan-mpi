import crypto from 'node:crypto';
import { Router } from 'express';
import type { Response } from 'express';
import { authenticate, requireRole } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { appendActivityLog, readDb, writeDb } from '../store.ts';
import type { DatabaseSchema, SafeUser, StudentProfile } from '../types.ts';

export function ensureStudentProfile(db: DatabaseSchema, authUser: SafeUser): StudentProfile {
  let student = db.students.find((s) => s.userId === authUser.id || s.email === authUser.email);
  if (!student) {
    const defaultClassId = db.classes[0]?.id ?? 'cls-7a';
    student = {
      id: `stu-${authUser.id.slice(0, 12)}`,
      userId: authUser.id,
      name: authUser.displayName,
      email: authUser.email,
      nisSimulasi: `SIM-S-${Math.floor(2500 + Math.random() * 7400)}`,
      classId: defaultClassId,
      status: 'active',
      isSimulationData: false,
      createdAt: new Date().toISOString(),
    };
    db.students.push(student);
    writeDb(db);
  } else if (!student.userId) {
    student.userId = authUser.id;
    writeDb(db);
  }
  return student;
}

export function createSiswaRouter(): Router {
  const router = Router();
  router.use(authenticate, requireRole('siswa'));

  router.get('/workspace', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const student = ensureStudentProfile(db, req.authUser!);
    const studentClass = db.classes.find((c) => c.id === student.classId) ?? null;
    const homeroomTeacher = studentClass?.homeroomTeacherId
      ? db.teachers.find((t) => t.id === studentClass.homeroomTeacherId) ?? null
      : null;

    const classSchedules = db.schedules.filter((s) => s.classId === student.classId);
    const classSubjects = db.subjects.filter(
      (s) => s.classIds.includes(student.classId) || classSchedules.some((sch) => sch.subjectId === s.id)
    );
    const classMaterials = db.materials.filter((m) => !m.archived && m.classIds.includes(student.classId));
    const classAssignments = db.assignments.filter((a) => a.classId === student.classId);

    // Siswa ONLY sees their own submissions, grades, and attendance!
    const mySubmissions = db.submissions.filter(
      (sub) => sub.studentId === student.id || sub.studentEmail === student.email
    );
    const myAttendance = db.attendance.filter((att) => att.studentId === student.id);

    const submittedAssignmentIds = new Set(mySubmissions.map((s) => s.assignmentId));
    const pendingAssignments = classAssignments.filter((a) => !submittedAssignmentIds.has(a.id));
    const gradedSubmissions = mySubmissions.filter((s) => s.score !== null);
    const averageScore =
      gradedSubmissions.length > 0
        ? Math.round(gradedSubmissions.reduce((acc, s) => acc + (s.score ?? 0), 0) / gradedSubmissions.length)
        : null;

    const presentCount = myAttendance.filter((a) => a.status === 'Hadir').length;
    const attendanceRate =
      myAttendance.length > 0 ? Math.round((presentCount / myAttendance.length) * 100) : 100;

    res.json({
      student,
      studentClass,
      homeroomTeacher: homeroomTeacher ? { id: homeroomTeacher.id, name: homeroomTeacher.name, email: homeroomTeacher.email } : null,
      stats: {
        subjectsCount: classSubjects.length,
        totalTasksCount: classAssignments.length,
        submittedCount: mySubmissions.length,
        pendingCount: pendingAssignments.length,
        gradedCount: gradedSubmissions.length,
        averageScore,
        attendanceRate,
      },
      subjects: classSubjects,
      teachers: db.teachers.map((t) => ({ id: t.id, name: t.name, subjectIds: t.subjectIds })),
      schedules: classSchedules,
      materials: classMaterials,
      assignments: classAssignments,
      mySubmissions,
      myAttendance,
      calendarEvents: db.calendarEvents,
      announcements: db.announcements.filter((a) => a.targetRole === 'all' || a.targetRole === 'siswa'),
      settings: db.settings,
      appConfig: db.settings.appConfig,
      activityLogs: db.activityLogs
        .filter((log) => log.actorEmail === req.authUser!.email || log.actorRole === 'guru' || log.actorRole === 'admin')
        .slice(0, 12),
    });
  });

  // ---- SUBMIT ASSIGNMENT ANSWER (FILE UPLOAD + TEXT) ----
  router.post('/submissions', (req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const student = ensureStudentProfile(db, req.authUser!);
    const { assignmentId, answerText, file } = req.body ?? {};

    const asg = db.assignments.find((a) => a.id === assignmentId && a.classId === student.classId);
    if (!asg) {
      res.status(404).json({ error: 'Tugas tidak ditemukan atau bukan untuk kelas Anda.' });
      return;
    }

    const existing = db.submissions.find((s) => s.assignmentId === asg.id && s.studentId === student.id);
    if (existing?.locked) {
      res.status(403).json({ error: 'Nilai tugas ini sudah dikunci oleh Guru, jawaban tidak dapat diubah.' });
      return;
    }

    const textVal = typeof answerText === 'string' ? answerText.trim().slice(0, 2500) : '';
    let uploaded: { fileId: string; fileName: string } | null = null;
    if (file && typeof file === 'object') {
      const f = file as Record<string, unknown>;
      const fileName = typeof f.fileName === 'string' ? f.fileName.trim().slice(0, 120) : '';
      const mimeType = typeof f.mimeType === 'string' ? f.mimeType.trim().slice(0, 120) : 'application/octet-stream';
      const dataUrl = typeof f.dataUrl === 'string' ? f.dataUrl : '';
      if (fileName && dataUrl.startsWith('data:') && dataUrl.length <= 3_000_000) {
        const fileId = `file-${crypto.randomUUID().slice(0, 10)}`;
        db.files.push({
          id: fileId,
          fileName,
          mimeType,
          sizeBytes: Math.round((dataUrl.length * 3) / 4),
          dataUrl,
          uploadedBy: req.authUser!.email,
          createdAt: new Date().toISOString(),
        });
        uploaded = { fileId, fileName };
      }
    }

    if (!textVal && !uploaded) {
      res.status(400).json({ error: 'Masukkan teks jawaban atau unggah file jawaban Anda.' });
      return;
    }

    const now = new Date().toISOString();
    const isLate = now.slice(0, 10) > asg.dueDate;

    const teacherOwner = db.teachers.find((t) => t.id === asg.teacherId);
    const notifySubmissionToTeacher = () => {
      if (db.settings.notificationPrefs?.notifySubmissions === false) return;
      db.notifications.unshift({
        id: `not-${crypto.randomUUID().slice(0, 8)}`,
        title: `Pengumpulan Tugas: ${asg.title}`,
        message: `${student.name} mengumpulkan jawaban untuk tugas "${asg.title}".`,
        category: 'tugas',
        targetRole: 'guru',
        targetUserId: teacherOwner?.userId ?? null,
        targetClassId: student.classId,
        readByUserIds: [],
        createdAt: now,
      });
    };

    if (existing) {
      existing.answerText = textVal;
      if (uploaded) {
        existing.fileId = uploaded.fileId;
        existing.fileName = uploaded.fileName;
      }
      existing.submittedAt = now;
      existing.status = isLate ? 'late' : 'submitted';
      notifySubmissionToTeacher();
      appendActivityLog(db, req.authUser!.email, 'siswa', 'PERBARUI_JAWABAN', `Memperbarui jawaban "${asg.title}"`);
      writeDb(db);
      res.json({ submission: existing });
      return;
    }

    const created = {
      id: `subm-${crypto.randomUUID().slice(0, 8)}`,
      assignmentId: asg.id,
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      classId: student.classId,
      answerText: textVal,
      fileId: uploaded?.fileId ?? null,
      fileName: uploaded?.fileName ?? null,
      submittedAt: now,
      status: (isLate ? 'late' : 'submitted') as 'late' | 'submitted',
      score: null,
      feedback: '',
      teacherComment: '',
      gradedAt: null,
      gradedBy: null,
      locked: false,
      gradeHistory: [],
      isSimulationData: false,
    };
    db.submissions.unshift(created);
    notifySubmissionToTeacher();
    appendActivityLog(db, req.authUser!.email, 'siswa', 'KUMPUL_TUGAS', `Mengumpulkan tugas "${asg.title}"`);
    writeDb(db);
    res.status(201).json({ submission: created });
  });

  // ---- EXISTING INTERACTIVE MPI MODULES (PRESERVED) ----
  router.get('/modules', (req: AuthenticatedRequest, res: Response) => {
    const studentId = req.authUser!.id;
    const db = readDb();
    const publishedModules = db.modules.filter((m) => m.published);
    const myProgressList = db.progress.filter((p) => p.studentId === studentId);

    const modules = publishedModules.map((mod) => {
      const prog = myProgressList.find((p) => p.moduleId === mod.id) ?? null;
      const hasSubmitted = Boolean(prog?.submittedAt);
      return {
        id: mod.id,
        title: mod.title,
        subject: mod.subject,
        gradeLevel: mod.gradeLevel,
        durationMinutes: mod.durationMinutes,
        learningObjective: mod.learningObjective,
        teacherEmail: mod.teacherEmail,
        steps: mod.steps,
        quiz: mod.quiz.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          options: q.options,
          ...(hasSubmitted ? { correctIndex: q.correctIndex, explanation: q.explanation } : {}),
        })),
        myProgress: prog,
      };
    });

    res.json({ modules });
  });

  router.post('/modules/:id/progress', (req: AuthenticatedRequest, res: Response) => {
    const { completedStepIds } = req.body ?? {};
    if (!Array.isArray(completedStepIds)) {
      res.status(400).json({ error: 'Daftar langkah selesai tidak valid.' });
      return;
    }
    const db = readDb();
    const mod = db.modules.find((m) => m.id === req.params.id && m.published);
    if (!mod) {
      res.status(404).json({ error: 'Modul MPI tidak ditemukan.' });
      return;
    }
    const validStepIds = new Set(mod.steps.map((s) => s.id));
    const filteredSteps = Array.from(
      new Set(completedStepIds.filter((id): id is string => typeof id === 'string' && validStepIds.has(id)))
    );
    const now = new Date().toISOString();
    let prog = db.progress.find((p) => p.moduleId === mod.id && p.studentId === req.authUser!.id);
    if (!prog) {
      prog = {
        id: `prog-${crypto.randomUUID()}`,
        studentId: req.authUser!.id,
        studentEmail: req.authUser!.email,
        moduleId: mod.id,
        completedStepIds: filteredSteps,
        quizScore: null,
        totalQuestions: mod.quiz.length,
        answers: [],
        submittedAt: null,
        updatedAt: now,
      };
      db.progress.push(prog);
    } else {
      prog.completedStepIds = filteredSteps;
      prog.updatedAt = now;
    }
    writeDb(db);
    res.json({ progress: prog });
  });

  router.post('/modules/:id/submit', (req: AuthenticatedRequest, res: Response) => {
    const { answers } = req.body ?? {};
    const db = readDb();
    const mod = db.modules.find((m) => m.id === req.params.id && m.published);
    if (!mod) {
      res.status(404).json({ error: 'Modul MPI tidak ditemukan.' });
      return;
    }
    if (!Array.isArray(answers) || answers.length !== mod.quiz.length) {
      res.status(400).json({ error: 'Harap jawab semua pertanyaan kuis sebelum mengirim.' });
      return;
    }

    const sanitizedAnswers: number[] = [];
    let correctCount = 0;
    for (let i = 0; i < mod.quiz.length; i++) {
      const ans = Number(answers[i]);
      const q = mod.quiz[i]!;
      if (!Number.isInteger(ans) || ans < 0 || ans >= q.options.length) {
        res.status(400).json({ error: `Jawaban soal #${i + 1} belum dipilih.` });
        return;
      }
      sanitizedAnswers.push(ans);
      if (ans === q.correctIndex) correctCount += 1;
    }

    const scorePercent = Math.round((correctCount / mod.quiz.length) * 100);
    const now = new Date().toISOString();
    let prog = db.progress.find((p) => p.moduleId === mod.id && p.studentId === req.authUser!.id);
    if (!prog) {
      prog = {
        id: `prog-${crypto.randomUUID()}`,
        studentId: req.authUser!.id,
        studentEmail: req.authUser!.email,
        moduleId: mod.id,
        completedStepIds: mod.steps.map((s) => s.id),
        quizScore: scorePercent,
        totalQuestions: mod.quiz.length,
        answers: sanitizedAnswers,
        submittedAt: now,
        updatedAt: now,
      };
      db.progress.push(prog);
    } else {
      prog.quizScore = scorePercent;
      prog.totalQuestions = mod.quiz.length;
      prog.answers = sanitizedAnswers;
      prog.submittedAt = now;
      prog.updatedAt = now;
    }
    writeDb(db);
    res.json({
      progress: prog,
      feedback: mod.quiz.map((q, idx) => ({
        questionId: q.id,
        selectedIndex: sanitizedAnswers[idx],
        correctIndex: q.correctIndex,
        isCorrect: sanitizedAnswers[idx] === q.correctIndex,
        explanation: q.explanation,
      })),
    });
  });

  return router;
}
