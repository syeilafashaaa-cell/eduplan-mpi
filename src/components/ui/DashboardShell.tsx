import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check, LogOut, Menu, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AccentThemeKey, AppConfig, NotificationView, SafeUser } from '../../types/eduplan';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface DashboardShellProps {
  user: SafeUser;
  roleTitle: string;
  accentColor: AccentThemeKey;
  appConfig?: AppConfig;
  navItems: SidebarNavItem[];
  activeMenu: string;
  onSelectMenu: (menuId: string) => void;
  onLogout: () => void;
  pageTitle: string;
  pageSubtitle?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

const ACCENT_ACTIVE_MAP: Record<AccentThemeKey, { bg: string; icon: string; badge: string }> = {
  blue: {
    bg: 'bg-[#3B82F6]/15 text-white border-[#3B82F6]/50',
    icon: 'text-[#3B82F6]',
    badge: 'text-[#3B82F6]',
  },
  pink: {
    bg: 'bg-[#EC4899]/15 text-white border-[#EC4899]/50',
    icon: 'text-[#EC4899]',
    badge: 'text-[#EC4899]',
  },
  purple: {
    bg: 'bg-[#8B5CF6]/15 text-white border-[#8B5CF6]/50',
    icon: 'text-[#8B5CF6]',
    badge: 'text-[#8B5CF6]',
  },
  teal: {
    bg: 'bg-[#14B8A6]/15 text-white border-[#14B8A6]/50',
    icon: 'text-[#14B8A6]',
    badge: 'text-[#14B8A6]',
  },
  orange: {
    bg: 'bg-[#F59E0B]/15 text-white border-[#F59E0B]/50',
    icon: 'text-[#F59E0B]',
    badge: 'text-[#F59E0B]',
  },
};

function categoryColor(category: NotificationView['category']): string {
  switch (category) {
    case 'tugas':
      return 'text-[#3B82F6]';
    case 'materi':
      return 'text-[#14B8A6]';
    case 'nilai':
      return 'text-[#22C55E]';
    case 'jadwal':
      return 'text-[#F59E0B]';
    case 'pengumuman':
      return 'text-[#EC4899]';
    case 'kalender':
      return 'text-[#8B5CF6]';
    case 'akun':
      return 'text-[#3B82F6]';
    default:
      return 'text-[#3B82F6]';
  }
}

export default function DashboardShell({
  user,
  roleTitle,
  accentColor,
  appConfig,
  navItems,
  activeMenu,
  onSelectMenu,
  onLogout,
  pageTitle,
  pageSubtitle,
  headerAction,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationView[]>([]);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await apiRequest<{ notifications: NotificationView[] }>('/api/notifications');
      setNotifications(res.notifications);
    } catch {
      // ignore transient notification errors
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications, activeMenu]);

  async function markNotificationRead(id: string) {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'POST' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      // ignore
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const effectiveAccent = appConfig?.themeAccent ?? accentColor;
  const accentStyle = ACCENT_ACTIVE_MAP[effectiveAccent] ?? ACCENT_ACTIVE_MAP.blue;

  const brandShort = appConfig?.shortBrand?.trim() || 'EduPlan MPI';
  const brandFull = appConfig?.appName?.trim() || 'Education Planning Management Information';
  const userDisplay = user.displayName?.trim() || user.email.split('@')[0] || 'Pengguna';
  const initials = userDisplay.slice(0, 2).toUpperCase();

  function handleNavClick(id: string) {
    if (id === 'logout') {
      onLogout();
      return;
    }
    onSelectMenu(id);
    setSidebarOpen(false);
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#15151D] border-r border-white/10">
      {/* Brand Zone */}
      <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
        {appConfig?.logoDataUrl ? (
          <img
            src={appConfig.logoDataUrl}
            alt={brandShort}
            className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3B82F6] via-[#8B5CF6] to-[#EC4899] flex items-center justify-center font-display text-sm font-bold text-white shrink-0">
            EM
          </div>
        )}
        <div className="min-w-0">
          <div className="font-display text-base font-bold tracking-tight text-white truncate">{brandShort}</div>
          <div className="text-[11px] text-[#A1A1AA] mt-0.5 leading-snug line-clamp-2">{brandFull}</div>
        </div>
      </div>

      {/* Signed-in Identity */}
      <div className="px-4 py-3.5 border-b border-white/10 bg-[#0B0B0F]/45 flex items-center gap-3">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={userDisplay}
            className="w-10 h-10 rounded-xl object-cover border border-white/15 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-xl bg-[#20202B] border border-white/15 flex items-center justify-center font-display text-xs font-bold text-white shrink-0">
            {initials}
          </div>
        )}
        <div className="min-w-0">
          <div className={`text-[11px] font-semibold ${accentStyle.badge}`}>{roleTitle}</div>
          <div className="text-sm font-semibold text-white truncate">{userDisplay}</div>
          <div className="text-[11px] text-[#A1A1AA] truncate font-mono">{user.email}</div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeMenu === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium border transition-colors min-h-[42px] ${
                isActive
                  ? accentStyle.bg
                  : 'border-transparent text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? accentStyle.icon : 'text-[#A1A1AA]'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-[#EC4899] font-semibold shrink-0">
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Sidebar Logout Action */}
      <div className="p-3 border-t border-white/10">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[#20202B] hover:bg-white/10 border border-white/10 text-sm font-medium text-white transition-colors min-h-[42px]"
        >
          <LogOut className="w-4 h-4 text-[#EC4899] shrink-0" />
          <span>Keluar Aplikasi</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/75" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-3 p-2 rounded-lg text-white/70 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0B0F]/95 backdrop-blur-sm">
          <div className="px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Buka navigasi"
                className="lg:hidden p-2 rounded-lg bg-[#20202B] border border-white/10 text-white min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-lg sm:text-xl font-bold text-white truncate">{pageTitle}</h1>
                {pageSubtitle && <p className="text-xs text-[#A1A1AA] truncate">{pageSubtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {headerAction}
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifikasi"
                className="relative p-2.5 rounded-lg bg-[#20202B] hover:bg-white/10 border border-white/10 text-white transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <Bell className="w-4 h-4 text-[#3B82F6]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-md bg-[#EC4899] text-[10px] font-mono font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Notification Drawer */}
        {notifOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <div className="fixed inset-0 bg-black/60" onClick={() => setNotifOpen(false)} />
            <div className="relative z-10 w-full max-w-md bg-[#15151D] border-l border-white/15 h-full flex flex-col">
              <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-white">Pusat Notifikasi</h2>
                  <p className="text-xs text-[#A1A1AA]">{unreadCount} belum dibaca</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="p-2 rounded-lg hover:bg-white/10 text-[#A1A1AA] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {notifications.length === 0 ? (
                  <div className="text-sm text-[#A1A1AA] text-center py-10">Belum ada notifikasi.</div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3.5 rounded-xl border space-y-1.5 ${
                        n.read
                          ? 'bg-[#20202B]/55 border-white/10 text-white/70'
                          : 'bg-[#20202B] border-[#3B82F6]/40 text-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`text-xs font-semibold capitalize ${categoryColor(n.category)}`}>
                          {n.category}
                        </span>
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => void markNotificationRead(n.id)}
                            className="inline-flex items-center gap-1 text-xs text-[#EC4899] hover:underline shrink-0"
                          >
                            <Check className="w-3 h-3" />
                            <span>Tandai Dibaca</span>
                          </button>
                        )}
                      </div>
                      <div className="text-sm font-semibold text-white">{n.title}</div>
                      <p className="text-xs text-[#A1A1AA] leading-relaxed">{n.message}</p>
                      <div className="text-[11px] font-mono text-[#A1A1AA]/70 tabular-nums">
                        {new Date(n.createdAt).toLocaleString('id-ID')}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Page Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-[1440px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
