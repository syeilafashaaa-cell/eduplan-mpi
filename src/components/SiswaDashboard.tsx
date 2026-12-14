import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Download,
  FileText,
  History,
  LayoutDashboard,
  School,
  Send,
  Settings,
  User,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { downloadServerFile } from '../lib/exportUtils';
import type { SafeUser, SiswaWorkspace, StudentModuleView } from '../types/eduplan';
import AccountSecurityPanel from './AccountSecurityPanel';
import {
  SiswaCalendarView,
  SiswaMaterialsAndModulesView,
  SiswaSubmitTaskForm,
  SiswaTasksView,
} from './siswa/SiswaStudyViews';
import DashboardShell from './ui/DashboardShell';
import type { SidebarNavItem } from './ui/DashboardShell';
import { DualRatioCard } from './ui/MiniCharts';
import PersonalHeroBanner from './ui/PersonalHeroBanner';
import WeeklyScheduleView from './ui/WeeklyScheduleView';

interface SiswaDashboardProps {
  user: SafeUser;
  onUserUpdated: (user: SafeUser) => void;
  onLogout: () => void;
}

const SISWA_TITLES: Record<string, string> = {
  dashboard: 'Dashboard Siswa',
  profile: 'Profil Siswa',
  schedule: 'Jadwal Pelajaran',
  subjects: 'Mata Pelajaran',
  materials: 'Materi Pembelajaran',
  tasks: 'Daftar Tugas',
  submit_task: 'Pengumpulan Tugas',
  history: 'Riwayat Pengumpulan',
  grades: 'Nilai Saya',
  attendance: 'Absensi Saya',
  calendar: 'Kalender Akademik',
  settings: 'Pengaturan Akun',
};

const DAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export default function SiswaDashboard({ user, onUserUpdated, onLogout }: SiswaDashboardProps) {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [workspace, setWorkspace] = useState<SiswaWorkspace | null>(null);
  const [modules, setModules] = useState<StudentModuleView[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [attendanceFilterDate, setAttendanceFilterDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [ws, modRes] = await Promise.all([
        apiRequest<SiswaWorkspace>('/api/siswa/workspace'),
        apiRequest<{ modules: StudentModuleView[] }>('/api/siswa/modules'),
      ]);
      setWorkspace(ws);
      setModules(modRes.modules);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Gagal memuat ruang belajar Siswa.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  function handleFeedback(ok: string | null, err: string | null) {
    setOkMsg(ok);
    setErrMsg(err);
  }

  const navItems: SidebarNavItem[] = [
    { id: 'dashboard', label: 'Dashboard Siswa', icon: LayoutDashboard },
    { id: 'profile', label: 'Profil Siswa', icon: User },
    { id: 'schedule', label: 'Jadwal Pelajaran', icon: CalendarClock },
    { id: 'subjects', label: 'Mata Pelajaran', icon: BookOpen },
    { id: 'materials', label: 'Materi Pembelajaran', icon: FileText },
    {
      id: 'tasks',
      label: 'Daftar Tugas',
      icon: ClipboardList,
      badgeCount: workspace?.stats.pendingCount ?? 0,
    },
    { id: 'submit_task', label: 'Pengumpulan Tugas', icon: Send },
    { id: 'history', label: 'Riwayat Pengumpulan', icon: History },
    { id: 'grades', label: 'Nilai Saya', icon: Award },
    { id: 'attendance', label: 'Absensi Saya', icon: ClipboardCheck },
    { id: 'calendar', label: 'Kalender Akademik', icon: Calendar },
    { id: 'settings', label: 'Pengaturan Akun', icon: Settings },
  ];

  const todayName = DAY_NAMES_ID[new Date().getDay()] ?? 'Senin';

  return (
    <DashboardShell
      user={user}
      roleTitle={workspace?.studentClass ? `Siswa · ${workspace.studentClass.name}` : 'Portal Siswa'}
      accentColor="pink"
      appConfig={workspace?.appConfig}
      navItems={navItems}
      activeMenu={activeMenu}
      onSelectMenu={(id) => {
        handleFeedback(null, null);
        setActiveMenu(id);
      }}
      onLogout={onLogout}
      pageTitle={SISWA_TITLES[activeMenu] ?? 'Dashboard Siswa'}
      pageSubtitle={`${workspace?.appConfig?.shortBrand || 'EduPlan MPI'} · Ruang Belajar Digital`}
    >
      {errMsg && (
        <div className="p-3.5 rounded-lg bg-red-500/15 border border-red-500/35 text-red-200 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{errMsg}</span>
        </div>
      )}
      {okMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-sm flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>{okMsg}</span>
        </div>
      )}

      {loading && !workspace ? (
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-8 text-sm text-[#A1A1AA]">
          Memuat ruang belajar Siswa...
        </div>
      ) : workspace ? (
        <>
          {/* 1. DASHBOARD SISWA */}
          {activeMenu === 'dashboard' && (() => {
            const todaySlots = workspace.schedules.filter((s) => s.day === todayName);
            const gradedSubs = workspace.mySubmissions
              .filter((s) => s.score !== null && s.gradedAt)
              .slice()
              .sort((a, b) => (b.gradedAt ?? '').localeCompare(a.gradedAt ?? ''));
            const latestGrade = gradedSubs[0]?.score ?? workspace.stats.averageScore;

            const kpis = [
              {
                label: 'Kelas',
                val: workspace.studentClass?.name ?? '-',
                color: 'text-[#3B82F6]',
                border: 'hover:border-[#3B82F6]/60',
                iconColor: 'text-[#3B82F6]',
                Icon: School,
                to: 'profile',
              },
              {
                label: 'Mata Pelajaran',
                val: workspace.stats.subjectsCount,
                color: 'text-[#8B5CF6]',
                border: 'hover:border-[#8B5CF6]/60',
                iconColor: 'text-[#8B5CF6]',
                Icon: BookOpen,
                to: 'subjects',
              },
              {
                label: 'Jadwal Hari Ini',
                val: todaySlots.length,
                color: 'text-[#14B8A6]',
                border: 'hover:border-[#14B8A6]/60',
                iconColor: 'text-[#14B8A6]',
                Icon: CalendarDays,
                to: 'schedule',
              },
              {
                label: 'Tugas Aktif',
                val: workspace.stats.totalTasksCount,
                color: 'text-[#3B82F6]',
                border: 'hover:border-[#3B82F6]/60',
                iconColor: 'text-[#3B82F6]',
                Icon: ClipboardList,
                to: 'tasks',
              },
              {
                label: 'Sudah Kumpul',
                val: workspace.stats.submittedCount,
                color: 'text-[#22C55E]',
                border: 'hover:border-[#22C55E]/60',
                iconColor: 'text-[#22C55E]',
                Icon: CheckCircle2,
                to: 'history',
              },
              {
                label: 'Belum Kumpul',
                val: workspace.stats.pendingCount,
                color: 'text-[#F59E0B]',
                border: 'hover:border-[#F59E0B]/60',
                iconColor: 'text-[#F59E0B]',
                Icon: Clock,
                to: 'tasks',
              },
              {
                label: 'Nilai Terbaru',
                val: latestGrade !== null && latestGrade !== undefined ? latestGrade : '—',
                color: 'text-[#EC4899]',
                border: 'hover:border-[#EC4899]/60',
                iconColor: 'text-[#EC4899]',
                Icon: Award,
                to: 'grades',
              },
              {
                label: 'Kehadiran',
                val: `${workspace.stats.attendanceRate}%`,
                color: 'text-[#22C55E]',
                border: 'hover:border-[#22C55E]/60',
                iconColor: 'text-[#22C55E]',
                Icon: ClipboardCheck,
                to: 'attendance',
              },
            ];

            return (
              <div className="space-y-6">
                <PersonalHeroBanner
                  user={user}
                  appConfig={workspace.appConfig}
                  academicSummary={`${workspace.studentClass?.name ?? 'Siswa'} · ${workspace.settings.academicYear} (${workspace.settings.semester})`}
                  latestActivity={workspace.activityLogs?.[0] ?? null}
                  onOpenProfile={() => setActiveMenu('settings')}
                  primaryActionLabel="Lihat Tugas"
                  onPrimaryAction={() => setActiveMenu('tasks')}
                />

                <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5">
                  {kpis.map((kpi) => {
                    const KpiIcon = kpi.Icon;
                    return (
                      <button
                        key={kpi.label}
                        type="button"
                        onClick={() => setActiveMenu(kpi.to)}
                        className={`text-left bg-[#20202B] border border-white/10 ${kpi.border} rounded-xl p-4 card-interactive`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs text-[#A1A1AA] truncate">{kpi.label}</span>
                          <KpiIcon className={`w-4 h-4 shrink-0 ${kpi.iconColor}`} />
                        </div>
                        <div className={`text-xl sm:text-2xl font-display font-bold tabular-nums mt-1.5 truncate ${kpi.color}`}>
                          {kpi.val}
                        </div>
                      </button>
                    );
                  })}
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <DualRatioCard
                    title="Progres Pengerjaan Tugas"
                    subtitle={`Rata-rata nilai saat ini: ${workspace.stats.averageScore ?? '—'} · KKM ${workspace.settings.passingGradeKkm}`}
                    leftLabel="Sudah Dikumpulkan"
                    leftValue={workspace.stats.submittedCount}
                    rightLabel="Belum Dikumpulkan"
                    rightValue={workspace.stats.pendingCount}
                    leftColor="green"
                    rightColor="orange"
                  />
                  <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-white">Ringkasan Belajar Kelas</h3>
                      <span className="text-xs font-mono text-[#8B5CF6]">
                        {workspace.studentClass?.roomName ?? 'Ruang Belajar'}
                      </span>
                    </div>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed">
                      Wali Kelas: <strong className="text-white">{workspace.homeroomTeacher?.name ?? 'Tim Pendidik'}</strong> ·
                      Tersedia <strong className="text-[#14B8A6]">{workspace.materials.length} materi</strong> dokumen dan{' '}
                      <strong className="text-[#EC4899]">{modules.length} modul interaktif MPI</strong> untuk dipelajari.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveMenu('materials')}
                        className="px-3.5 py-2 rounded-lg bg-[#14B8A6] hover:bg-[#0D9488] text-xs font-semibold text-white"
                      >
                        Buka Materi & MPI
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveMenu('calendar')}
                        className="px-3.5 py-2 rounded-lg bg-[#0B0B0F] border border-white/15 hover:border-[#8B5CF6] text-xs font-semibold text-white"
                      >
                        Kalender Akademik
                      </button>
                    </div>
                  </div>
                </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Pengingat Tugas Belum Dikumpulkan */}
                <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#EC4899]" />
                      <span>Pengingat Tugas</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('tasks')}
                      className="text-xs text-[#3B82F6] hover:underline"
                    >
                      Lihat Semua
                    </button>
                  </div>
                  {(() => {
                    const pendingList = workspace.assignments.filter(
                      (a) => !workspace.mySubmissions.some((s) => s.assignmentId === a.id)
                    );
                    if (pendingList.length === 0) {
                      return <p className="text-xs text-emerald-400">Semua tugas kelas sudah Anda kumpulkan.</p>;
                    }
                    return (
                      <div className="space-y-2.5">
                        {pendingList.slice(0, 4).map((asg) => (
                          <div key={asg.id} className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10 space-y-1.5">
                            <div className="text-xs text-[#3B82F6]">
                              {workspace.subjects.find((s) => s.id === asg.subjectId)?.name}
                            </div>
                            <div className="text-sm font-semibold text-white">{asg.title}</div>
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-mono text-[#EC4899]">Batas: {asg.dueDate}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTaskId(asg.id);
                                  setActiveMenu('submit_task');
                                }}
                                className="text-[#3B82F6] hover:underline font-medium"
                              >
                                Kumpulkan
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* Jadwal Pelajaran Hari Ini / Minggu Ini */}
                <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-white">
                      Jadwal ({todayName})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('schedule')}
                      className="text-xs text-[#3B82F6] hover:underline"
                    >
                      Jadwal Lengkap
                    </button>
                  </div>
                  {(() => {
                    const todaySlots = workspace.schedules.filter((s) => s.day === todayName);
                    const displaySlots = todaySlots.length > 0 ? todaySlots : workspace.schedules.slice(0, 4);
                    if (displaySlots.length === 0) {
                      return <p className="text-xs text-[#A1A1AA]">Belum ada jadwal pelajaran.</p>;
                    }
                    return (
                      <div className="space-y-2">
                        {todaySlots.length === 0 && (
                          <div className="text-[11px] text-[#A1A1AA]">
                            Tidak ada kelas hari {todayName}. Berikut ringkasan jadwal terdekat:
                          </div>
                        )}
                        {displaySlots.map((slot) => (
                          <div key={slot.id} className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10">
                            <div className="flex justify-between text-xs">
                              <span className="font-mono text-[#EC4899] tabular-nums">
                                {slot.day} · {slot.startTime}–{slot.endTime}
                              </span>
                              <span className="text-[#A1A1AA]">{slot.room}</span>
                            </div>
                            <div className="text-sm font-semibold text-white mt-0.5">
                              {workspace.subjects.find((s) => s.id === slot.subjectId)?.name ?? 'Pelajaran'}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* Pengumuman Terbaru */}
                <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
                  <h3 className="font-display text-base font-bold text-white">Pengumuman Akademik</h3>
                  {workspace.announcements.length === 0 ? (
                    <p className="text-xs text-[#A1A1AA]">Belum ada pengumuman terbaru.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {workspace.announcements.slice(0, 4).map((ann) => (
                        <div key={ann.id} className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10">
                          <div className="text-sm font-semibold text-white">{ann.title}</div>
                          <p className="text-xs text-[#A1A1AA] mt-1">{ann.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            );
          })()}

          {/* 2. PROFIL SISWA */}
          {activeMenu === 'profile' && (
            <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4 max-w-2xl">
              <h2 className="font-display text-lg font-bold text-white">Profil Peserta Didik</h2>
              <div className="space-y-3 text-sm border-t border-white/10 pt-4">
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">Nama Lengkap</span>
                  <span className="font-semibold text-white">{workspace.student.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">Email Akun</span>
                  <span className="font-mono text-white">{workspace.student.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">NIS (Simulasi)</span>
                  <span className="font-mono text-[#3B82F6]">{workspace.student.nisSimulasi}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">Kelas</span>
                  <span className="font-semibold text-white">
                    {workspace.studentClass?.name ?? '-'} ({workspace.studentClass?.roomName ?? '-'})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">Wali Kelas</span>
                  <span className="text-white">{workspace.homeroomTeacher?.name ?? '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">Tahun Ajaran / Semester</span>
                  <span className="text-white">
                    {workspace.settings.academicYear} · Semester {workspace.settings.semester}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 3. JADWAL PELAJARAN */}
          {activeMenu === 'schedule' && (
            <WeeklyScheduleView
              schedules={workspace.schedules}
              subjects={workspace.subjects}
              teachers={workspace.teachers}
              classes={workspace.studentClass ? [workspace.studentClass] : []}
            />
          )}

          {/* 4. MATA PELAJARAN */}
          {activeMenu === 'subjects' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {workspace.subjects.map((subj) => {
                const teacher = workspace.teachers.find((t) => t.id === subj.teacherId);
                const matCount = workspace.materials.filter((m) => m.subjectId === subj.id).length;
                const taskCount = workspace.assignments.filter((a) => a.subjectId === subj.id).length;
                return (
                  <div key={subj.id} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-2.5">
                    <div className="font-mono text-xs text-[#3B82F6]">{subj.code}</div>
                    <h3 className="font-display text-base font-bold text-white">{subj.name}</h3>
                    <div className="text-xs text-[#A1A1AA]">Guru: {teacher?.name ?? 'Tim Pengajar'}</div>
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-[#A1A1AA]">
                      <span>{matCount} materi</span>
                      <span>{taskCount} tugas</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 5. MATERI PEMBELAJARAN + MODUL INTERAKTIF MPI */}
          {activeMenu === 'materials' && (
            <SiswaMaterialsAndModulesView
              workspace={workspace}
              modules={modules}
              onReloadModules={loadWorkspace}
              onFeedback={handleFeedback}
            />
          )}

          {/* 6. DAFTAR TUGAS */}
          {activeMenu === 'tasks' && (
            <SiswaTasksView
              workspace={workspace}
              onSelectForSubmission={(asg) => {
                setSelectedTaskId(asg.id);
                setActiveMenu('submit_task');
              }}
            />
          )}

          {/* 7. PENGUMPULAN TUGAS */}
          {activeMenu === 'submit_task' && (
            <SiswaSubmitTaskForm
              workspace={workspace}
              initialAssignmentId={selectedTaskId}
              onSubmitted={async () => {
                await loadWorkspace();
                setActiveMenu('history');
              }}
              onFeedback={handleFeedback}
            />
          )}

          {/* 8. RIWAYAT PENGUMPULAN */}
          {activeMenu === 'history' && (
            <div className="bg-[#20202B] border border-white/10 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                    <th className="py-3 px-4">Judul Tugas</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    <th className="py-3 px-4">Tanggal Kumpul</th>
                    <th className="py-3 px-4">Lampiran Jawaban</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Nilai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {workspace.mySubmissions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#A1A1AA]">
                        Anda belum mengumpulkan tugas apa pun.
                      </td>
                    </tr>
                  ) : (
                    workspace.mySubmissions.map((sub) => {
                      const asg = workspace.assignments.find((a) => a.id === sub.assignmentId);
                      const subj = workspace.subjects.find((s) => s.id === asg?.subjectId);
                      return (
                        <tr key={sub.id}>
                          <td className="py-3 px-4 font-medium text-white">{asg?.title ?? '-'}</td>
                          <td className="py-3 px-4 text-xs text-[#3B82F6]">{subj?.name ?? '-'}</td>
                          <td className="py-3 px-4 font-mono text-xs text-[#A1A1AA] tabular-nums">
                            {new Date(sub.submittedAt).toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 px-4">
                            {sub.fileId ? (
                              <button
                                type="button"
                                onClick={() => void downloadServerFile(sub.fileId!)}
                                className="inline-flex items-center gap-1 text-xs text-[#3B82F6] hover:underline"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{sub.fileName}</span>
                              </button>
                            ) : (
                              <span className="text-xs text-[#A1A1AA]">Teks Jawaban</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs capitalize">
                            {sub.status === 'graded'
                              ? 'Sudah Dinilai'
                              : sub.status === 'late'
                                ? 'Terlambat'
                                : 'Menunggu Nilai'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-white">
                            {sub.score !== null ? `${sub.score}/100` : '—'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 9. NILAI SAYA (STRICTLY READ-ONLY) */}
          {activeMenu === 'grades' && (
            <div className="space-y-5">
              <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">Daftar Nilai Akademik Saya</h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Nilai hanya dapat dilihat (read-only) dan hanya menampilkan hasil penilaian resmi Guru Anda.
                  </p>
                </div>
                <div className="text-sm font-mono text-white">
                  Rata-rata:{' '}
                  <span className="font-bold text-[#3B82F6]">
                    {workspace.stats.averageScore !== null ? workspace.stats.averageScore : '—'}
                  </span>{' '}
                  · KKM: {workspace.settings.passingGradeKkm}
                </div>
              </div>

              <div className="bg-[#20202B] border border-white/10 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                      <th className="py-3 px-4">Mata Pelajaran</th>
                      <th className="py-3 px-4">Tugas</th>
                      <th className="py-3 px-4">Komentar & Umpan Balik Guru</th>
                      <th className="py-3 px-4">Status KKM</th>
                      <th className="py-3 px-4 text-right">Nilai</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {workspace.mySubmissions.filter((s) => s.score !== null).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-[#A1A1AA]">
                          Belum ada nilai tugas yang dipublikasikan oleh Guru.
                        </td>
                      </tr>
                    ) : (
                      workspace.mySubmissions
                        .filter((s) => s.score !== null)
                        .map((sub) => {
                          const asg = workspace.assignments.find((a) => a.id === sub.assignmentId);
                          const subj = workspace.subjects.find((s) => s.id === asg?.subjectId);
                          const passed = (sub.score ?? 0) >= workspace.settings.passingGradeKkm;
                          return (
                            <tr key={sub.id}>
                              <td className="py-3 px-4 text-xs text-[#3B82F6] font-medium">{subj?.name ?? '-'}</td>
                              <td className="py-3 px-4 font-medium text-white">{asg?.title ?? '-'}</td>
                              <td className="py-3 px-4 text-xs text-white/80">
                                {sub.teacherComment || sub.feedback || 'Tidak ada catatan tambahan.'}
                              </td>
                              <td className="py-3 px-4 text-xs">
                                {passed ? (
                                  <span className="text-emerald-400">
                                    Tuntas {sub.locked ? '(Final)' : ''}
                                  </span>
                                ) : (
                                  <span className="text-amber-400">Perlu Perbaikan</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-lg text-white tabular-nums">
                                {sub.score}
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 10. ABSENSI SAYA */}
          {activeMenu === 'attendance' && (
            <div className="space-y-4">
              <div className="bg-[#20202B] border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-white">Rekap Kehadiran Pribadi</h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Persentase kehadiran Anda:{' '}
                    <span className="font-mono font-bold text-emerald-400">{workspace.stats.attendanceRate}%</span>
                  </p>
                </div>
                <input
                  type="date"
                  value={attendanceFilterDate}
                  onChange={(e) => setAttendanceFilterDate(e.target.value)}
                  className="bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[40px]"
                />
              </div>

              <div className="bg-[#20202B] border border-white/10 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-[#A1A1AA]">
                      <th className="py-3 px-4">Tanggal</th>
                      <th className="py-3 px-4">Mata Pelajaran</th>
                      <th className="py-3 px-4">Status Kehadiran</th>
                      <th className="py-3 px-4">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {workspace.myAttendance
                      .filter((a) => !attendanceFilterDate || a.date === attendanceFilterDate)
                      .map((att) => (
                        <tr key={att.id}>
                          <td className="py-3 px-4 font-mono text-xs text-white tabular-nums">{att.date}</td>
                          <td className="py-3 px-4 text-[#3B82F6]">
                            {workspace.subjects.find((s) => s.id === att.subjectId)?.name ?? '-'}
                          </td>
                          <td className="py-3 px-4 text-xs font-semibold">
                            <span
                              className={
                                att.status === 'Hadir'
                                  ? 'text-emerald-400'
                                  : att.status === 'Alpa'
                                    ? 'text-red-400'
                                    : 'text-amber-400'
                              }
                            >
                              {att.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#A1A1AA]">{att.note || '-'}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 11. KALENDER AKADEMIK */}
          {activeMenu === 'calendar' && <SiswaCalendarView workspace={workspace} />}

          {/* 12. PENGATURAN AKUN */}
          {activeMenu === 'settings' && <AccountSecurityPanel user={user} onUserUpdated={onUserUpdated} />}
        </>
      ) : null}
    </DashboardShell>
  );
}
