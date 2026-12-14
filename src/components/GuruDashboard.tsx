import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Edit3,
  FileBarChart2,
  FilePlus2,
  FileText,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  School,
  Settings,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AssignmentItem, GuruWorkspace, SafeUser } from '../types/eduplan';
import AccountSecurityPanel from './AccountSecurityPanel';
import { GuruAttendanceView, GuruReportAndGradeRecapView, GuruSubmissionsAndGradingView } from './guru/GuruAssessmentViews';
import { GuruMaterialsManager, GuruTaskForm } from './guru/GuruLearningViews';
import GuruMpiModulesPanel from './guru/GuruMpiModulesPanel';
import GuruScheduleManager from './guru/GuruScheduleManager';
import DashboardShell from './ui/DashboardShell';
import type { SidebarNavItem } from './ui/DashboardShell';
import { DualRatioCard } from './ui/MiniCharts';
import PersonalHeroBanner from './ui/PersonalHeroBanner';

interface GuruDashboardProps {
  user: SafeUser;
  onUserUpdated: (user: SafeUser) => void;
  onLogout: () => void;
}

const GURU_TITLES: Record<string, string> = {
  dashboard: 'Dashboard Guru',
  profile: 'Profil Guru',
  schedule: 'Jadwal Mengajar',
  classes: 'Kelas yang Diampu',
  subjects: 'Mata Pelajaran',
  materials: 'Materi Pembelajaran',
  create_task: 'Buat Tugas',
  tasks: 'Daftar Tugas',
  submissions: 'Pengumpulan Tugas',
  grading: 'Penilaian Siswa',
  attendance: 'Absensi Siswa',
  grade_recap: 'Rekapitulasi Nilai',
  reports: 'Laporan Pembelajaran',
  settings: 'Pengaturan Akun',
};

export default function GuruDashboard({ user, onUserUpdated, onLogout }: GuruDashboardProps) {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [materialSubTab, setMaterialSubTab] = useState<'docs' | 'mpi'>('docs');
  const [workspace, setWorkspace] = useState<GuruWorkspace | null>(null);
  const [editingTask, setEditingTask] = useState<AssignmentItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<GuruWorkspace>('/api/guru/workspace');
      setWorkspace(data);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Gagal memuat ruang kerja Guru.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const handleFeedback = useCallback((ok: string | null, err: string | null) => {
    setOkMsg(ok);
    setErrMsg(err);
  }, []);

  async function deleteAssignment(asg: AssignmentItem) {
    handleFeedback(null, null);
    try {
      await apiRequest(`/api/guru/assignments/${asg.id}`, { method: 'DELETE' });
      handleFeedback(`Tugas "${asg.title}" dihapus.`, null);
      await loadWorkspace();
    } catch (err) {
      handleFeedback(null, err instanceof Error ? err.message : 'Gagal menghapus tugas.');
    }
  }

  const navItems: SidebarNavItem[] = [
    { id: 'dashboard', label: 'Dashboard Guru', icon: LayoutDashboard },
    { id: 'profile', label: 'Profil Guru', icon: User },
    { id: 'schedule', label: 'Jadwal Mengajar', icon: CalendarClock },
    { id: 'classes', label: 'Kelas yang Diampu', icon: School },
    { id: 'subjects', label: 'Mata Pelajaran', icon: BookOpen },
    { id: 'materials', label: 'Materi Pembelajaran', icon: FileText },
    { id: 'create_task', label: 'Buat Tugas', icon: FilePlus2 },
    { id: 'tasks', label: 'Daftar Tugas', icon: ClipboardList },
    { id: 'submissions', label: 'Pengumpulan Tugas', icon: Inbox },
    {
      id: 'grading',
      label: 'Penilaian Siswa',
      icon: CheckCircle2,
      badgeCount: workspace?.stats.ungradedCount ?? 0,
    },
    { id: 'attendance', label: 'Absensi Siswa', icon: ClipboardCheck },
    { id: 'grade_recap', label: 'Rekapitulasi Nilai', icon: GraduationCap },
    { id: 'reports', label: 'Laporan Pembelajaran', icon: FileBarChart2 },
    { id: 'settings', label: 'Pengaturan Akun', icon: Settings },
  ];

  const todayIndo = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][new Date().getDay()] ?? 'Senin';

  return (
    <DashboardShell
      user={user}
      roleTitle="Portal Guru"
      accentColor="teal"
      appConfig={workspace?.appConfig}
      navItems={navItems}
      activeMenu={activeMenu}
      onSelectMenu={(id) => {
        handleFeedback(null, null);
        if (id !== 'create_task') setEditingTask(null);
        setActiveMenu(id);
      }}
      onLogout={onLogout}
      pageTitle={GURU_TITLES[activeMenu] ?? 'Dashboard Guru'}
      pageSubtitle={`${workspace?.appConfig?.shortBrand || 'EduPlan MPI'} · Ruang Pengelolaan Pembelajaran`}
    >
      {errMsg && (
        <div className="p-3.5 rounded-lg bg-red-500/15 border border-red-500/35 text-red-200 text-sm flex items-start gap-2.5 no-print">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{errMsg}</span>
        </div>
      )}
      {okMsg && (
        <div className="p-3.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-sm flex items-start gap-2.5 no-print">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>{okMsg}</span>
        </div>
      )}

      {loading && !workspace ? (
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-8 text-sm text-[#A1A1AA]">
          Memuat ruang kerja Guru...
        </div>
      ) : workspace ? (
        <>
          {/* 1. DASHBOARD GURU */}
          {activeMenu === 'dashboard' && (() => {
            const todaySlots = workspace.schedules.filter((s) => s.day === todayIndo);
            const kpis = [
              {
                label: 'Kelas Diajar',
                val: workspace.stats.classesCount,
                color: 'text-[#3B82F6]',
                border: 'hover:border-[#3B82F6]/60',
                iconColor: 'text-[#3B82F6]',
                Icon: School,
                to: 'classes',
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
                label: 'Tugas Dibuat',
                val: workspace.stats.assignmentsCount,
                color: 'text-[#EC4899]',
                border: 'hover:border-[#EC4899]/60',
                iconColor: 'text-[#EC4899]',
                Icon: ClipboardList,
                to: 'tasks',
              },
              {
                label: 'Dikumpulkan',
                val: workspace.stats.submittedCount,
                color: 'text-[#22C55E]',
                border: 'hover:border-[#22C55E]/60',
                iconColor: 'text-[#22C55E]',
                Icon: Inbox,
                to: 'submissions',
              },
              {
                label: 'Belum Diperiksa',
                val: workspace.stats.ungradedCount,
                color: 'text-[#F59E0B]',
                border: 'hover:border-[#F59E0B]/60',
                iconColor: 'text-[#F59E0B]',
                Icon: CheckCircle2,
                to: 'grading',
              },
              {
                label: 'Total Siswa',
                val: workspace.stats.studentsCount,
                color: 'text-[#3B82F6]',
                border: 'hover:border-[#3B82F6]/60',
                iconColor: 'text-[#3B82F6]',
                Icon: Users,
                to: 'classes',
              },
            ];

            return (
              <div className="space-y-6">
                <PersonalHeroBanner
                  user={user}
                  appConfig={workspace.appConfig}
                  academicSummary={`${workspace.settings.academicYear} · Semester ${workspace.settings.semester}`}
                  latestActivity={workspace.activityLogs?.[0] ?? null}
                  onOpenProfile={() => setActiveMenu('settings')}
                  primaryActionLabel="Buat Tugas Baru"
                  onPrimaryAction={() => setActiveMenu('create_task')}
                />

                <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5">
                  {kpis.map((kpi) => {
                    const KpiIcon = kpi.Icon;
                    return (
                      <button
                        key={kpi.label}
                        type="button"
                        onClick={() => setActiveMenu(kpi.to)}
                        className={`text-left bg-[#20202B] border border-white/10 ${kpi.border} rounded-xl p-4 card-interactive`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-[#A1A1AA] truncate">{kpi.label}</span>
                          <KpiIcon className={`w-4 h-4 shrink-0 ${kpi.iconColor}`} />
                        </div>
                        <div className={`text-2xl font-display font-bold tabular-nums mt-1.5 ${kpi.color}`}>
                          {kpi.val}
                        </div>
                      </button>
                    );
                  })}
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <DualRatioCard
                    title="Status Pemeriksaan Tugas"
                    subtitle="Proporsi pengumpulan yang sudah dinilai vs belum diperiksa"
                    leftLabel="Sudah Dinilai"
                    leftValue={workspace.stats.submittedCount - workspace.stats.ungradedCount}
                    rightLabel="Belum Diperiksa"
                    rightValue={workspace.stats.ungradedCount}
                    leftColor="green"
                    rightColor="orange"
                  />

                  <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                        <CalendarClock className="w-4 h-4 text-[#14B8A6]" />
                        <span>Jadwal Mengajar ({todayIndo})</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveMenu('schedule')}
                        className="text-xs text-[#14B8A6] hover:underline font-medium"
                      >
                        Kelola Jadwal
                      </button>
                    </div>
                    {todaySlots.length === 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs text-[#A1A1AA]">
                          Tidak ada sesi mengajar terjadwal hari {todayIndo}.
                        </p>
                        {workspace.schedules.slice(0, 2).map((slot) => (
                          <div key={slot.id} className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10 text-xs">
                            <div className="flex justify-between font-mono text-[#14B8A6]">
                              <span>
                                {slot.day} · {slot.startTime}–{slot.endTime}
                              </span>
                              <span className="text-[#A1A1AA]">{slot.room}</span>
                            </div>
                            <div className="text-sm font-semibold text-white mt-0.5">
                              {workspace.allSubjects.find((s) => s.id === slot.subjectId)?.name ?? 'Mapel'} ·{' '}
                              {workspace.allClasses.find((c) => c.id === slot.classId)?.name ?? 'Kelas'}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {todaySlots.map((slot) => (
                          <div key={slot.id} className="p-3 rounded-lg bg-[#0B0B0F] border border-[#14B8A6]/30">
                            <div className="flex justify-between text-xs font-mono">
                              <span className="text-[#14B8A6] font-semibold tabular-nums">
                                {slot.startTime} – {slot.endTime}
                              </span>
                              <span className="text-[#A1A1AA]">{slot.room}</span>
                            </div>
                            <div className="text-sm font-semibold text-white mt-0.5">
                              {workspace.allSubjects.find((s) => s.id === slot.subjectId)?.name ?? 'Mapel'}
                            </div>
                            <div className="text-xs text-[#A1A1AA]">
                              {workspace.allClasses.find((c) => c.id === slot.classId)?.name ?? 'Kelas'}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
                    <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#EC4899]" />
                      <span>Pengumuman & Aktivitas</span>
                    </h3>
                    {workspace.announcements.length === 0 ? (
                      <p className="text-xs text-[#A1A1AA]">Tidak ada pengumuman terbaru.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {workspace.announcements.slice(0, 2).map((ann) => (
                          <div key={ann.id} className="p-3 rounded-lg bg-[#0B0B0F] border border-white/10">
                            <div className="text-sm font-semibold text-white">{ann.title}</div>
                            <p className="text-xs text-[#A1A1AA] mt-1">{ann.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    {workspace.activityLogs && workspace.activityLogs.length > 0 && (
                      <div className="pt-2 border-t border-white/10 space-y-1.5">
                        <div className="text-[11px] font-semibold text-[#8B5CF6]">Aktivitas Terbaru Anda</div>
                        {workspace.activityLogs.slice(0, 2).map((log) => (
                          <div key={log.id} className="text-xs text-[#A1A1AA] flex justify-between gap-2">
                            <span className="truncate text-white/80">{log.detail}</span>
                            <span className="font-mono text-[11px] shrink-0 tabular-nums">
                              {new Date(log.timestamp).toLocaleDateString('id-ID')}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 2. PROFIL GURU */}
          {activeMenu === 'profile' && (
            <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4 max-w-2xl">
              <h2 className="font-display text-lg font-bold text-white">Profil Pendidik</h2>
              <div className="space-y-3 text-sm border-t border-white/10 pt-4">
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">Nama Lengkap</span>
                  <span className="font-semibold text-white">{workspace.teacher.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">Email</span>
                  <span className="font-mono text-white">{workspace.teacher.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">ID Pendidik (Simulasi)</span>
                  <span className="font-mono text-[#3B82F6]">{workspace.teacher.nipSimulasi}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">Mata Pelajaran Diampu</span>
                  <span className="text-white text-right">
                    {workspace.mySubjects.map((s) => s.name).join(', ') || 'Semua Mapel Tersedia'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A1A1AA]">Kelas Diajar</span>
                  <span className="text-white text-right">
                    {workspace.myClasses.map((c) => c.name).join(', ')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 3. JADWAL MENGAJAR (CRUD KHUSUS GURU) */}
          {activeMenu === 'schedule' && (
            <GuruScheduleManager
              workspace={workspace}
              onReload={loadWorkspace}
              onFeedback={handleFeedback}
            />
          )}

          {/* 4. KELAS YANG DIAMPU */}
          {activeMenu === 'classes' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(workspace.myClasses.length > 0 ? workspace.myClasses : workspace.allClasses).map((cls) => {
                const studentsInCls = workspace.myStudents.filter((s) => s.classId === cls.id);
                return (
                  <div key={cls.id} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-display text-lg font-bold text-white">{cls.name}</h3>
                        <div className="text-xs text-[#A1A1AA]">{cls.roomName}</div>
                      </div>
                      <span className="font-mono text-sm font-bold text-[#3B82F6] tabular-nums">
                        {studentsInCls.length} siswa
                      </span>
                    </div>
                    <div className="border-t border-white/10 pt-3 space-y-1.5">
                      {studentsInCls.length === 0 ? (
                        <p className="text-xs text-[#A1A1AA]">Belum ada siswa pada kelas ini.</p>
                      ) : (
                        studentsInCls.map((stu) => (
                          <div key={stu.id} className="flex justify-between text-xs p-2 rounded bg-[#0B0B0F]">
                            <span className="text-white">{stu.name}</span>
                            <span className="font-mono text-[#A1A1AA]">{stu.nisSimulasi}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 5. MATA PELAJARAN */}
          {activeMenu === 'subjects' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(workspace.mySubjects.length > 0 ? workspace.mySubjects : workspace.allSubjects).map((subj) => (
                <div key={subj.id} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-2">
                  <div className="font-mono text-xs text-[#3B82F6]">{subj.code}</div>
                  <h3 className="font-display text-base font-bold text-white">{subj.name}</h3>
                  <div className="text-xs text-[#A1A1AA] pt-2 border-t border-white/10">
                    Materi Anda:{' '}
                    <span className="text-white font-mono">
                      {workspace.materials.filter((m) => m.subjectId === subj.id).length}
                    </span>{' '}
                    · Tugas Anda:{' '}
                    <span className="text-white font-mono">
                      {workspace.assignments.filter((a) => a.subjectId === subj.id).length}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 6. MATERI PEMBELAJARAN */}
          {activeMenu === 'materials' && (
            <div className="space-y-5">
              <div className="inline-flex p-1 rounded-lg bg-[#20202B] border border-white/10">
                <button
                  type="button"
                  onClick={() => setMaterialSubTab('docs')}
                  className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
                    materialSubTab === 'docs' ? 'bg-[#3B82F6] text-white' : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  Materi Dokumen (PDF / Word / PPT)
                </button>
                <button
                  type="button"
                  onClick={() => setMaterialSubTab('mpi')}
                  className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors ${
                    materialSubTab === 'mpi' ? 'bg-[#EC4899] text-white' : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  Modul Interaktif MPI & Kuis
                </button>
              </div>
              {materialSubTab === 'docs' ? (
                <GuruMaterialsManager
                  workspace={workspace}
                  onReload={loadWorkspace}
                  onFeedback={handleFeedback}
                />
              ) : (
                <GuruMpiModulesPanel onFeedback={handleFeedback} />
              )}
            </div>
          )}

          {/* 7. BUAT TUGAS */}
          {activeMenu === 'create_task' && (
            <GuruTaskForm
              workspace={workspace}
              editingTask={editingTask}
              onDone={() => {
                setEditingTask(null);
                setActiveMenu('tasks');
              }}
              onReload={loadWorkspace}
              onFeedback={handleFeedback}
            />
          )}

          {/* 8. DAFTAR TUGAS */}
          {activeMenu === 'tasks' && (
            <div className="space-y-4">
              {workspace.assignments.length === 0 ? (
                <div className="bg-[#20202B] border border-white/10 rounded-xl p-8 text-center space-y-3">
                  <p className="text-sm text-[#A1A1AA]">Anda belum membuat tugas pembelajaran.</p>
                  <button
                    type="button"
                    onClick={() => setActiveMenu('create_task')}
                    className="px-4 py-2 rounded-lg bg-[#3B82F6] text-xs font-semibold text-white"
                  >
                    Buat Tugas Pertama
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {workspace.assignments.map((asg) => {
                    const submCount = workspace.submissions.filter((s) => s.assignmentId === asg.id).length;
                    return (
                      <article key={asg.id} className="bg-[#20202B] border border-white/10 rounded-xl p-5 space-y-3">
                        <div className="text-xs text-[#3B82F6]">
                          {workspace.allSubjects.find((s) => s.id === asg.subjectId)?.name} ·{' '}
                          {workspace.allClasses.find((c) => c.id === asg.classId)?.name}
                        </div>
                        <h3 className="font-display text-base font-bold text-white">{asg.title}</h3>
                        <p className="text-xs text-[#A1A1AA] line-clamp-2">{asg.description}</p>
                        <div className="text-xs text-[#A1A1AA] font-mono tabular-nums">
                          Batas: <span className="text-[#EC4899]">{asg.dueDate}</span> · Terkumpul: {submCount}
                        </div>
                        <div className="flex items-center gap-2 pt-3 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTask(asg);
                              setActiveMenu('create_task');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-white/15 text-xs text-white"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveMenu('grading')}
                            className="px-3 py-1.5 rounded-md bg-[#3B82F6] text-xs font-semibold text-white"
                          >
                            Nilai Submisi
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteAssignment(asg)}
                            className="ml-auto inline-flex items-center px-2.5 py-1.5 rounded-md border border-red-500/30 text-xs text-red-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 9. PENGUMPULAN TUGAS */}
          {activeMenu === 'submissions' && (
            <GuruSubmissionsAndGradingView
              workspace={workspace}
              mode="submissions"
              onReload={loadWorkspace}
              onFeedback={handleFeedback}
            />
          )}

          {/* 10. PENILAIAN SISWA */}
          {activeMenu === 'grading' && (
            <GuruSubmissionsAndGradingView
              workspace={workspace}
              mode="grading"
              onReload={loadWorkspace}
              onFeedback={handleFeedback}
            />
          )}

          {/* 11. ABSENSI SISWA */}
          {activeMenu === 'attendance' && (
            <GuruAttendanceView workspace={workspace} onReload={loadWorkspace} onFeedback={handleFeedback} />
          )}

          {/* 12 & 13. REKAP NILAI & LAPORAN */}
          {(activeMenu === 'grade_recap' || activeMenu === 'reports') && (
            <GuruReportAndGradeRecapView workspace={workspace} />
          )}

          {/* 14. PENGATURAN AKUN */}
          {activeMenu === 'settings' && <AccountSecurityPanel user={user} onUserUpdated={onUserUpdated} />}
        </>
      ) : null}
    </DashboardShell>
  );
}
