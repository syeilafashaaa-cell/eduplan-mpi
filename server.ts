import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import {
  authenticate,
  formatRoleLabel,
  getEffectiveAdminUser,
  getEnvAdminCredentials,
  hashSecret,
  isAdminConfigured,
  issueSessionToken,
  isValidEmail,
  revokeSessionToken,
  timingSafeEqualStrings,
  verifySecretHash,
} from './server/auth.ts';
import type { AuthenticatedRequest } from './server/auth.ts';
import { createAdminRouter } from './server/routes/adminRoutes.ts';
import { createGuruRouter, ensureTeacherProfile } from './server/routes/guruRoutes.ts';
import { createSiswaRouter, ensureStudentProfile } from './server/routes/siswaRoutes.ts';
import { appendActivityLog, readDb, toSafeUser, writeDb } from './server/store.ts';
import type { StoredUser } from './server/types.ts';

const PORT = 3000;
const app = express();

app.set('trust proxy', true);
app.use(express.json({ limit: '5mb' }));

app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// ============================================================================
// PUBLIC APP BRANDING & AUTHENTICATION ENDPOINTS
// ============================================================================

app.get('/api/public/app-config', (_req: Request, res: Response) => {
  const db = readDb();
  res.json({
    appConfig: db.settings.appConfig,
    schoolName: db.settings.schoolName,
    academicYear: db.settings.academicYear,
    semester: db.settings.semester,
    passingGradeKkm: db.settings.passingGradeKkm,
  });
});

app.get('/api/auth/admin-status', (_req: Request, res: Response) => {
  const envAdmin = getEnvAdminCredentials();
  if (envAdmin) {
    res.json({ configured: true, mode: 'env' });
    return;
  }
  const db = readDb();
  if (db.adminConfig.claimedAdmin) {
    res.json({ configured: true, mode: 'claimed' });
    return;
  }
  res.json({ configured: false, mode: 'unclaimed' });
});

app.post('/api/auth/admin-setup', (req: Request, res: Response) => {
  if (isAdminConfigured()) {
    res.status(403).json({
      error: 'Akun Admin sudah ditetapkan melalui konfigurasi backend. Aktivasi awal tidak lagi tersedia.',
    });
    return;
  }

  const { email, password, confirmPassword } = req.body ?? {};
  if (typeof email !== 'string' || !isValidEmail(email)) {
    res.status(400).json({ error: 'Format email Admin tidak valid.' });
    return;
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password Admin minimal 8 karakter dan maksimal 128 karakter.' });
    return;
  }
  if (password !== confirmPassword) {
    res.status(400).json({ error: 'Konfirmasi password tidak sama.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const db = readDb();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    res.status(409).json({ error: 'Email sudah digunakan oleh akun Guru/Siswa.' });
    return;
  }

  const now = new Date().toISOString();
  const adminUser: StoredUser = {
    id: `admin-${crypto.randomUUID()}`,
    email: normalizedEmail,
    displayName: 'Administrator Utama',
    role: 'admin',
    passwordHash: hashSecret(password),
    active: true,
    emailVerified: true,
    approvalStatus: 'approved',
    tokenVersion: 1,
    createdAt: now,
    updatedAt: now,
  };

  db.adminConfig.claimedAdmin = adminUser;
  appendActivityLog(db, normalizedEmail, 'admin', 'AKTIVASI_ADMIN', 'Menetapkan akun Admin utama melalui backend.');
  writeDb(db);

  res.status(201).json({
    ok: true,
    message: 'Akun Admin berhasil ditetapkan dan dikunci di backend. Silakan login sebagai Admin.',
  });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const { email, password, confirmPassword, role } = req.body ?? {};

  if (role === 'admin') {
    res.status(403).json({
      error: 'Pembuatan akun Admin tidak diizinkan melalui registrasi umum.',
    });
    return;
  }

  if (role !== 'guru' && role !== 'siswa') {
    res.status(400).json({
      error: 'Pilih jenis akun yang valid: Guru atau Siswa.',
    });
    return;
  }

  if (typeof email !== 'string' || !isValidEmail(email)) {
    res.status(400).json({ error: 'Format email tidak valid.' });
    return;
  }

  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password minimal 8 karakter (maksimal 128 karakter).' });
    return;
  }

  if (typeof confirmPassword !== 'string' || password !== confirmPassword) {
    res.status(400).json({ error: 'Konfirmasi password harus sama dengan password.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const db = readDb();
  const effectiveAdmin = getEffectiveAdminUser();

  if (
    (effectiveAdmin && effectiveAdmin.email === normalizedEmail) ||
    db.users.some((u) => u.email === normalizedEmail)
  ) {
    res.status(409).json({
      error: 'Email sudah terdaftar. Gunakan email lain atau langsung login dengan akun tersebut.',
    });
    return;
  }

  const defaultName = normalizedEmail.split('@')[0]?.slice(0, 40) || formatRoleLabel(role);
  const now = new Date().toISOString();
  const requiresApproval = db.settings.requireAdminApproval;

  const newUser: StoredUser = {
    id: `${role}-${crypto.randomUUID()}`,
    email: normalizedEmail,
    displayName: defaultName,
    role,
    passwordHash: hashSecret(password),
    active: !requiresApproval,
    emailVerified: true,
    approvalStatus: requiresApproval ? 'pending' : 'approved',
    tokenVersion: 1,
    createdAt: now,
    updatedAt: now,
  };

  db.users.push(newUser);
  const safe = toSafeUser(newUser);
  if (role === 'guru') {
    ensureTeacherProfile(db, safe);
  } else {
    ensureStudentProfile(db, safe);
  }

  appendActivityLog(db, normalizedEmail, role, 'REGISTRASI_AKUN', `Pendaftaran akun ${formatRoleLabel(role)} baru.`);
  if (db.settings.notificationPrefs?.notifyNewRegistration !== false) {
    db.notifications.unshift({
      id: `not-${crypto.randomUUID().slice(0, 8)}`,
      title: `Pendaftaran Akun ${formatRoleLabel(role)} Baru`,
      message: `${defaultName} (${normalizedEmail}) baru saja mendaftar ke EduPlan MPI.`,
      category: 'akun',
      targetRole: 'admin',
      targetUserId: null,
      targetClassId: null,
      readByUserIds: [],
      createdAt: now,
    });
  }
  writeDb(db);

  res.status(201).json({
    ok: true,
    user: safe,
    message: requiresApproval
      ? `Pendaftaran akun ${formatRoleLabel(role)} berhasil dan menunggu persetujuan Admin.`
      : `Pendaftaran akun ${formatRoleLabel(role)} berhasil! Akun langsung aktif dan siap digunakan untuk login.`,
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password, selectedRole } = req.body ?? {};

  if (selectedRole !== 'admin' && selectedRole !== 'guru' && selectedRole !== 'siswa') {
    res.status(400).json({ error: 'Pilih jenis login yang valid: Admin, Guru, atau Siswa.' });
    return;
  }

  if (typeof email !== 'string' || !isValidEmail(email) || typeof password !== 'string' || password.length === 0) {
    res.status(400).json({ error: 'Masukkan email dan password yang valid.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const envAdmin = getEnvAdminCredentials();
  const db = readDb();

  let matchedUser: StoredUser | null = null;
  let passwordValid = false;

  if (envAdmin && envAdmin.email === normalizedEmail) {
    passwordValid = timingSafeEqualStrings(password, envAdmin.password);
    if (passwordValid) {
      matchedUser = getEffectiveAdminUser();
    }
  } else if (db.adminConfig.claimedAdmin && db.adminConfig.claimedAdmin.email === normalizedEmail) {
    matchedUser = db.adminConfig.claimedAdmin;
    passwordValid = verifySecretHash(password, matchedUser.passwordHash);
  } else {
    const found = db.users.find((u) => u.email === normalizedEmail);
    if (found) {
      matchedUser = found;
      passwordValid = verifySecretHash(password, found.passwordHash);
    }
  }

  if (!matchedUser || !passwordValid) {
    res.status(401).json({ error: 'Email atau password salah.' });
    return;
  }

  if (matchedUser.approvalStatus === 'pending') {
    res.status(403).json({ error: 'Akun Anda sedang menunggu persetujuan Admin pada menu Verifikasi Akun.' });
    return;
  }

  if (matchedUser.approvalStatus === 'rejected' || !matchedUser.active) {
    res.status(403).json({ error: 'Akun Anda dinonaktifkan atau ditolak oleh Admin.' });
    return;
  }

  if (matchedUser.role !== selectedRole) {
    res.status(403).json({
      error: `Akses ditolak: Akun ini terdaftar sebagai ${formatRoleLabel(matchedUser.role)}, tidak dapat masuk melalui portal Login ${formatRoleLabel(selectedRole)}.`,
    });
    return;
  }

  appendActivityLog(db, matchedUser.email, matchedUser.role, 'LOGIN', `Masuk ke portal ${formatRoleLabel(matchedUser.role)}`);
  writeDb(db);

  const token = issueSessionToken(matchedUser);
  res.json({
    token,
    user: toSafeUser(matchedUser),
  });
});

app.get('/api/auth/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser });
});

app.post('/api/auth/logout', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    revokeSessionToken(token);
  }
  const db = readDb();
  appendActivityLog(db, req.authUser!.email, req.authUser!.role, 'LOGOUT', 'Keluar dari sesi aplikasi.');
  writeDb(db);
  res.json({ ok: true, message: 'Berhasil keluar dari aplikasi.' });
});

app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
  const { email } = req.body ?? {};
  if (typeof email !== 'string' || !isValidEmail(email)) {
    res.status(400).json({ error: 'Masukkan alamat email yang valid.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const db = readDb();
  const user = db.users.find((u) => u.email === normalizedEmail && (u.role === 'guru' || u.role === 'siswa'));

  if (user && user.active) {
    const now = new Date().toISOString();
    const existingOpen = db.passwordResets.find((r) => r.userId === user.id && r.status !== 'completed');
    if (!existingOpen) {
      db.passwordResets.push({
        id: `rst-${crypto.randomUUID()}`,
        userId: user.id,
        email: user.email,
        role: user.role === 'guru' ? 'guru' : 'siswa',
        status: 'pending',
        codeHash: null,
        expiresAt: null,
        createdAt: now,
        updatedAt: now,
      });
      appendActivityLog(db, user.email, user.role, 'PERMINTAAN_RESET_PASSWORD', 'Mengajukan permintaan reset password.');
      writeDb(db);
    }
  }

  res.json({
    ok: true,
    message:
      'Jika email terdaftar sebagai akun Guru atau Siswa aktif, permintaan reset password telah dicatat. Minta kode reset sekali pakai dari Admin sekolah untuk menyelesaikan pengaturan ulang password.',
  });
});

app.post('/api/auth/reset-password', (req: Request, res: Response) => {
  const { email, resetCode, newPassword, confirmPassword } = req.body ?? {};
  if (typeof email !== 'string' || !isValidEmail(email)) {
    res.status(400).json({ error: 'Format email tidak valid.' });
    return;
  }
  if (typeof resetCode !== 'string' || resetCode.trim().length < 6 || resetCode.trim().length > 24) {
    res.status(400).json({ error: 'Masukkan kode reset password yang valid.' });
    return;
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ error: 'Password baru minimal 8 karakter.' });
    return;
  }
  if (newPassword !== confirmPassword) {
    res.status(400).json({ error: 'Konfirmasi password baru harus sama.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedCode = resetCode.trim().toUpperCase();
  const db = readDb();
  const resetReq = db.passwordResets.find(
    (r) => r.email === normalizedEmail && r.status === 'code_issued' && r.codeHash !== null
  );

  if (
    !resetReq ||
    !resetReq.codeHash ||
    !resetReq.expiresAt ||
    new Date(resetReq.expiresAt).getTime() < Date.now() ||
    !verifySecretHash(normalizedCode, resetReq.codeHash)
  ) {
    res.status(400).json({ error: 'Kode reset tidak valid atau telah kedaluwarsa.' });
    return;
  }

  const user = db.users.find((u) => u.id === resetReq.userId);
  if (!user) {
    res.status(404).json({ error: 'Akun tidak ditemukan.' });
    return;
  }

  const now = new Date().toISOString();
  user.passwordHash = hashSecret(newPassword);
  user.tokenVersion += 1;
  user.updatedAt = now;

  resetReq.status = 'completed';
  resetReq.codeHash = null;
  resetReq.updatedAt = now;
  appendActivityLog(db, user.email, user.role, 'RESET_PASSWORD_SELESAI', 'Berhasil mengatur ulang password.');
  writeDb(db);
  res.json({ ok: true, message: 'Password berhasil diperbarui. Silakan login menggunakan password baru.' });
});

app.post('/api/auth/change-password', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const authUser = req.authUser!;
  const { currentPassword, newPassword, confirmPassword } = req.body ?? {};

  if (typeof currentPassword !== 'string' || !currentPassword) {
    res.status(400).json({ error: 'Masukkan password saat ini.' });
    return;
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ error: 'Password baru minimal 8 karakter.' });
    return;
  }
  if (newPassword !== confirmPassword) {
    res.status(400).json({ error: 'Konfirmasi password baru tidak sama.' });
    return;
  }

  if (authUser.id === 'env-admin') {
    res.status(400).json({
      error: 'Akun Admin utama dikonfigurasi melalui environment backend (ADMIN_PASSWORD). Ubah password melalui konfigurasi Secrets server.',
    });
    return;
  }

  const db = readDb();
  const now = new Date().toISOString();

  if (authUser.role === 'admin' && db.adminConfig.claimedAdmin && db.adminConfig.claimedAdmin.id === authUser.id) {
    if (!verifySecretHash(currentPassword, db.adminConfig.claimedAdmin.passwordHash)) {
      res.status(401).json({ error: 'Password saat ini salah.' });
      return;
    }
    db.adminConfig.claimedAdmin.passwordHash = hashSecret(newPassword);
    db.adminConfig.claimedAdmin.tokenVersion += 1;
    db.adminConfig.claimedAdmin.updatedAt = now;
    appendActivityLog(db, authUser.email, 'admin', 'UBAH_PASSWORD', 'Memperbarui password Admin.');
    writeDb(db);
    const token = issueSessionToken(db.adminConfig.claimedAdmin);
    res.json({ ok: true, token, message: 'Password Admin berhasil diperbarui.' });
    return;
  }

  const user = db.users.find((u) => u.id === authUser.id);
  if (!user) {
    res.status(404).json({ error: 'Akun tidak ditemukan.' });
    return;
  }
  if (!verifySecretHash(currentPassword, user.passwordHash)) {
    res.status(401).json({ error: 'Password saat ini salah.' });
    return;
  }

  user.passwordHash = hashSecret(newPassword);
  user.tokenVersion += 1;
  user.updatedAt = now;
  appendActivityLog(db, user.email, user.role, 'UBAH_PASSWORD', 'Memperbarui password akun.');
  writeDb(db);

  const token = issueSessionToken(user);
  res.json({ ok: true, token, message: 'Password berhasil diperbarui.' });
});

app.patch('/api/users/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const authUser = req.authUser!;
  const body = req.body ?? {};
  if ('role' in body || 'active' in body || 'passwordHash' in body || 'approvalStatus' in body) {
    res.status(403).json({
      error: 'Perubahan role atau hak akses akun tidak diperbolehkan.',
    });
    return;
  }

  const { displayName, avatarUrl } = body;
  if (displayName !== undefined) {
    if (typeof displayName !== 'string' || displayName.trim().length < 2 || displayName.trim().length > 60) {
      res.status(400).json({ error: 'Nama tampilan harus antara 2 hingga 60 karakter.' });
      return;
    }
  }

  let validatedAvatar: string | null | undefined = undefined;
  if (avatarUrl !== undefined) {
    if (avatarUrl === null || avatarUrl === '') {
      validatedAvatar = null;
    } else if (
      typeof avatarUrl === 'string' &&
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(avatarUrl) &&
      avatarUrl.length <= 1_400_000
    ) {
      validatedAvatar = avatarUrl;
    } else {
      res.status(400).json({ error: 'Format foto profil harus berupa gambar PNG/JPG/WEBP maksimal 1 MB.' });
      return;
    }
  }

  if (displayName === undefined && validatedAvatar === undefined) {
    res.status(400).json({ error: 'Tidak ada perubahan profil yang dikirim.' });
    return;
  }

  if (authUser.id === 'env-admin') {
    res.status(400).json({ error: 'Profil Admin environment tidak dapat diubah dari UI.' });
    return;
  }

  const db = readDb();
  const now = new Date().toISOString();
  if (authUser.role === 'admin' && db.adminConfig.claimedAdmin) {
    if (typeof displayName === 'string') db.adminConfig.claimedAdmin.displayName = displayName.trim();
    if (validatedAvatar !== undefined) db.adminConfig.claimedAdmin.avatarUrl = validatedAvatar;
    db.adminConfig.claimedAdmin.updatedAt = now;
    appendActivityLog(db, authUser.email, 'admin', 'UBAH_PROFIL', 'Memperbarui profil Admin.');
    writeDb(db);
    res.json({ user: toSafeUser(db.adminConfig.claimedAdmin) });
    return;
  }

  const user = db.users.find((u) => u.id === authUser.id);
  if (!user) {
    res.status(404).json({ error: 'Akun tidak ditemukan.' });
    return;
  }
  if (typeof displayName === 'string') {
    user.displayName = displayName.trim();
    const linkedTeacher = db.teachers.find((t) => t.userId === user.id);
    if (linkedTeacher) linkedTeacher.name = user.displayName;
    const linkedStudent = db.students.find((s) => s.userId === user.id);
    if (linkedStudent) linkedStudent.name = user.displayName;
  }
  if (validatedAvatar !== undefined) {
    user.avatarUrl = validatedAvatar;
  }
  user.updatedAt = now;
  appendActivityLog(db, user.email, user.role, 'UBAH_PROFIL', 'Memperbarui foto/nama profil akun.');

  writeDb(db);
  res.json({ user: toSafeUser(user) });
});

// ============================================================================
// SHARED AUTHENTICATED NOTIFICATIONS & FILE DOWNLOADS
// ============================================================================

app.get('/api/notifications', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const authUser = req.authUser!;
  const db = readDb();

  let studentClassId: string | null = null;
  if (authUser.role === 'siswa') {
    const stu = db.students.find((s) => s.userId === authUser.id || s.email === authUser.email);
    studentClassId = stu?.classId ?? null;
  }

  const list = db.notifications
    .filter((n) => {
      if (n.targetUserId && n.targetUserId !== authUser.id) return false;
      if (n.targetRole !== 'all' && n.targetRole !== authUser.role) return false;
      if (authUser.role === 'siswa' && n.targetClassId && studentClassId && n.targetClassId !== studentClassId) {
        return false;
      }
      return true;
    })
    .slice(0, 40)
    .map((n) => ({
      ...n,
      read: n.readByUserIds.includes(authUser.id),
    }));

  res.json({ notifications: list });
});

app.post('/api/notifications/:id/read', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const authUser = req.authUser!;
  const db = readDb();
  const notif = db.notifications.find((n) => n.id === req.params.id);
  if (notif && !notif.readByUserIds.includes(authUser.id)) {
    notif.readByUserIds.push(authUser.id);
    writeDb(db);
  }
  res.json({ ok: true });
});

app.get('/api/files/:id', authenticate, (req: AuthenticatedRequest, res: Response) => {
  const db = readDb();
  const file = db.files.find((f) => f.id === req.params.id);
  if (!file) {
    res.status(404).json({ error: 'File tidak ditemukan.' });
    return;
  }
  res.json({
    id: file.id,
    fileName: file.fileName,
    mimeType: file.mimeType,
    sizeBytes: file.sizeBytes,
    dataUrl: file.dataUrl,
  });
});

// ============================================================================
// ROLE-BASED ROUTERS
// ============================================================================

app.use('/api/admin', createAdminRouter());
app.use('/api/guru', createGuruRouter());
app.use('/api/siswa', createSiswaRouter());

// ============================================================================
// SERVER BOOTSTRAP (VITE DEV MIDDLEWARE / STATIC DIST)
// ============================================================================

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduPlan MPI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
