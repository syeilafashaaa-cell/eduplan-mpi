import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { PublicAppConfig, SafeUser, UserRole } from '../types/eduplan';

interface AuthPortalProps {
  onAuthenticated: (user: SafeUser) => void;
}

type AuthScreenMode = 'login' | 'register' | 'forgot' | 'reset';

const ROLE_OPTIONS: {
  id: UserRole;
  label: string;
  subtitle: string;
  accent: 'blue' | 'pink';
}[] = [
  {
    id: 'admin',
    label: 'Login Admin',
    subtitle: 'Pengelola sistem & kurikulum',
    accent: 'pink',
  },
  {
    id: 'guru',
    label: 'Login Guru',
    subtitle: 'Penyusun modul & evaluasi MPI',
    accent: 'blue',
  },
  {
    id: 'siswa',
    label: 'Login Siswa',
    subtitle: 'Pembelajaran & kuis interaktif',
    accent: 'blue',
  },
];

export default function AuthPortal({ onAuthenticated }: AuthPortalProps) {
  const [mode, setMode] = useState<AuthScreenMode>('login');
  const [selectedLoginRole, setSelectedLoginRole] = useState<UserRole>('guru');
  const [registerRole, setRegisterRole] = useState<'guru' | 'siswa'>('guru');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetCode, setResetCode] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [adminStatusLoading, setAdminStatusLoading] = useState(true);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [publicConfig, setPublicConfig] = useState<PublicAppConfig | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<{ configured: boolean; mode: string }>('/api/auth/admin-status')
      .then((res) => {
        if (active) {
          setAdminConfigured(res.configured);
        }
      })
      .catch(() => {
        if (active) setAdminConfigured(true);
      })
      .finally(() => {
        if (active) setAdminStatusLoading(false);
      });

    apiRequest<PublicAppConfig>('/api/public/app-config')
      .then((cfg) => {
        if (active) setPublicConfig(cfg);
      })
      .catch(() => {
        // fallback to default branding
      });

    return () => {
      active = false;
    };
  }, []);

  function resetMessages() {
    setErrorMsg(null);
    setSuccessMsg(null);
  }

  function switchMode(nextMode: AuthScreenMode) {
    resetMessages();
    setPassword('');
    setConfirmPassword('');
    setResetCode('');
    setMode(nextMode);
  }

  function isValidEmailClient(val: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim());
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();

    if (!isValidEmailClient(email)) {
      setErrorMsg('Format email tidak valid.');
      return;
    }
    if (!password) {
      setErrorMsg('Masukkan password akun Anda.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: SafeUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
          selectedRole: selectedLoginRole,
        }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal login.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminInitialSetup(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();

    if (!isValidEmailClient(email)) {
      setErrorMsg('Format email Admin tidak valid.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password Admin minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak sama.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/auth/admin-setup', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
          confirmPassword,
        }),
      });
      setAdminConfigured(true);
      setPassword('');
      setConfirmPassword('');
      setSuccessMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menetapkan akun Admin.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();

    if (!isValidEmailClient(email)) {
      setErrorMsg('Masukkan alamat email dengan format yang valid.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi password harus sama dengan password.');
      return;
    }

    setLoading(true);
    try {
      const registeredEmail = email.trim().toLowerCase();
      const res = await apiRequest<{ ok: boolean; user: SafeUser; message: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: registeredEmail,
          password,
          confirmPassword,
          role: registerRole,
        }),
      });
      setSelectedLoginRole(registerRole);
      setEmail(registeredEmail);
      setPassword('');
      setConfirmPassword('');
      setMode('login');
      setSuccessMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Pendaftaran gagal.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    if (!isValidEmailClient(email)) {
      setErrorMsg('Masukkan format email yang valid.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setSuccessMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim permintaan reset password.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    resetMessages();
    if (!isValidEmailClient(email)) {
      setErrorMsg('Format email tidak valid.');
      return;
    }
    if (resetCode.trim().length < 6) {
      setErrorMsg('Masukkan kode reset yang valid.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password baru minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi password baru harus sama.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          resetCode: resetCode.trim(),
          newPassword: password,
          confirmPassword,
        }),
      });
      setPassword('');
      setConfirmPassword('');
      setResetCode('');
      setMode('login');
      setSuccessMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Reset password gagal.');
    } finally {
      setLoading(false);
    }
  }

  const showAdminSetupForm =
    mode === 'login' && selectedLoginRole === 'admin' && !adminStatusLoading && !adminConfigured;
  const appCfg = publicConfig?.appConfig;

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white flex flex-col">
      {/* Clean Top Bar Contract: 3 zones */}
      <header className="border-b border-white/10 bg-[#15151D]/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 shrink-0">
            {appCfg?.logoDataUrl && (
              <img
                src={appCfg.logoDataUrl}
                alt={appCfg.shortBrand}
                className="w-8 h-8 rounded-lg object-cover border border-white/15 shrink-0"
              />
            )}
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              {appCfg?.shortBrand || 'EduPlan MPI'}
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-white/70">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                mode === 'login' ? 'text-white underline underline-offset-8 decoration-[#3B82F6]' : ''
              }`}
            >
              Portal Masuk
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                mode === 'register' ? 'text-white underline underline-offset-8 decoration-[#EC4899]' : ''
              }`}
            >
              Buat Akun
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => switchMode(mode === 'register' ? 'login' : 'register')}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {mode === 'register' ? 'Masuk Akun' : 'Buat Akun'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Editorial / Context Column */}
        <section className="lg:col-span-5 space-y-6 pt-2">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#3B82F6] tracking-wide">
              {appCfg?.appName || 'Education Planning Management Information'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
              {appCfg?.tagline || 'Perencanaan Akademik & Pembelajaran Digital dalam Satu Kendali'}
            </h1>
            <p className="text-base text-[#A1A1AA] leading-relaxed max-w-prose">
              {appCfg?.description ||
                'Platform digital terpadu untuk mengelola administrasi sekolah, kegiatan pembelajaran, jadwal, tugas, penilaian, dan informasi akademik dalam satu sistem.'}
            </p>
            {appCfg?.landingHighlight && (
              <p className="text-xs text-[#14B8A6] font-medium pt-1">{appCfg.landingHighlight}</p>
            )}
          </div>

          <div className="border-t border-white/10 pt-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#20202B] border border-white/10 flex items-center justify-center shrink-0 text-[#3B82F6]">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Registrasi Instan Guru & Siswa</h2>
                <p className="text-sm text-white/65 mt-0.5">
                  Cukup isi email, password, dan konfirmasi password. Tidak perlu NIP, NIS, atau nomor telepon.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#20202B] border border-white/10 flex items-center justify-center shrink-0 text-[#EC4899]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Pemisahan Role & Proteksi Backend</h2>
                <p className="text-sm text-white/65 mt-0.5">
                  Setiap login memeriksa kesesuaian peran di server. Akun Admin hanya ditetapkan melalui konfigurasi backend.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#20202B] border border-white/10 flex items-center justify-center shrink-0 text-[#14B8A6]">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Ruang Kerja {appCfg?.shortBrand || 'EduPlan MPI'}</h2>
                <p className="text-sm text-white/65 mt-0.5">
                  Guru menyusun modul interaktif dan kuis formatif; Siswa mempelajari materi bertahap dan melacak nilai.
                </p>
              </div>
            </div>

            {publicConfig && (
              <div className="pt-2 text-xs text-[#A1A1AA] space-y-0.5">
                <div>
                  {publicConfig.schoolName} · TA {publicConfig.academicYear} ({publicConfig.semester})
                </div>
                {(appCfg?.contactEmail || appCfg?.contactPhone) && (
                  <div className="text-[11px] text-[#A1A1AA]/80">
                    {[appCfg.contactEmail, appCfg.contactPhone].filter(Boolean).join(' · ')}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right Authentication Card */}
        <section className="lg:col-span-7">
          <div className="bg-[#20202B] border border-white/10 rounded-xl p-5 sm:p-8 shadow-2xl">
            {/* Primary Mode Switcher */}
            {(mode === 'login' || mode === 'register') && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#0B0B0F] border border-white/10 mb-6">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2.5 px-4 text-sm font-semibold rounded-md transition-colors min-h-[44px] whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-[#3B82F6] text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Masuk Akun
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`py-2.5 px-4 text-sm font-semibold rounded-md transition-colors min-h-[44px] whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-[#EC4899] text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Buat Akun
                </button>
              </div>
            )}

            {/* Status Banners */}
            {errorMsg && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-lg bg-red-500/15 border border-red-500/35 text-red-200 text-sm flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mb-5 p-3.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-sm flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* LOGIN MODE */}
            {mode === 'login' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Pilih Portal Masuk</h2>
                  <p className="text-sm text-white/65 mt-1">
                    Pilih jenis akun Anda sebelum memasukkan email dan password.
                  </p>
                </div>

                {/* 3 Role Login Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {ROLE_OPTIONS.map((opt) => {
                    const isSelected = selectedLoginRole === opt.id;
                    const activeBorder =
                      opt.accent === 'pink'
                        ? 'border-[#EC4899] bg-[#EC4899]/15 text-white'
                        : 'border-[#3B82F6] bg-[#3B82F6]/15 text-white';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectedLoginRole(opt.id);
                          resetMessages();
                        }}
                        className={`text-left p-3.5 rounded-lg border transition-colors min-h-[68px] ${
                          isSelected
                            ? activeBorder
                            : 'border-white/10 bg-[#0B0B0F]/60 text-white/75 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <div className="text-sm font-semibold whitespace-nowrap">{opt.label}</div>
                        <div className="text-xs text-white/60 mt-1">{opt.subtitle}</div>
                      </button>
                    );
                  })}
                </div>

                {showAdminSetupForm ? (
                  <form onSubmit={handleAdminInitialSetup} className="space-y-4 pt-2 border-t border-white/10">
                    <div className="p-3.5 rounded-lg bg-[#EC4899]/10 border border-[#EC4899]/30 text-sm text-white/85">
                      Akun Admin belum ditetapkan di server. Lakukan aktivasi awal satu kali untuk mengunci akun
                      Admin pada backend aplikasi ini.
                    </div>

                    <div>
                      <label htmlFor="admin-setup-email" className="block text-sm font-medium text-white/90 mb-1.5">
                        Email Admin
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="admin-setup-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="admin@sekolah.sch.id"
                          className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#EC4899] focus:outline-none rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="admin-setup-pass" className="block text-sm font-medium text-white/90 mb-1.5">
                        Password Admin (minimal 8 karakter)
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="admin-setup-pass"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimal 8 karakter"
                          className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#EC4899] focus:outline-none rounded-lg pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label="Tampilkan atau sembunyikan password"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-white/50 hover:text-white"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="admin-setup-confirm" className="block text-sm font-medium text-white/90 mb-1.5">
                        Konfirmasi Password Admin
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="admin-setup-confirm"
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Ulangi password Admin"
                          className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#EC4899] focus:outline-none rounded-lg pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          aria-label="Tampilkan atau sembunyikan konfirmasi password"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-white/50 hover:text-white"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-60 text-white font-semibold text-sm transition-colors min-h-[44px]"
                    >
                      {loading ? 'Menyimpan Konfigurasi...' : 'Tetapkan Akun Admin'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleLoginSubmit} className="space-y-4 pt-2 border-t border-white/10">
                    <div>
                      <label htmlFor="login-email" className="block text-sm font-medium text-white/90 mb-1.5">
                        Email ({selectedLoginRole === 'admin' ? 'Admin' : selectedLoginRole === 'guru' ? 'Guru' : 'Siswa'})
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="login-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="nama@email.com"
                          className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="login-password" className="block text-sm font-medium text-white/90">
                          Password
                        </label>
                        {selectedLoginRole !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => switchMode('forgot')}
                            className="text-xs font-medium text-[#3B82F6] hover:underline"
                          >
                            Lupa Password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Masukkan password"
                          className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label="Tampilkan atau sembunyikan password"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-white/50 hover:text-white"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className={`w-full py-3 px-4 rounded-lg font-semibold text-sm text-white transition-colors min-h-[44px] disabled:opacity-60 ${
                        selectedLoginRole === 'admin'
                          ? 'bg-[#EC4899] hover:bg-[#DB2777]'
                          : 'bg-[#3B82F6] hover:bg-[#2563EB]'
                      }`}
                    >
                      {loading
                        ? 'Memverifikasi...'
                        : `Masuk sebagai ${
                            selectedLoginRole === 'admin'
                              ? 'Admin'
                              : selectedLoginRole === 'guru'
                                ? 'Guru'
                                : 'Siswa'
                          }`}
                    </button>

                    {selectedLoginRole === 'admin' ? (
                      <p className="text-xs text-white/55 text-center">
                        Akun Admin hanya dapat dibuat melalui konfigurasi backend yang aman.
                      </p>
                    ) : (
                      <p className="text-xs text-white/60 text-center">
                        Belum punya akun?{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setRegisterRole(selectedLoginRole);
                            switchMode('register');
                          }}
                          className="text-[#EC4899] font-semibold hover:underline"
                        >
                          Buat Akun {selectedLoginRole === 'guru' ? 'Guru' : 'Siswa'}
                        </button>
                      </p>
                    )}
                  </form>
                )}
              </div>
            )}

            {/* REGISTER MODE (GURU & SISWA ONLY) */}
            {mode === 'register' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Daftar Akun Baru</h2>
                  <p className="text-sm text-white/65 mt-1">
                    Akun Guru dan Siswa langsung aktif seketika tanpa verifikasi email atau persetujuan Admin.
                  </p>
                </div>

                {/* Choose Role: Guru or Siswa ONLY */}
                <div>
                  <span className="block text-sm font-medium text-white/90 mb-2">Pilih Jenis Akun</span>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRegisterRole('guru')}
                      className={`p-3.5 rounded-lg border text-left transition-colors min-h-[64px] ${
                        registerRole === 'guru'
                          ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-white'
                          : 'border-white/10 bg-[#0B0B0F]/60 text-white/75 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <UserCheck className="w-4 h-4 text-[#3B82F6]" />
                        <span>Guru</span>
                      </div>
                      <p className="text-xs text-white/60 mt-1">Buat & kelola modul MPI</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRegisterRole('siswa')}
                      className={`p-3.5 rounded-lg border text-left transition-colors min-h-[64px] ${
                        registerRole === 'siswa'
                          ? 'border-[#EC4899] bg-[#EC4899]/15 text-white'
                          : 'border-white/10 bg-[#0B0B0F]/60 text-white/75 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <GraduationCap className="w-4 h-4 text-[#EC4899]" />
                        <span>Siswa</span>
                      </div>
                      <p className="text-xs text-white/60 mt-1">Ikuti pembelajaran & kuis</p>
                    </button>
                  </div>
                </div>

                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="reg-email" className="block text-sm font-medium text-white/90 mb-1.5">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-password" className="block text-sm font-medium text-white/90 mb-1.5">
                      Password (minimal 8 karakter)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 8 karakter"
                        className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label="Tampilkan atau sembunyikan password"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-white/50 hover:text-white"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-confirm" className="block text-sm font-medium text-white/90 mb-1.5">
                      Konfirmasi Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-confirm"
                        type={showConfirmPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi password"
                        className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label="Tampilkan atau sembunyikan konfirmasi password"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-white/50 hover:text-white"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-60 text-white font-semibold text-sm transition-colors min-h-[44px]"
                  >
                    {loading ? 'Mendaftarkan Akun...' : `Daftar sebagai ${registerRole === 'guru' ? 'Guru' : 'Siswa'}`}
                  </button>
                </form>
              </div>
            )}

            {/* FORGOT PASSWORD MODE */}
            {mode === 'forgot' && (
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Kembali ke Login</span>
                </button>

                <div>
                  <h2 className="font-display text-xl font-bold text-white">Lupa Password</h2>
                  <p className="text-sm text-white/65 mt-1">
                    Kirim permintaan reset password untuk akun Guru atau Siswa. Setelah mendapatkan kode reset dari
                    Admin, masukkan kode pada halaman reset.
                  </p>
                </div>

                <form onSubmit={handleForgotSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="forgot-email" className="block text-sm font-medium text-white/90 mb-1.5">
                      Email Akun
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="forgot-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-white font-semibold text-sm transition-colors min-h-[44px]"
                  >
                    {loading ? 'Mengirim Permintaan...' : 'Kirim Permintaan Reset Password'}
                  </button>
                </form>

                <div className="pt-3 border-t border-white/10 text-center">
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-sm font-medium text-[#EC4899] hover:underline"
                  >
                    Sudah punya kode reset? Masukkan Kode Reset
                  </button>
                </div>
              </div>
            )}

            {/* RESET PASSWORD WITH CODE MODE */}
            {mode === 'reset' && (
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Kembali</span>
                </button>

                <div>
                  <h2 className="font-display text-xl font-bold text-white">Atur Ulang Password</h2>
                  <p className="text-sm text-white/65 mt-1">
                    Masukkan email, kode reset sekali pakai, dan password baru minimal 8 karakter.
                  </p>
                </div>

                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="reset-email" className="block text-sm font-medium text-white/90 mb-1.5">
                      Email Akun
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="reset-code" className="block text-sm font-medium text-white/90 mb-1.5">
                      Kode Reset
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reset-code"
                        type="text"
                        required
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                        placeholder="Contoh: A1B2C3D4"
                        className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg pl-10 pr-4 py-2.5 text-sm font-mono text-white placeholder:text-white/35 min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reset-new-pass" className="block text-sm font-medium text-white/90 mb-1.5">
                      Password Baru (minimal 8 karakter)
                    </label>
                    <input
                      id="reset-new-pass"
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="reset-confirm-pass" className="block text-sm font-medium text-white/90 mb-1.5">
                      Konfirmasi Password Baru
                    </label>
                    <input
                      id="reset-confirm-pass"
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi password baru"
                      className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-white/35 min-h-[44px]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-60 text-white font-semibold text-sm transition-colors min-h-[44px]"
                  >
                    {loading ? 'Memperbarui Password...' : 'Simpan Password Baru'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
