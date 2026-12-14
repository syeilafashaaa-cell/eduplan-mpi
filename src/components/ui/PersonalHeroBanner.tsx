import React from 'react';
import { CalendarDays, Clock, Settings, Sparkles } from 'lucide-react';
import type { ActivityLog, AppConfig, SafeUser } from '../../types/eduplan';

interface PersonalHeroBannerProps {
  user: SafeUser;
  appConfig?: AppConfig;
  academicSummary?: string;
  latestActivity?: ActivityLog | null;
  onOpenProfile?: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.split('@')[0] || 'U';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function PersonalHeroBanner({
  user,
  appConfig,
  academicSummary,
  latestActivity,
  onOpenProfile,
  primaryActionLabel,
  onPrimaryAction,
}: PersonalHeroBannerProps) {
  const cleanName = user.displayName?.trim();
  const displayName = cleanName || user.email.split('@')[0] || 'Pengguna';

  let greetingTitle = 'Selamat Datang!';
  let greetingSubtitle = 'Selamat beraktivitas melalui sistem manajemen pembelajaran digital.';

  if (user.role === 'admin') {
    greetingTitle = cleanName
      ? `Selamat Datang Kembali, Bapak/Ibu ${cleanName}!`
      : 'Selamat Datang Kembali, Bapak/Ibu Admin!';
    greetingSubtitle =
      appConfig?.bannerSubtext?.trim() || 'Kelola seluruh aktivitas akademik melalui satu platform.';
  } else if (user.role === 'guru') {
    greetingTitle = cleanName ? `Halo, Bapak/Ibu ${cleanName}!` : 'Halo, Bapak/Ibu Guru!';
    greetingSubtitle = 'Berikut ringkasan kegiatan mengajar Anda hari ini.';
  } else {
    greetingTitle = cleanName ? `Halo, ${cleanName}!` : 'Halo, Siswa EduPlan MPI!';
    greetingSubtitle = 'Selamat datang kembali di EduPlan MPI. Yuk, semangat belajar hari ini!';
  }

  const roleTitle =
    user.role === 'admin'
      ? 'Administrator Sistem'
      : user.role === 'guru'
        ? 'Guru Pengampu'
        : 'Peserta Didik';

  const todayStr = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const accentGradient =
    user.role === 'admin'
      ? 'from-[#3B82F6]/20 via-[#8B5CF6]/12 to-[#EC4899]/18 border-[#3B82F6]/30'
      : user.role === 'guru'
        ? 'from-[#14B8A6]/18 via-[#3B82F6]/12 to-[#8B5CF6]/18 border-[#14B8A6]/30'
        : 'from-[#EC4899]/18 via-[#8B5CF6]/14 to-[#3B82F6]/18 border-[#EC4899]/30';

  const avatarAccent =
    user.role === 'admin'
      ? 'from-[#3B82F6] to-[#EC4899]'
      : user.role === 'guru'
        ? 'from-[#14B8A6] to-[#3B82F6]'
        : 'from-[#EC4899] to-[#8B5CF6]';

  const roleColor =
    user.role === 'admin'
      ? 'text-[#3B82F6]'
      : user.role === 'guru'
        ? 'text-[#14B8A6]'
        : 'text-[#EC4899]';

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border bg-[#20202B] bg-gradient-to-br ${accentGradient} p-5 sm:p-7`}
    >
      {/* Decorative Geometric SVG Illustration Accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 280 200"
        className="pointer-events-none absolute -right-4 -bottom-4 w-56 sm:w-72 h-auto opacity-30"
      >
        <defs>
          <linearGradient id="eduplanHeroGrad1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="50%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
          <linearGradient id="eduplanHeroGrad2" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <circle cx="205" cy="88" r="68" fill="url(#eduplanHeroGrad1)" fillOpacity="0.28" />
        <circle cx="145" cy="145" r="42" fill="url(#eduplanHeroGrad2)" fillOpacity="0.25" />
        <rect x="130" y="36" width="110" height="72" rx="14" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" fill="none" />
        <path d="M148 64h74M148 80h52M148 94h64" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
      </svg>

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={displayName}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-white/20 shrink-0 shadow-lg"
            />
          ) : (
            <div
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br ${avatarAccent} flex items-center justify-center font-display text-xl sm:text-2xl font-bold text-white shrink-0 shadow-lg`}
            >
              {getInitials(displayName, user.email)}
            </div>
          )}

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className={`font-semibold ${roleColor}`}>{roleTitle}</span>
              <span className="text-white/30">·</span>
              <span className="inline-flex items-center gap-1.5 text-[#A1A1AA]">
                <CalendarDays className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>{todayStr}</span>
              </span>
              {academicSummary && (
                <>
                  <span className="text-white/30">·</span>
                  <span className="text-white/80 font-medium">{academicSummary}</span>
                </>
              )}
            </div>

            <h2 className="font-display text-xl sm:text-2xl lg:text-[26px] font-bold text-white tracking-tight leading-snug">
              {greetingTitle}
            </h2>

            <p className="text-sm text-[#A1A1AA] max-w-2xl leading-relaxed">{greetingSubtitle}</p>

            {latestActivity && (
              <div className="pt-1 flex items-center gap-2 text-xs text-white/75">
                <Clock className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" />
                <span className="truncate">
                  Aktivitas terbaru: <strong className="text-white font-medium">{latestActivity.detail}</strong>
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenProfile && (
            <button
              type="button"
              onClick={onOpenProfile}
              className="px-4 py-2.5 rounded-xl bg-[#15151D]/90 hover:bg-[#15151D] border border-white/15 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors min-h-[42px]"
            >
              <Settings className="w-4 h-4 text-[#3B82F6]" />
              <span>Pengaturan Profil</span>
            </button>
          )}
          {onPrimaryAction && primaryActionLabel && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] hover:opacity-95 text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2 transition-opacity min-h-[42px]"
            >
              <Sparkles className="w-4 h-4" />
              <span>{primaryActionLabel}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
