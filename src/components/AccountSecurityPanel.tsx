import React, { useState } from 'react';
import { AlertCircle, Camera, CheckCircle2, Lock, Trash2, User } from 'lucide-react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { SafeUser } from '../types/eduplan';

interface AccountSecurityPanelProps {
  user: SafeUser;
  onUserUpdated: (user: SafeUser) => void;
}

export default function AccountSecurityPanel({ user, onUserUpdated }: AccountSecurityPanelProps) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatarUrl ?? null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [passErr, setPassErr] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const roleLabel = user.role === 'admin' ? 'Admin' : user.role === 'guru' ? 'Guru' : 'Siswa';
  const initials = (displayName.trim() || user.email.split('@')[0] || 'U').slice(0, 2).toUpperCase();

  function handleAvatarFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setProfileErr(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setProfileErr('Foto profil harus berformat PNG, JPG, WEBP, atau GIF.');
      return;
    }
    if (file.size > 1_000_000) {
      setProfileErr('Ukuran foto profil maksimal 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);
    try {
      const res = await apiRequest<{ user: SafeUser }>('/api/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName: displayName.trim(),
          avatarUrl,
        }),
      });
      onUserUpdated(res.user);
      setProfileMsg('Profil dan foto akun berhasil diperbarui.');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Gagal memperbarui profil.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPassMsg(null);
    setPassErr(null);

    if (newPassword.length < 8) {
      setPassErr('Password baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassErr('Konfirmasi password baru tidak sama.');
      return;
    }

    setSavingPass(true);
    try {
      const res = await apiRequest<{ ok: boolean; token?: string; message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      if (res.token) {
        setAuthToken(res.token);
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPassMsg(res.message);
    } catch (err) {
      setPassErr(err instanceof Error ? err.message : 'Gagal memperbarui password.');
    } finally {
      setSavingPass(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <User className="w-5 h-5 text-[#3B82F6]" />
          <h2 className="font-display text-lg font-bold text-white">Profil & Foto Akun</h2>
        </div>

        {/* Avatar Editor */}
        <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-white/10">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="w-16 h-16 rounded-2xl object-cover border border-white/20 shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#EC4899] flex items-center justify-center font-display text-lg font-bold text-white shrink-0">
              {initials}
            </div>
          )}
          <div className="space-y-2">
            <div className="text-xs text-[#A1A1AA]">Foto profil tampil pada sapaan dashboard & sidebar</div>
            {user.id !== 'env-admin' && (
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3 py-1.5 rounded-lg bg-[#15151D] hover:bg-white/10 border border-white/15 text-xs font-medium text-white cursor-pointer inline-flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-[#14B8A6]" />
                  <span>Unggah Foto</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarFileChange}
                    className="hidden"
                  />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(null)}
                    className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-medium text-red-200 inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3 text-sm border-b border-white/10 pb-4">
          <div className="flex justify-between gap-4">
            <span className="text-white/60">Email</span>
            <span className="font-mono text-white truncate">{user.email}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-white/60">Peran Terkunci</span>
            <span className="font-semibold text-[#3B82F6]">{roleLabel}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-white/60">Status Akun</span>
            <span className="text-[#22C55E] font-medium">Aktif</span>
          </div>
        </div>

        {profileErr && (
          <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/35 text-red-200 text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{profileErr}</span>
          </div>
        )}
        {profileMsg && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-sm flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{profileMsg}</span>
          </div>
        )}

        <form onSubmit={handleProfileSave} className="space-y-4">
          <div>
            <label htmlFor="profile-display-name" className="block text-sm font-medium text-white/85 mb-1.5">
              Nama Lengkap / Nama Tampilan
            </label>
            <input
              id="profile-display-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              disabled={user.id === 'env-admin'}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#3B82F6] focus:outline-none rounded-lg px-4 py-2.5 text-sm text-white disabled:opacity-50 min-h-[44px]"
            />
          </div>
          {user.id !== 'env-admin' && (
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-sm font-semibold text-white transition-colors min-h-[44px]"
            >
              {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          )}
        </form>
      </div>

      <div className="bg-[#20202B] border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Lock className="w-5 h-5 text-[#EC4899]" />
          <h2 className="font-display text-lg font-bold text-white">Ubah Password</h2>
        </div>

        <p className="text-sm text-[#A1A1AA]">
          Password disimpan menggunakan hash kriptografi scrypt di server dan tidak pernah ditampilkan kembali.
        </p>

        {passErr && (
          <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/35 text-red-200 text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{passErr}</span>
          </div>
        )}
        {passMsg && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-sm flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{passMsg}</span>
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label htmlFor="sec-cur-pass" className="block text-sm font-medium text-white/85 mb-1.5">
              Password Saat Ini
            </label>
            <input
              id="sec-cur-pass"
              type="password"
              required
              disabled={user.id === 'env-admin'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#EC4899] focus:outline-none rounded-lg px-4 py-2.5 text-sm text-white disabled:opacity-50 min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="sec-new-pass" className="block text-sm font-medium text-white/85 mb-1.5">
              Password Baru (minimal 8 karakter)
            </label>
            <input
              id="sec-new-pass"
              type="password"
              required
              minLength={8}
              disabled={user.id === 'env-admin'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#EC4899] focus:outline-none rounded-lg px-4 py-2.5 text-sm text-white disabled:opacity-50 min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="sec-confirm-pass" className="block text-sm font-medium text-white/85 mb-1.5">
              Konfirmasi Password Baru
            </label>
            <input
              id="sec-confirm-pass"
              type="password"
              required
              minLength={8}
              disabled={user.id === 'env-admin'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-[#0B0B0F] border border-white/15 focus:border-[#EC4899] focus:outline-none rounded-lg px-4 py-2.5 text-sm text-white disabled:opacity-50 min-h-[44px]"
            />
          </div>

          <button
            type="submit"
            disabled={savingPass || user.id === 'env-admin'}
            className="px-5 py-2.5 rounded-lg bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-60 text-sm font-semibold text-white transition-colors min-h-[44px]"
          >
            {savingPass ? 'Memperbarui...' : 'Perbarui Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
