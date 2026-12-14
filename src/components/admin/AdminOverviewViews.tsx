import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  KeyRound,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { downloadCsvReport, downloadJsonFile, printPdfReport } from '../../lib/exportUtils';
import type { AdminWorkspace, AnnouncementItem, SafeUser } from '../../types/eduplan';
import AccountSecurityPanel from '../AccountSecurityPanel';
import { DonutBreakdownCard, DualRatioCard, HorizontalBarChart } from '../ui/MiniCharts';
import PersonalHeroBanner from '../ui/PersonalHeroBanner';

export function AdminHomeView({
  user,
  workspace,
  onNavigate,
}: {
  user: SafeUser;
  workspace: AdminWorkspace;
  onNavigate: (menu: string) => void;
}) {
  const { stats, subjects, submissions, calendarEvents, activityLogs, announcements, users } = workspace;

  const subjectGradeBars = subjects.slice(0, 6).map((subj, idx) => {
    const subjAssignmentIds = new Set(
      workspace.assignments.filter((a) => a.subjectId === subj.id).map((a) => a.id)
    );
    const subjGrades = submissions.filter((s) => subjAssignmentIds.has(s.assignmentId) && s.score !== null);
    const avg =
      subjGrades.length > 0
        ? Math.round(subjGrades.reduce((a, b) => a + (b.score ?? 0), 0) / subjGrades.length)
        : 0;
    const palette = ['blue', 'pink', 'purple', 'teal', 'orange', 'green'] as const;
    return {
      label: subj.name,
      value: avg,
      color: palette[idx % palette.length],
      suffix: avg > 0 ? '%' : ' (belum ada nilai)',
    };
  });

  const eventPalette = ['blue', 'pink', 'teal', 'purple'] as const;
  const eventDistribution = (['Kegiatan Sekolah', 'Ujian', 'Libur Akademik', 'Pembelajaran'] as const).map(
    (type, idx) => ({
      label: type,
      value: calendarEvents.filter((e) => e.type === type).length,
      color: eventPalette[idx % eventPalette.length],
    })
  );

  const weeklyActivity = [
    { label: 'Materi & Modul MPI', value: stats.totalMaterials, color: 'teal' as const },
    { label: 'Jadwal Aktif', value: stats.totalSchedules ?? workspace.schedules.length, color: 'orange' as const },
    { label: 'Tugas Dibuat', value: stats.totalAssignments, color: 'purple' as const },
    { label: 'Tugas Dikumpulkan', value: stats.submittedTasks, color: 'blue' as const },
    { label: 'Catatan Absensi', value: workspace.attendance.length, color: 'green' as const },
  ];

  const kpiCards = [
    { label: 'Total Guru', value: stats.totalTeachers, accent: 'text-[#3B82F6]', border: 'border-[#3B82F6]/25', target: 'teachers' },
    { label: 'Total Siswa', value: stats.totalStudents, accent: 'text-[#EC4899]', border: 'border-[#EC4899]/25', target: 'students' },
    { label: 'Total Kelas', value: stats.totalClasses, accent: 'text-[#8B5CF6]', border: 'border-[#8B5CF6]/25', target: 'classes' },
    { label: 'Mata Pelajaran', value: stats.totalSubjects, accent: 'text-[#14B8A6]', border: 'border-[#14B8A6]/25', target: 'subjects' },
    { label: 'Total Jadwal', value: stats.totalSchedules ?? workspace.schedules.length, accent: 'text-[#F59E0B]', border: 'border-[#F59E0B]/25', target: 'schedules' },
    { label: 'Total Materi & MPI', value: stats.totalMaterials, accent: 'text-[#3B82F6]', border: 'border-[#3B82F6]/25', target: 'materials' },
    { label: 'Tugas Dikumpulkan', value: stats.submittedTasks, accent: 'text-[#22C55E]', border: 'border-[#22C55E]/25', target: 'tasks' },
    { label: 'Belum Dinilai', value: stats.ungradedTasks, accent: 'text-[#F59E0B]', border: 'border-[#F59E0B]/25', target: 'grades' },
  ];

  const recentRegistrations = users.slice(-4).reverse();

  return (
    <div className="space-y-6">
      <PersonalHeroBanner
        user={user}
        appConfig={workspace.settings.appConfig}
        academicSummary={`${workspace.settings.schoolName} · TA ${workspace.settings.academicYear} (${workspace.settings.semester})`}
        latestActivity={activityLogs[0] ?? null}
        onOpenProfile={() => onNavigate('settings')}
        primaryActionLabel="Pengaturan Aplikasi"
        onPrimaryAction={() => onNavigate('app_settings')}
      />

      {/* 8 Multi-Color KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigate(card.target)}
            className={`card-interactive text-left bg-[#20202B] ${card.border} border rounded-xl p-4 sm:p-5`}
          >
            <div className="text-xs text-[#A1A1AA]">{card.label}</div>
            <div className={`text-2xl font-display font-bold tabular-nums mt-1.5 ${card.accent}`}>
              {card.value}
            </div>
          </button>
        ))}
      </section>

      {/* Multi-Color Charts & Analytics */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <DualRatioCard
          title="Perbandingan Jumlah Guru & Siswa"
          subtitle="Proporsi pendidik dan peserta didik terdaftar"
          leftLabel="Guru"
          leftValue={stats.totalTeachers}
          rightLabel="Siswa"
          rightValue={stats.totalStudents}
          leftColor="blue"
          rightColor="pink"
        />
        <DonutBreakdownCard
          title="Ringkasan Status Penilaian & Tugas"
          subtitle="Distribusi tugas terproses dan menunggu evaluasi"
          centerLabel="Total Tugas"
          centerValue={stats.totalAssignments}
          segments={[
            { label: 'Sudah Dinilai', value: stats.gradedTasks, color: 'green' },
            { label: 'Menunggu Nilai', value: stats.ungradedTasks, color: 'orange' },
            { label: 'Belum Terkumpul (slot)', value: Math.max(0, stats.totalAssignments - stats.submittedTasks), color: 'purple' },
          ]}
        />
        <HorizontalBarChart
          title="Aktivitas Pembelajaran & Administrasi"
          subtitle="Volume materi, jadwal, tugas, pengumpulan, dan kehadiran"
          items={weeklyActivity}
        />
        <HorizontalBarChart
          title="Rekapitulasi Rata-Rata Nilai per Mata Pelajaran"
          subtitle="Berdasarkan tugas yang telah dinilai Guru"
          items={subjectGradeBars}
          maxOverride={100}
        />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <HorizontalBarChart
          title="Distribusi Kegiatan Akademik"
          subtitle="Berdasarkan kategori Kalender Akademik"
          items={eventDistribution}
        />

        {/* Kalender Ringkas */}
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">Kalender Akademik Terdekat</h3>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs text-[#14B8A6] hover:underline"
            >
              Lihat Semua
            </button>
          </div>
          <div className="space-y-2.5">
            {calendarEvents.slice(0, 4).map((ev) => (
              <div key={ev.id} className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-[#F59E0B] font-medium">{ev.type}</span>
                  <span className="font-mono text-[#A1A1AA] tabular-nums">{ev.date}</span>
                </div>
                <div className="text-sm font-semibold text-white mt-1">{ev.title}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Pendaftaran Akun, Pengumuman & Aktivitas Terbaru */}
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">Informasi & Akun Terbaru</h3>
            <button
              type="button"
              onClick={() => onNavigate('verification')}
              className="text-xs text-[#EC4899] hover:underline"
            >
              Kelola Akun
            </button>
          </div>
          {announcements[0] && (
            <div className="p-3 rounded-lg bg-[#8B5CF6]/12 border border-[#8B5CF6]/35">
              <div className="text-xs font-semibold text-[#8B5CF6]">Pengumuman Terbaru</div>
              <div className="text-sm font-semibold text-white mt-0.5">{announcements[0].title}</div>
            </div>
          )}
          {recentRegistrations.length > 0 && (
            <div className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10 space-y-1.5">
              <div className="text-xs font-semibold text-[#14B8A6]">Akun Pengguna Terbaru ({users.length})</div>
              {recentRegistrations.map((u) => (
                <div key={u.id} className="flex items-center justify-between text-xs gap-2">
                  <span className="text-white/90 truncate">{u.displayName}</span>
                  <span className="text-[#3B82F6] capitalize shrink-0">{u.role}</span>
                </div>
              ))}
            </div>
          )}
          <div className="space-y-2 max-h-44 overflow-y-auto">
            {activityLogs.slice(0, 4).map((log) => (
              <div key={log.id} className="text-xs border-b border-white/10 pb-2">
                <div className="flex justify-between gap-2 text-white/85 font-medium">
                  <span className="truncate">{log.action}</span>
                  <span className="font-mono text-[11px] text-[#A1A1AA] shrink-0 tabular-nums">
                    {new Date(log.timestamp).toLocaleTimeString('id-ID')}
                  </span>
                </div>
                <div className="text-[#A1A1AA] mt-0.5 line-clamp-1">{log.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminVerificationView({
  workspace,
  onReload,
  onFeedback,
}: {
  workspace: AdminWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [issuedCode, setIssuedCode] = useState<{ email: string; resetCode: string; expiresAt: string } | null>(null);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'guru' | 'siswa'>('guru');
  const [newClassId, setNewClassId] = useState(workspace.classes[0]?.id ?? '');

  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<'guru' | 'siswa'>('guru');

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          displayName: newName,
          email: newEmail,
          password: newPassword,
          role: newRole,
          classId: newRole === 'siswa' ? newClassId : undefined,
        }),
      });
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      onFeedback(`Akun ${newRole.toUpperCase()} baru berhasil dibuat dan langsung aktif.`, null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal membuat akun pengguna.');
    }
  }

  async function handleSaveEditUser(userId: string) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({ displayName: editName, role: editRole }),
      });
      setEditingUserId(null);
      onFeedback('Profil dan peran akun berhasil diperbarui.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal mengubah akun pengguna.');
    }
  }

  async function updateUserAccount(
    userId: string,
    patch: { active?: boolean; approvalStatus?: 'approved' | 'pending' | 'rejected'; emailVerified?: boolean }
  ) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      onFeedback('Status verifikasi dan akses akun berhasil diperbarui.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal memperbarui akun.');
    }
  }

  async function issueResetCode(resetId: string) {
    onFeedback(null, null);
    try {
      const res = await apiRequest<{ email: string; resetCode: string; expiresAt: string }>(
        `/api/admin/password-resets/${resetId}/issue`,
        { method: 'POST' }
      );
      setIssuedCode(res);
      onFeedback(`Kode reset diterbitkan untuk ${res.email}.`, null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menerbitkan kode reset.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Admin Create User Directly */}
      <form onSubmit={handleCreateUser} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-[#14B8A6]" />
          <div>
            <h2 className="font-display text-base font-bold text-white">Tambah Akun Pengguna Baru (Guru / Siswa)</h2>
            <p className="text-xs text-[#A1A1AA]">
              Akun yang dibuat Admin langsung aktif dan otomatis terhubung ke direktori Guru atau Siswa.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            minLength={2}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama lengkap"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <input
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="Email akun"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Password (min. 8)"
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white min-h-[42px]"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as 'guru' | 'siswa')}
            className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
          >
            <option value="guru">Role: Guru</option>
            <option value="siswa">Role: Siswa</option>
          </select>
          {newRole === 'siswa' ? (
            <select
              value={newClassId}
              onChange={(e) => setNewClassId(e.target.value)}
              className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white min-h-[42px]"
            >
              {workspace.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas: {c.name}
                </option>
              ))}
            </select>
          ) : (
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-sm font-semibold text-black min-h-[42px]"
            >
              Buat Akun Guru
            </button>
          )}
        </div>
        {newRole === 'siswa' && (
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] text-sm font-semibold text-white min-h-[42px]"
            >
              Buat Akun Siswa
            </button>
          </div>
        )}
      </form>

      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Manajemen Akun, Peran & Persetujuan Pengguna</h2>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Edit nama dan peran Guru/Siswa, kelola status aktif, dan verifikasi pendaftar baru. Password tidak pernah
            ditampilkan.
          </p>
        </div>

        <div className="overflow-x-auto border-t border-white/10">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                <th className="py-3 pr-4 font-medium">Nama & Email</th>
                <th className="py-3 px-4 font-medium">Peran</th>
                <th className="py-3 px-4 font-medium">Persetujuan</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 pl-4 text-right font-medium">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {workspace.users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#A1A1AA]">
                    Belum ada pendaftar akun pengguna baru.
                  </td>
                </tr>
              ) : (
                workspace.users.map((u) => {
                  const isEditing = editingUserId === u.id;
                  return (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="bg-[#0B0B0F] border border-white/20 rounded px-2.5 py-1 text-sm text-white w-full max-w-xs"
                          />
                        ) : (
                          <div className="font-medium text-white">{u.displayName}</div>
                        )}
                        <div className="font-mono text-xs text-[#A1A1AA]">{u.email}</div>
                      </td>
                      <td className="py-3 px-4 capitalize text-white/85">
                        {isEditing && u.role !== 'admin' ? (
                          <select
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value as 'guru' | 'siswa')}
                            className="bg-[#0B0B0F] border border-white/20 rounded px-2 py-1 text-xs text-white"
                          >
                            <option value="guru">guru</option>
                            <option value="siswa">siswa</option>
                          </select>
                        ) : (
                          <span className={u.role === 'guru' ? 'text-[#14B8A6]' : 'text-[#EC4899]'}>{u.role}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {u.approvalStatus === 'approved' && <span className="text-[#22C55E]">Disetujui</span>}
                        {u.approvalStatus === 'pending' && <span className="text-[#F59E0B]">Menunggu</span>}
                        {u.approvalStatus === 'rejected' && <span className="text-red-400">Ditolak</span>}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className={u.active ? 'text-[#3B82F6]' : 'text-red-400'}>
                          {u.active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 pl-4 text-right space-x-2 whitespace-nowrap">
                        {u.role !== 'admin' && (
                          isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleSaveEditUser(u.id)}
                                className="px-2.5 py-1.5 rounded-md bg-[#3B82F6] text-xs font-semibold text-white"
                              >
                                Simpan
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingUserId(null)}
                                className="px-2.5 py-1.5 rounded-md border border-white/15 text-xs text-[#A1A1AA]"
                              >
                                Batal
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUserId(u.id);
                                setEditName(u.displayName);
                                setEditRole(u.role === 'siswa' ? 'siswa' : 'guru');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/15 hover:border-[#3B82F6] text-xs text-white"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                          )
                        )}
                        {u.approvalStatus !== 'approved' && (
                          <button
                            type="button"
                            onClick={() =>
                              void updateUserAccount(u.id, {
                                approvalStatus: 'approved',
                                active: true,
                                emailVerified: true,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-xs text-emerald-300"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Setujui</span>
                          </button>
                        )}
                        {u.approvalStatus === 'pending' && (
                          <button
                            type="button"
                            onClick={() => void updateUserAccount(u.id, { approvalStatus: 'rejected', active: false })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-red-500/20 border border-red-500/40 text-xs text-red-300"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Tolak</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void updateUserAccount(u.id, { active: !u.active })}
                          className="px-3 py-1.5 rounded-md border border-white/15 hover:border-white/30 text-xs text-white"
                        >
                          {u.active ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Password Reset Requests */}
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-4">
        <h3 className="font-display text-base font-bold text-white">Permintaan Reset Password Pengguna</h3>

        {issuedCode && (
          <div className="p-4 rounded-lg bg-[#0B0B0F] border border-[#EC4899]/50 space-y-1">
            <div className="text-xs text-[#A1A1AA]">Kode reset sekali pakai untuk {issuedCode.email}:</div>
            <div className="font-mono text-xl font-bold text-[#EC4899]">{issuedCode.resetCode}</div>
            <div className="text-xs text-[#A1A1AA]">
              Berlaku hingga {new Date(issuedCode.expiresAt).toLocaleTimeString('id-ID')}
            </div>
          </div>
        )}

        <div className="overflow-x-auto border-t border-white/10">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                <th className="py-2.5 pr-4 font-medium">Email</th>
                <th className="py-2.5 px-4 font-medium">Peran</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 pl-4 text-right font-medium">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {workspace.passwordResets.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[#A1A1AA]">
                    Tidak ada permintaan reset password.
                  </td>
                </tr>
              ) : (
                workspace.passwordResets.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-white">{r.email}</td>
                    <td className="py-3 px-4 capitalize text-white/80">{r.role}</td>
                    <td className="py-3 px-4 text-xs text-[#3B82F6]">{r.status}</td>
                    <td className="py-3 pl-4 text-right">
                      {r.status !== 'completed' ? (
                        <button
                          type="button"
                          onClick={() => void issueResetCode(r.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#3B82F6] text-xs font-semibold text-white"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Terbitkan Kode</span>
                        </button>
                      ) : (
                        <span className="text-xs text-[#A1A1AA]">Selesai</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminReportsView({ workspace }: { workspace: AdminWorkspace }) {
  const [reportType, setReportType] = useState<'guru' | 'siswa' | 'nilai' | 'absensi' | 'tugas' | 'pembelajaran'>('nilai');

  function handleExportCsv() {
    if (reportType === 'guru') {
      downloadCsvReport(
        'laporan-guru-eduplan.csv',
        ['NIP Simulasi', 'Nama Guru', 'Email', 'Status', 'Jumlah Mapel'],
        workspace.teachers.map((t) => [t.nipSimulasi, t.name, t.email, t.status, t.subjectIds.length])
      );
    } else if (reportType === 'siswa') {
      downloadCsvReport(
        'laporan-siswa-eduplan.csv',
        ['NIS Simulasi', 'Nama Siswa', 'Email', 'Kelas', 'Status'],
        workspace.students.map((s) => [
          s.nisSimulasi,
          s.name,
          s.email,
          workspace.classes.find((c) => c.id === s.classId)?.name ?? s.classId,
          s.status,
        ])
      );
    } else if (reportType === 'nilai') {
      downloadCsvReport(
        'laporan-nilai-eduplan.csv',
        ['Siswa', 'Kelas', 'Tugas', 'Mata Pelajaran', 'Nilai', 'Status', 'Komentar Guru'],
        workspace.submissions.map((sub) => {
          const asg = workspace.assignments.find((a) => a.id === sub.assignmentId);
          const subj = workspace.subjects.find((s) => s.id === asg?.subjectId)?.name ?? '-';
          const cls = workspace.classes.find((c) => c.id === sub.classId)?.name ?? '-';
          return [sub.studentName, cls, asg?.title ?? '-', subj, sub.score ?? 'Belum Dinilai', sub.status, sub.teacherComment];
        })
      );
    } else if (reportType === 'absensi') {
      downloadCsvReport(
        'laporan-absensi-eduplan.csv',
        ['Tanggal', 'Siswa', 'Kelas', 'Mata Pelajaran', 'Status', 'Catatan'],
        workspace.attendance.map((att) => [
          att.date,
          workspace.students.find((s) => s.id === att.studentId)?.name ?? att.studentId,
          workspace.classes.find((c) => c.id === att.classId)?.name ?? att.classId,
          workspace.subjects.find((s) => s.id === att.subjectId)?.name ?? att.subjectId,
          att.status,
          att.note,
        ])
      );
    } else if (reportType === 'tugas') {
      downloadCsvReport(
        'laporan-tugas-eduplan.csv',
        ['Judul Tugas', 'Guru', 'Kelas', 'Batas Pengumpulan', 'Total Dikumpulkan'],
        workspace.assignments.map((a) => [
          a.title,
          a.teacherName,
          workspace.classes.find((c) => c.id === a.classId)?.name ?? a.classId,
          a.dueDate,
          workspace.submissions.filter((s) => s.assignmentId === a.id).length,
        ])
      );
    } else {
      downloadCsvReport(
        'laporan-pembelajaran-eduplan.csv',
        ['Judul Materi', 'Mata Pelajaran', 'Guru', 'Jumlah Kelas', 'Status'],
        workspace.materials.map((m) => [
          m.title,
          workspace.subjects.find((s) => s.id === m.subjectId)?.name ?? '-',
          m.teacherName,
          m.classIds.length,
          m.archived ? 'Arsip' : 'Aktif',
        ])
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-[#1C1C24] border border-white/10 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'nilai', label: 'Laporan Nilai' },
              { id: 'guru', label: 'Laporan Guru' },
              { id: 'siswa', label: 'Laporan Siswa' },
              { id: 'absensi', label: 'Laporan Absensi' },
              { id: 'tugas', label: 'Laporan Tugas' },
              { id: 'pembelajaran', label: 'Laporan Pembelajaran' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setReportType(r.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border min-h-[38px] ${
                reportType === r.id
                  ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                  : 'bg-[#0B0B0F] border-white/10 text-[#A1A1AA] hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor Excel (CSV)</span>
          </button>
          <button
            type="button"
            onClick={printPdfReport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] text-xs font-semibold text-white min-h-[40px]"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / Ekspor PDF</span>
          </button>
        </div>
      </div>

      {/* Report Table Preview */}
      <div className="bg-[#1C1C24] border border-white/10 rounded-xl p-5 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white capitalize">Laporan {reportType}</h2>
          <p className="text-xs text-[#A1A1AA]">
            {workspace.settings.schoolName} · TA {workspace.settings.academicYear} ({workspace.settings.semester})
          </p>
        </div>

        <div className="overflow-x-auto border-t border-white/10">
          {reportType === 'nilai' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                  <th className="py-3 pr-4">Siswa</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Tugas</th>
                  <th className="py-3 px-4">Nilai</th>
                  <th className="py-3 pl-4">Komentar Guru</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {workspace.submissions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-3 pr-4 font-medium text-white">{sub.studentName}</td>
                    <td className="py-3 px-4 text-[#A1A1AA]">
                      {workspace.classes.find((c) => c.id === sub.classId)?.name ?? '-'}
                    </td>
                    <td className="py-3 px-4 text-white/85">
                      {workspace.assignments.find((a) => a.id === sub.assignmentId)?.title ?? '-'}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold tabular-nums text-[#3B82F6]">
                      {sub.score ?? 'Belum Dinilai'}
                    </td>
                    <td className="py-3 pl-4 text-xs text-[#A1A1AA]">{sub.teacherComment || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'guru' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                  <th className="py-3 pr-4">NIP Simulasi</th>
                  <th className="py-3 px-4">Nama Guru</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 pl-4">Mapel Diampu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {workspace.teachers.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-[#A1A1AA]">{t.nipSimulasi}</td>
                    <td className="py-3 px-4 font-medium text-white">{t.name}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[#A1A1AA]">{t.email}</td>
                    <td className="py-3 pl-4 text-xs text-white/80">
                      {t.subjectIds
                        .map((sid) => workspace.subjects.find((s) => s.id === sid)?.name)
                        .filter(Boolean)
                        .join(', ') || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'siswa' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                  <th className="py-3 pr-4">NIS Simulasi</th>
                  <th className="py-3 px-4">Nama Siswa</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 pl-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {workspace.students.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-[#A1A1AA]">{s.nisSimulasi}</td>
                    <td className="py-3 px-4 font-medium text-white">{s.name}</td>
                    <td className="py-3 px-4 text-white/85">
                      {workspace.classes.find((c) => c.id === s.classId)?.name ?? '-'}
                    </td>
                    <td className="py-3 pl-4 text-emerald-400 text-xs">{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'absensi' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                  <th className="py-3 pr-4">Tanggal</th>
                  <th className="py-3 px-4">Siswa</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 pl-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {workspace.attendance.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-[#A1A1AA]">{a.date}</td>
                    <td className="py-3 px-4 text-white">
                      {workspace.students.find((s) => s.id === a.studentId)?.name ?? a.studentId}
                    </td>
                    <td className="py-3 px-4 text-[#A1A1AA]">
                      {workspace.classes.find((c) => c.id === a.classId)?.name ?? a.classId}
                    </td>
                    <td className="py-3 pl-4 font-semibold text-[#3B82F6]">{a.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'tugas' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                  <th className="py-3 pr-4">Judul Tugas</th>
                  <th className="py-3 px-4">Guru</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Batas</th>
                  <th className="py-3 pl-4 text-right">Dikumpulkan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {workspace.assignments.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 pr-4 font-medium text-white">{a.title}</td>
                    <td className="py-3 px-4 text-[#A1A1AA]">{a.teacherName}</td>
                    <td className="py-3 px-4 text-white/85">
                      {workspace.classes.find((c) => c.id === a.classId)?.name ?? a.classId}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#EC4899]">{a.dueDate}</td>
                    <td className="py-3 pl-4 text-right font-mono tabular-nums text-white">
                      {workspace.submissions.filter((s) => s.assignmentId === a.id).length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'pembelajaran' && (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                  <th className="py-3 pr-4">Judul Materi</th>
                  <th className="py-3 px-4">Mapel</th>
                  <th className="py-3 px-4">Guru</th>
                  <th className="py-3 pl-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {workspace.materials.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 pr-4 font-medium text-white">{m.title}</td>
                    <td className="py-3 px-4 text-[#3B82F6]">
                      {workspace.subjects.find((s) => s.id === m.subjectId)?.name ?? '-'}
                    </td>
                    <td className="py-3 px-4 text-[#A1A1AA]">{m.teacherName}</td>
                    <td className="py-3 pl-4 text-xs">{m.archived ? 'Arsip' : 'Aktif'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsView({
  user,
  workspace,
  onUserUpdated,
  onReload,
  onFeedback,
}: {
  user: SafeUser;
  workspace: AdminWorkspace;
  onUserUpdated: (user: SafeUser) => void;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}) {
  const [schoolName, setSchoolName] = useState(workspace.settings.schoolName);
  const [academicYear, setAcademicYear] = useState(workspace.settings.academicYear);
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>(workspace.settings.semester);
  const [kkm, setKkm] = useState(workspace.settings.passingGradeKkm);
  const [requireApproval, setRequireApproval] = useState(workspace.settings.requireAdminApproval);
  const [roomsText, setRoomsText] = useState(workspace.settings.rooms.join(', '));

  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annTarget, setAnnTarget] = useState<'all' | 'guru' | 'siswa'>('all');
  const [annPublishDate, setAnnPublishDate] = useState(new Date().toISOString().slice(0, 10));

  async function saveAcademicSettings(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          schoolName,
          academicYear,
          semester,
          passingGradeKkm: Number(kkm),
          requireAdminApproval: requireApproval,
          rooms: roomsText.split(',').map((r) => r.trim()).filter(Boolean),
        }),
      });
      onFeedback('Pengaturan tahun ajaran, ruangan, dan kriteria penilaian berhasil disimpan.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    }
  }

  function startEditAnnouncement(ann: AnnouncementItem) {
    setEditingAnnId(ann.id);
    setAnnTitle(ann.title);
    setAnnContent(ann.content);
    setAnnTarget(ann.targetRole);
    setAnnPublishDate(ann.publishDate ?? ann.createdAt.slice(0, 10));
  }

  async function publishAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    onFeedback(null, null);
    try {
      if (editingAnnId) {
        await apiRequest(`/api/admin/announcements/${editingAnnId}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: annTitle,
            content: annContent,
            targetRole: annTarget,
            publishDate: annPublishDate,
          }),
        });
        setEditingAnnId(null);
        onFeedback('Pengumuman berhasil diperbarui.', null);
      } else {
        await apiRequest('/api/admin/announcements', {
          method: 'POST',
          body: JSON.stringify({
            title: annTitle,
            content: annContent,
            targetRole: annTarget,
            publishDate: annPublishDate,
          }),
        });
        onFeedback('Pengumuman berhasil diterbitkan dan dikirim sebagai notifikasi.', null);
      }
      setAnnTitle('');
      setAnnContent('');
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan pengumuman.');
    }
  }

  async function deleteAnnouncement(id: string) {
    onFeedback(null, null);
    try {
      await apiRequest(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      if (editingAnnId === id) {
        setEditingAnnId(null);
        setAnnTitle('');
        setAnnContent('');
      }
      onFeedback('Pengumuman berhasil dihapus.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus pengumuman.');
    }
  }

  async function handleBackup() {
    onFeedback(null, null);
    try {
      const backup = await apiRequest('/api/admin/backup');
      downloadJsonFile(`eduplan-mpi-backup-${new Date().toISOString().slice(0, 10)}.json`, backup);
      onFeedback('File backup akademik berhasil diunduh.', null);
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal membuat backup.');
    }
  }

  async function handleRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    onFeedback(null, null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { data?: unknown };
      await apiRequest('/api/admin/restore', {
        method: 'POST',
        body: JSON.stringify({ data: parsed.data ?? parsed }),
      });
      onFeedback('Pemulihan data dari file backup berhasil.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'File backup tidak valid atau gagal dipulihkan.');
    }
    e.target.value = '';
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={saveAcademicSettings} className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#3B82F6]" />
            <h2 className="font-display text-lg font-bold text-white">Pengaturan Tahun Ajaran, KKM & Ruangan</h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Nama Sekolah / Institusi</label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Tahun Ajaran</label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Semester</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
                className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A1A1AA] mb-1">Nilai KKM</label>
              <input
                type="number"
                min={50}
                max={95}
                value={kkm}
                onChange={(e) => setKkm(Number(e.target.value))}
                className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono text-white min-h-[42px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1">
              Daftar Ruangan (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={roomsText}
              onChange={(e) => setRoomsText(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-white/85 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={requireApproval}
              onChange={(e) => setRequireApproval(e.target.checked)}
              className="w-4 h-4 accent-[#EC4899]"
            />
            <span>Wajibkan persetujuan Admin untuk pendaftar akun baru (opsional)</span>
          </label>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-sm font-semibold text-white min-h-[42px]"
          >
            Simpan Pengaturan Akademik
          </button>
        </form>

        {/* Pengumuman CRUD & Backup/Restore */}
        <div className="space-y-6">
          <form onSubmit={publishAnnouncement} className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-white">
                {editingAnnId ? 'Edit Pengumuman' : 'Pengelolaan Pengumuman'}
              </h2>
              {editingAnnId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAnnId(null);
                    setAnnTitle('');
                    setAnnContent('');
                  }}
                  className="text-xs text-[#EC4899]"
                >
                  Batal Edit
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Judul pengumuman sekolah..."
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
            />
            <textarea
              required
              rows={2}
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              placeholder="Isi pengumuman..."
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
              <select
                value={annTarget}
                onChange={(e) => setAnnTarget(e.target.value as 'all' | 'guru' | 'siswa')}
                className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
              >
                <option value="all">Semua Pengguna</option>
                <option value="guru">Khusus Guru</option>
                <option value="siswa">Khusus Siswa</option>
              </select>
              <input
                type="date"
                value={annPublishDate}
                onChange={(e) => setAnnPublishDate(e.target.value)}
                className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm font-mono text-white min-h-[40px]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] text-sm font-semibold text-white min-h-[40px]"
              >
                <Plus className="w-4 h-4" />
                <span>{editingAnnId ? 'Simpan' : 'Terbitkan'}</span>
              </button>
            </div>

            {workspace.announcements.length > 0 && (
              <div className="pt-3 border-t border-white/10 space-y-2 max-h-44 overflow-y-auto">
                {workspace.announcements.map((ann) => (
                  <div key={ann.id} className="p-2.5 rounded-lg bg-[#0B0B0F] border border-white/10 flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{ann.title}</div>
                      <div className="text-[#A1A1AA]">
                        Target: {ann.targetRole} · {ann.publishDate ?? ann.createdAt.slice(0, 10)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditAnnouncement(ann)}
                        className="text-[#3B82F6] hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteAnnouncement(ann.id)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </form>

          <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-3">
            <h3 className="font-display text-base font-bold text-white">Backup & Pemulihan Data Backend</h3>
            <p className="text-xs text-[#A1A1AA]">
              Unduh cadangan JSON terstruktur seluruh data akademik atau pulihkan dari file backup resmi.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleBackup()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] text-xs font-semibold text-white min-h-[40px]"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Backup JSON</span>
              </button>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B0B0F] border border-white/15 hover:border-[#EC4899] text-xs font-semibold text-white cursor-pointer min-h-[40px]">
                <Upload className="w-4 h-4 text-[#EC4899]" />
                <span>Pulihkan Backup</span>
                <input type="file" accept=".json,application/json" onChange={handleRestoreFile} className="hidden" />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Pusat Aktivitas Pengguna, Login/Logout & Log Sistem */}
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Pusat Aktivitas & Riwayat Login / Logout Pengguna
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Audit log aktivitas Admin, Guru, dan Siswa secara real-time di server.
          </p>
        </div>
        <div className="overflow-x-auto max-h-80 border-t border-white/10">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                <th className="py-2.5 pr-4">Waktu</th>
                <th className="py-2.5 px-4">Pengguna</th>
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Aksi</th>
                <th className="py-2.5 pl-4">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {workspace.activityLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 font-mono text-xs text-[#A1A1AA] whitespace-nowrap tabular-nums">
                    {new Date(log.timestamp).toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-white">{log.actorEmail}</td>
                  <td className="py-2.5 px-4 capitalize text-[#3B82F6]">{log.actorRole}</td>
                  <td className="py-2.5 px-4 font-semibold text-white">{log.action}</td>
                  <td className="py-2.5 pl-4 text-xs text-[#A1A1AA]">{log.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AccountSecurityPanel user={user} onUserUpdated={onUserUpdated} />
    </div>
  );
}
