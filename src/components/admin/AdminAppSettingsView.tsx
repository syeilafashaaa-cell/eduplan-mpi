import React, { useEffect, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Eye,
  GraduationCap,
  History,
  ImagePlus,
  Palette,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type {
  AccentThemeKey,
  AdminWorkspace,
  AppConfig,
  GradeScaleRange,
  GradingCategory,
  NotificationPreferences,
} from '../../types/eduplan';

interface AdminAppSettingsViewProps {
  workspace: AdminWorkspace;
  onReload: () => Promise<void>;
  onFeedback: (ok: string | null, err: string | null) => void;
}

const DEFAULT_APP_CFG: AppConfig = {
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

const THEME_OPTIONS: { key: AccentThemeKey; label: string; hex: string }[] = [
  { key: 'blue', label: 'Biru Akademik', hex: '#3B82F6' },
  { key: 'pink', label: 'Pink Dinamis', hex: '#EC4899' },
  { key: 'purple', label: 'Ungu Modern', hex: '#8B5CF6' },
  { key: 'teal', label: 'Toska Segar', hex: '#14B8A6' },
  { key: 'orange', label: 'Oranye Hangat', hex: '#F59E0B' },
];

export default function AdminAppSettingsView({
  workspace,
  onReload,
  onFeedback,
}: AdminAppSettingsViewProps) {
  const s = workspace.settings;

  const [appCfg, setAppCfg] = useState<AppConfig>({ ...DEFAULT_APP_CFG, ...(s.appConfig ?? {}) });
  const [schoolName, setSchoolName] = useState(s.schoolName);
  const [academicYear, setAcademicYear] = useState(s.academicYear);
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>(s.semester);
  const [kkm, setKkm] = useState(s.passingGradeKkm);
  const [requireApproval, setRequireApproval] = useState(s.requireAdminApproval);
  const [roomsText, setRoomsText] = useState(s.rooms.join(', '));
  const [categories, setCategories] = useState<GradingCategory[]>(s.gradingCategories ?? []);
  const [gradeScale, setGradeScale] = useState<GradeScaleRange[]>(s.gradeScale ?? []);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(
    s.notificationPrefs ?? {
      notifyNewRegistration: true,
      notifySubmissions: true,
      notifyScheduleChanges: true,
      notifyAnnouncements: true,
    }
  );

  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAppCfg({ ...DEFAULT_APP_CFG, ...(workspace.settings.appConfig ?? {}) });
    setSchoolName(workspace.settings.schoolName);
    setAcademicYear(workspace.settings.academicYear);
    setSemester(workspace.settings.semester);
    setKkm(workspace.settings.passingGradeKkm);
    setRequireApproval(workspace.settings.requireAdminApproval);
    setRoomsText(workspace.settings.rooms.join(', '));
    setCategories(workspace.settings.gradingCategories ?? []);
    setGradeScale(workspace.settings.gradeScale ?? []);
    setNotifPrefs(
      workspace.settings.notificationPrefs ?? {
        notifyNewRegistration: true,
        notifySubmissions: true,
        notifyScheduleChanges: true,
        notifyAnnouncements: true,
      }
    );
  }, [workspace.settings]);

  function handleResetDraft() {
    setAppCfg({ ...DEFAULT_APP_CFG, ...(s.appConfig ?? {}) });
    setSchoolName(s.schoolName);
    setAcademicYear(s.academicYear);
    setSemester(s.semester);
    setKkm(s.passingGradeKkm);
    setRequireApproval(s.requireAdminApproval);
    setRoomsText(s.rooms.join(', '));
    setCategories(s.gradingCategories ?? []);
    setGradeScale(s.gradeScale ?? []);
    setNotifPrefs(
      s.notificationPrefs ?? {
        notifyNewRegistration: true,
        notifySubmissions: true,
        notifyScheduleChanges: true,
        notifyAnnouncements: true,
      }
    );
    onFeedback('Perubahan draf dibatalkan ke pengaturan tersimpan terakhir.', null);
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    onFeedback(null, null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      onFeedback(null, 'Logo harus berupa gambar PNG, JPG, WEBP, atau GIF.');
      return;
    }
    if (file.size > 1_000_000) {
      onFeedback(null, 'Ukuran file logo maksimal 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAppCfg((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  async function executeSave() {
    setSaving(true);
    onFeedback(null, null);
    try {
      await apiRequest('/api/admin/app-config', {
        method: 'PUT',
        body: JSON.stringify({
          appConfig: appCfg,
          schoolName,
          academicYear,
          semester,
          passingGradeKkm: Number(kkm),
          requireAdminApproval: requireApproval,
          rooms: roomsText.split(',').map((r) => r.trim()).filter(Boolean),
          gradingCategories: categories,
          gradeScale,
          notificationPrefs: notifPrefs,
        }),
      });
      setConfirmSaveOpen(false);
      onFeedback('Seluruh pengaturan aplikasi, tampilan, penilaian, dan notifikasi berhasil disimpan.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal menyimpan pengaturan aplikasi.');
    } finally {
      setSaving(false);
    }
  }

  async function executeRestoreDefaults() {
    setSaving(true);
    onFeedback(null, null);
    try {
      await apiRequest('/api/admin/app-config/reset', { method: 'POST' });
      setConfirmResetOpen(false);
      onFeedback('Pengaturan aplikasi berhasil dipulihkan ke konfigurasi standar EduPlan MPI.', null);
      await onReload();
    } catch (err) {
      onFeedback(null, err instanceof Error ? err.message : 'Gagal memulihkan pengaturan.');
    } finally {
      setSaving(false);
    }
  }

  const totalCategoryWeight = categories.reduce((sum, c) => sum + Number(c.weightPercent || 0), 0);
  const configLogs = workspace.activityLogs.filter((l) => l.action.includes('PENGATURAN')).slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Top Control Header */}
      <div className="bg-[#20202B] border border-white/10 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#EC4899] flex items-center justify-center shrink-0">
            <Sliders className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">Kendali Penuh Pengaturan Aplikasi</h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Hanya Admin yang berwenang mengatur identitas aplikasi, tema, banner, aturan penilaian, dan notifikasi.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#15151D] hover:bg-white/10 border border-white/15 text-xs font-semibold text-white min-h-[40px]"
          >
            <Eye className="w-4 h-4 text-[#14B8A6]" />
            <span>Pratinjau</span>
          </button>
          <button
            type="button"
            onClick={handleResetDraft}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#15151D] hover:bg-white/10 border border-white/15 text-xs font-semibold text-[#A1A1AA] hover:text-white min-h-[40px]"
          >
            <X className="w-4 h-4" />
            <span>Batalkan</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 border border-[#F59E0B]/40 text-xs font-semibold text-[#F59E0B] min-h-[40px]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Pulihkan Pengaturan</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmSaveOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white min-h-[40px]"
          >
            <Save className="w-4 h-4" />
            <span>Simpan Perubahan</span>
          </button>
        </div>
      </div>

      {/* Section 1 & 2: Identitas Aplikasi + Tampilan & Tema */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ImagePlus className="w-5 h-5 text-[#3B82F6]" />
            <h3 className="font-display text-base font-bold text-white">Identitas Aplikasi & Kontak Sekolah</h3>
          </div>

          <div className="flex items-center gap-4 p-3.5 rounded-xl bg-[#0B0B0F] border border-white/10">
            {appCfg.logoDataUrl ? (
              <img
                src={appCfg.logoDataUrl}
                alt="Logo Aplikasi"
                className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#EC4899] flex items-center justify-center font-display font-bold text-white shrink-0">
                EM
              </div>
            )}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-white">Logo Aplikasi (Sidebar & Halaman Login)</div>
              <div className="flex flex-wrap gap-2">
                <label className="px-3 py-1.5 rounded-lg bg-[#20202B] hover:bg-white/10 border border-white/15 text-xs text-white cursor-pointer">
                  <span>Unggah Logo</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {appCfg.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setAppCfg((p) => ({ ...p, logoDataUrl: null }))}
                    className="px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/35 text-xs text-red-200 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Reset Logo</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Nama Singkat / Merek Sidebar</label>
              <input
                type="text"
                value={appCfg.shortBrand}
                onChange={(e) => setAppCfg((p) => ({ ...p, shortBrand: e.target.value }))}
                className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Nama Institusi / Sekolah</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Nama Resmi Aplikasi</label>
            <input
              type="text"
              value={appCfg.appName}
              onChange={(e) => setAppCfg((p) => ({ ...p, appName: e.target.value }))}
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Tagline Utama</label>
            <input
              type="text"
              value={appCfg.tagline}
              onChange={(e) => setAppCfg((p) => ({ ...p, tagline: e.target.value }))}
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Deskripsi Halaman Masuk</label>
            <textarea
              rows={2}
              value={appCfg.description}
              onChange={(e) => setAppCfg((p) => ({ ...p, description: e.target.value }))}
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Email Kontak Resmi</label>
              <input
                type="email"
                value={appCfg.contactEmail}
                onChange={(e) => setAppCfg((p) => ({ ...p, contactEmail: e.target.value }))}
                className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Telepon / Alamat Singkat</label>
              <input
                type="text"
                value={appCfg.contactPhone}
                onChange={(e) => setAppCfg((p) => ({ ...p, contactPhone: e.target.value }))}
                className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
              />
            </div>
          </div>
        </div>

        {/* Tampilan & Tema Dashboard */}
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-[#EC4899]" />
            <h3 className="font-display text-base font-bold text-white">Tampilan Tema, Banner & Akademik</h3>
          </div>

          <div>
            <span className="block text-xs text-[#A1A1AA] mb-2">Warna Aksen Utama Navigasi & Highlight</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {THEME_OPTIONS.map((t) => {
                const active = appCfg.themeAccent === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setAppCfg((p) => ({ ...p, themeAccent: t.key }))}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors min-h-[40px] ${
                      active
                        ? 'bg-[#0B0B0F] border-white text-white'
                        : 'bg-[#0B0B0F]/60 border-white/10 text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.hex }} />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Sorotan Halaman Login</label>
            <input
              type="text"
              value={appCfg.landingHighlight}
              onChange={(e) => setAppCfg((p) => ({ ...p, landingHighlight: e.target.value }))}
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#A1A1AA] mb-1">Subteks Banner Dashboard Admin</label>
            <input
              type="text"
              value={appCfg.bannerSubtext}
              onChange={(e) => setAppCfg((p) => ({ ...p, bannerSubtext: e.target.value }))}
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/10">
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Tahun Ajaran</label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-sm text-white min-h-[42px]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A1A1AA] mb-1">Semester</label>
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
              <label className="block text-xs text-[#A1A1AA] mb-1">KKM Sekolah</label>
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
            <label className="block text-xs text-[#A1A1AA] mb-1">Daftar Ruangan Kelas & Lab (pisahkan koma)</label>
            <input
              type="text"
              value={roomsText}
              onChange={(e) => setRoomsText(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-white min-h-[42px]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs sm:text-sm text-white/85 cursor-pointer">
            <input
              type="checkbox"
              checked={requireApproval}
              onChange={(e) => setRequireApproval(e.target.checked)}
              className="w-4 h-4 accent-[#EC4899]"
            />
            <span>Aktifkan verifikasi persetujuan Admin untuk pendaftaran baru (opsional)</span>
          </label>
        </div>
      </div>

      {/* Section 3 & 4: Aturan Penilaian + Preferensi Notifikasi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#14B8A6]" />
              <h3 className="font-display text-base font-bold text-white">Kategori, Bobot & Skala Nilai</h3>
            </div>
            <span
              className={`text-xs font-mono font-semibold tabular-nums ${
                totalCategoryWeight === 100 ? 'text-[#22C55E]' : 'text-[#F59E0B]'
              }`}
            >
              Total Bobot: {totalCategoryWeight}%
            </span>
          </div>

          <div className="space-y-2.5">
            {categories.map((cat, idx) => (
              <div key={cat.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={cat.name}
                  onChange={(e) =>
                    setCategories((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                    )
                  }
                  className="col-span-8 bg-[#0B0B0F] border border-white/15 rounded-lg px-3 py-2 text-xs sm:text-sm text-white min-h-[38px]"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={cat.weightPercent}
                  onChange={(e) =>
                    setCategories((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, weightPercent: Number(e.target.value) } : item))
                    )
                  }
                  className="col-span-3 bg-[#0B0B0F] border border-white/15 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-mono text-white text-right min-h-[38px]"
                />
                <button
                  type="button"
                  onClick={() => setCategories((prev) => prev.filter((_, i) => i !== idx))}
                  disabled={categories.length <= 1}
                  className="col-span-1 text-red-400 hover:text-red-300 disabled:opacity-30 flex justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setCategories((prev) => [
                  ...prev,
                  { id: `cat-${Date.now().toString().slice(-4)}`, name: 'Komponen Baru', weightPercent: 10 },
                ])
              }
              className="text-xs font-semibold text-[#14B8A6] hover:underline"
            >
              + Tambah Kategori Nilai
            </button>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-2">
            <div className="text-xs font-medium text-[#A1A1AA]">Rentang Predikat Nilai</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {gradeScale.map((gs, idx) => (
                <div key={gs.grade + idx} className="p-2.5 rounded-lg bg-[#0B0B0F] border border-white/10 flex items-center gap-2 text-xs">
                  <span className="font-display font-bold text-[#3B82F6] w-6">{gs.grade}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gs.minScore}
                    onChange={(e) =>
                      setGradeScale((prev) =>
                        prev.map((g, i) => (i === idx ? { ...g, minScore: Number(e.target.value) } : g))
                      )
                    }
                    className="w-12 bg-[#20202B] border border-white/15 rounded px-1.5 py-1 font-mono text-white text-center"
                  />
                  <span className="text-[#A1A1AA]">–</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gs.maxScore}
                    onChange={(e) =>
                      setGradeScale((prev) =>
                        prev.map((g, i) => (i === idx ? { ...g, maxScore: Number(e.target.value) } : g))
                      )
                    }
                    className="w-12 bg-[#20202B] border border-white/15 rounded px-1.5 py-1 font-mono text-white text-center"
                  />
                  <span className="text-[#A1A1AA] truncate">{gs.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <BellRing className="w-5 h-5 text-[#F59E0B]" />
              <h3 className="font-display text-base font-bold text-white">Pengaturan Notifikasi Sistem</h3>
            </div>
            <div className="space-y-3 text-sm">
              <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#0B0B0F] border border-white/10 cursor-pointer">
                <span className="text-white/90">Notifikasi pendaftaran akun Guru / Siswa baru ke Admin</span>
                <input
                  type="checkbox"
                  checked={notifPrefs.notifyNewRegistration}
                  onChange={(e) => setNotifPrefs((p) => ({ ...p, notifyNewRegistration: e.target.checked }))}
                  className="w-4 h-4 accent-[#3B82F6]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#0B0B0F] border border-white/10 cursor-pointer">
                <span className="text-white/90">Notifikasi pengumpulan tugas Siswa ke Guru pengampu</span>
                <input
                  type="checkbox"
                  checked={notifPrefs.notifySubmissions}
                  onChange={(e) => setNotifPrefs((p) => ({ ...p, notifySubmissions: e.target.checked }))}
                  className="w-4 h-4 accent-[#14B8A6]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#0B0B0F] border border-white/10 cursor-pointer">
                <span className="text-white/90">Notifikasi perubahan jadwal mengajar ke Siswa & Admin</span>
                <input
                  type="checkbox"
                  checked={notifPrefs.notifyScheduleChanges}
                  onChange={(e) => setNotifPrefs((p) => ({ ...p, notifyScheduleChanges: e.target.checked }))}
                  className="w-4 h-4 accent-[#F59E0B]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#0B0B0F] border border-white/10 cursor-pointer">
                <span className="text-white/90">Notifikasi otomatis saat pengumuman baru diterbitkan</span>
                <input
                  type="checkbox"
                  checked={notifPrefs.notifyAnnouncements}
                  onChange={(e) => setNotifPrefs((p) => ({ ...p, notifyAnnouncements: e.target.checked }))}
                  className="w-4 h-4 accent-[#EC4899]"
                />
              </label>
            </div>
          </div>

          <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-[#8B5CF6]" />
              <h3 className="font-display text-base font-bold text-white">Riwayat Perubahan Pengaturan</h3>
            </div>
            {configLogs.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">Belum ada riwayat perubahan pengaturan aplikasi.</p>
            ) : (
              <div className="space-y-2">
                {configLogs.map((log) => (
                  <div key={log.id} className="p-2.5 rounded-lg bg-[#0B0B0F] border border-white/10 text-xs">
                    <div className="flex justify-between gap-2 text-white font-medium">
                      <span className="truncate">{log.actorEmail}</span>
                      <span className="font-mono text-[#A1A1AA] shrink-0 tabular-nums">
                        {new Date(log.timestamp).toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="text-[#A1A1AA] mt-0.5">{log.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inline Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-2xl bg-[#20202B] border border-white/15 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Pratinjau Identitas & Tampilan Aplikasi</h3>
              <button type="button" onClick={() => setPreviewOpen(false)} className="text-[#A1A1AA] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 rounded-xl bg-[#0B0B0F] border border-white/10 space-y-3">
              <div className="flex items-center gap-3">
                {appCfg.logoDataUrl ? (
                  <img src={appCfg.logoDataUrl} alt={appCfg.shortBrand} className="w-10 h-10 rounded-lg object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#3B82F6] to-[#EC4899] flex items-center justify-center font-bold text-xs">
                    EM
                  </div>
                )}
                <div>
                  <div className="font-display font-bold text-white">{appCfg.shortBrand}</div>
                  <div className="text-xs text-[#3B82F6]">{appCfg.appName}</div>
                </div>
              </div>
              <div className="font-display text-xl font-bold text-white">{appCfg.tagline}</div>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">{appCfg.description}</p>
              <div className="text-xs text-[#14B8A6]">{appCfg.landingHighlight}</div>
              <div className="pt-2 border-t border-white/10 text-[11px] text-[#A1A1AA]">
                {schoolName} · TA {academicYear} ({semester}) · KKM {kkm} · Tema: {appCfg.themeAccent}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#3B82F6] text-xs font-semibold text-white"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Save Modal */}
      {confirmSaveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-md bg-[#20202B] border border-white/15 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-[#3B82F6]">
              <CheckCircle2 className="w-5 h-5" />
              <h3 className="font-display text-base font-bold text-white">Konfirmasi Simpan Perubahan</h3>
            </div>
            <p className="text-sm text-[#A1A1AA]">
              Perubahan identitas aplikasi, warna tema, bobot nilai, dan preferensi notifikasi akan langsung diterapkan
              untuk seluruh dashboard. Lanjutkan?
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSaveOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#15151D] border border-white/15 text-xs font-semibold text-white"
              >
                Batalkan
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void executeSave()}
                className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-xs font-semibold text-white"
              >
                {saving ? 'Menyimpan...' : 'Ya, Simpan Perubahan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Restore Defaults Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-md bg-[#20202B] border border-white/15 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-[#F59E0B]">
              <RotateCcw className="w-5 h-5" />
              <h3 className="font-display text-base font-bold text-white">Pulihkan Pengaturan Standar?</h3>
            </div>
            <p className="text-sm text-[#A1A1AA]">
              Tindakan ini mengembalikan identitas aplikasi, tema warna, bobot nilai, dan preferensi notifikasi ke
              standar bawaan tanpa menghapus data guru, siswa, jadwal, atau nilai.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#15151D] border border-white/15 text-xs font-semibold text-white"
              >
                Batalkan
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void executeRestoreDefaults()}
                className="px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-xs font-semibold text-black"
              >
                {saving ? 'Memulihkan...' : 'Ya, Pulihkan Standar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
