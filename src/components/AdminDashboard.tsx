import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  FileBarChart2,
  FileText,
  GraduationCap,
  LayoutDashboard,
  School,
  Settings,
  ShieldCheck,
  Sliders,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AdminWorkspace, SafeUser } from '../types/eduplan';
import {
  AdminClassesView,
  AdminStudentsView,
  AdminSubjectsView,
  AdminTeachersView,
} from './admin/AdminAcademicCrud';
import {
  AdminAttendanceView,
  AdminCalendarView,
  AdminGradesView,
  AdminMaterialsView,
  AdminSchedulesView,
  AdminTasksView,
} from './admin/AdminOperationsViews';
import AdminAppSettingsView from './admin/AdminAppSettingsView';
import {
  AdminHomeView,
  AdminReportsView,
  AdminSettingsView,
  AdminVerificationView,
} from './admin/AdminOverviewViews';
import DashboardShell from './ui/DashboardShell';
import type { SidebarNavItem } from './ui/DashboardShell';

interface AdminDashboardProps {
  user: SafeUser;
  onUserUpdated: (user: SafeUser) => void;
  onLogout: () => void;
}

const MENU_TITLES: Record<string, string> = {
  dashboard: 'Dashboard Pusat Kendali',
  teachers: 'Manajemen Guru',
  students: 'Manajemen Siswa',
  classes: 'Manajemen Kelas',
  subjects: 'Manajemen Mata Pelajaran',
  schedules: 'Manajemen Jadwal Pelajaran',
  tasks: 'Manajemen Tugas',
  grades: 'Manajemen Nilai',
  materials: 'Manajemen Materi',
  attendance: 'Laporan Absensi',
  calendar: 'Kalender Akademik',
  verification: 'Manajemen Akun & Reset Password',
  reports: 'Pusat Laporan & Ekspor',
  app_settings: 'Pengaturan Aplikasi',
  settings: 'Pengaturan Sistem, Log & Backup',
};

export default function AdminDashboard({ user, onUserUpdated, onLogout }: AdminDashboardProps) {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [workspace, setWorkspace] = useState<AdminWorkspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<AdminWorkspace>('/api/admin/workspace');
      setWorkspace(data);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Gagal memuat workspace Admin.');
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
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'teachers', label: 'Manajemen Guru', icon: UserCheck },
    { id: 'students', label: 'Manajemen Siswa', icon: GraduationCap },
    { id: 'classes', label: 'Manajemen Kelas', icon: School },
    { id: 'subjects', label: 'Mata Pelajaran', icon: BookOpen },
    { id: 'schedules', label: 'Manajemen Jadwal', icon: CalendarClock },
    { id: 'tasks', label: 'Manajemen Tugas', icon: ClipboardList },
    { id: 'grades', label: 'Manajemen Nilai', icon: CheckCircle2 },
    { id: 'materials', label: 'Manajemen Materi', icon: FileText },
    { id: 'attendance', label: 'Absensi', icon: ClipboardCheck },
    { id: 'calendar', label: 'Kalender Akademik', icon: Calendar },
    {
      id: 'verification',
      label: 'Verifikasi Akun',
      icon: ShieldCheck,
      badgeCount: (workspace?.stats.pendingApprovals ?? 0) + (workspace?.stats.pendingResets ?? 0),
    },
    { id: 'reports', label: 'Laporan', icon: FileBarChart2 },
    { id: 'app_settings', label: 'Pengaturan Aplikasi', icon: Sliders },
    { id: 'settings', label: 'Pengaturan & Backup', icon: Settings },
  ];

  return (
    <DashboardShell
      user={user}
      roleTitle="Panel Administrator"
      accentColor={workspace?.settings.appConfig?.themeAccent ?? 'pink'}
      appConfig={workspace?.settings.appConfig}
      navItems={navItems}
      activeMenu={activeMenu}
      onSelectMenu={(id) => {
        handleFeedback(null, null);
        setActiveMenu(id);
      }}
      onLogout={onLogout}
      pageTitle={MENU_TITLES[activeMenu] ?? 'Dashboard Admin'}
      pageSubtitle={
        workspace?.settings.appConfig?.tagline || 'Perencanaan Akademik & Pembelajaran Digital dalam Satu Kendali'
      }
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
          Memuat sistem kendali Admin...
        </div>
      ) : workspace ? (
        <>
          {activeMenu === 'dashboard' && (
            <AdminHomeView user={user} workspace={workspace} onNavigate={(m) => setActiveMenu(m)} />
          )}
          {activeMenu === 'teachers' && (
            <AdminTeachersView workspace={workspace} onReload={loadWorkspace} onFeedback={handleFeedback} />
          )}
          {activeMenu === 'students' && (
            <AdminStudentsView workspace={workspace} onReload={loadWorkspace} onFeedback={handleFeedback} />
          )}
          {activeMenu === 'classes' && (
            <AdminClassesView workspace={workspace} onReload={loadWorkspace} onFeedback={handleFeedback} />
          )}
          {activeMenu === 'subjects' && (
            <AdminSubjectsView workspace={workspace} onReload={loadWorkspace} onFeedback={handleFeedback} />
          )}
          {activeMenu === 'schedules' && (
            <AdminSchedulesView workspace={workspace} onReload={loadWorkspace} onFeedback={handleFeedback} />
          )}
          {activeMenu === 'tasks' && <AdminTasksView workspace={workspace} />}
          {activeMenu === 'grades' && <AdminGradesView workspace={workspace} />}
          {activeMenu === 'materials' && (
            <AdminMaterialsView workspace={workspace} onReload={loadWorkspace} onFeedback={handleFeedback} />
          )}
          {activeMenu === 'attendance' && <AdminAttendanceView workspace={workspace} />}
          {activeMenu === 'calendar' && (
            <AdminCalendarView workspace={workspace} onReload={loadWorkspace} onFeedback={handleFeedback} />
          )}
          {activeMenu === 'verification' && (
            <AdminVerificationView workspace={workspace} onReload={loadWorkspace} onFeedback={handleFeedback} />
          )}
          {activeMenu === 'reports' && <AdminReportsView workspace={workspace} />}
          {activeMenu === 'app_settings' && (
            <AdminAppSettingsView
              workspace={workspace}
              onReload={loadWorkspace}
              onFeedback={handleFeedback}
            />
          )}
          {activeMenu === 'settings' && (
            <AdminSettingsView
              user={user}
              workspace={workspace}
              onUserUpdated={onUserUpdated}
              onReload={loadWorkspace}
              onFeedback={handleFeedback}
            />
          )}
        </>
      ) : (
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-8 text-sm text-[#A1A1AA] flex items-center gap-2">
          <Users className="w-4 h-4" />
          <span>Data belum tersedia.</span>
        </div>
      )}
    </DashboardShell>
  );
}
