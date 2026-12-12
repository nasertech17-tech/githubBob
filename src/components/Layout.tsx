import React, { useState } from 'react';
import {
  Bell,
  Code2,
  Compass,
  Flame,
  FolderGit2,
  GitPullRequest,
  Globe2,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { Language, PageId, UserProfile } from '../types';
import { getCopy } from '../i18n/translations';
import { Avatar } from './Avatar';
import { PWAInstallButton } from './PWAInstallButton';

interface LayoutProps {
  lang: Language;
  onToggleLang: () => void;
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  currentUser: UserProfile | null;
  unreadNotifications: number;
  onOpenNewRepo: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  lang,
  onToggleLang,
  activePage,
  onNavigate,
  currentUser,
  unreadNotifications,
  onOpenNewRepo,
  onSignOut,
  children,
}) => {
  const t = getCopy(lang);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const sidebarItems: { id: PageId; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'explore', label: t.nav.explore, icon: <Compass className="w-4 h-4" /> },
    { id: 'dashboard', label: t.nav.dashboard, icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'repositories', label: t.nav.repositories, icon: <FolderGit2 className="w-4 h-4" /> },
    { id: 'editor', label: t.nav.editor, icon: <Code2 className="w-4 h-4" /> },
    { id: 'developers', label: t.nav.developers, icon: <Users className="w-4 h-4" /> },
    { id: 'trending', label: t.nav.trending, icon: <Flame className="w-4 h-4" /> },
    { id: 'issues', label: t.nav.issues, icon: <GitPullRequest className="w-4 h-4" /> },
    {
      id: 'notifications',
      label: t.nav.notifications,
      icon: <Bell className="w-4 h-4" />,
      badge: unreadNotifications > 0 ? unreadNotifications : undefined,
    },
    { id: 'profile', label: t.nav.profile, icon: <UserIcon className="w-4 h-4" /> },
    { id: 'settings', label: t.nav.settings, icon: <Settings className="w-4 h-4" /> },
  ];

  const handleNav = (page: PageId) => {
    onNavigate(page);
    setAccountMenuOpen(false);
    setMobileSheetOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-100 flex flex-col">
      {/* Desktop Top Bar — Strictly 3 zones separated by gap-8 */}
      <header className="hidden lg:flex h-14 px-6 border-b border-slate-800/80 bg-[#090b10]/95 backdrop-blur-md items-center justify-between gap-8 sticky top-0 z-30">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={() => handleNav('explore')}
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-blue-400 transition-colors"
        >
          githubBob
        </button>

        {/* Zone 2: 5 single-line text nav links */}
        <nav className="flex items-center gap-7 text-sm font-medium text-slate-400">
          {(
            [
              ['explore', t.nav.explore],
              ['trending', t.nav.trending],
              ['developers', t.nav.developers],
              ['dashboard', t.nav.dashboard],
              ['editor', t.nav.editor],
            ] as [PageId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => handleNav(id)}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                activePage === id
                  ? 'text-white border-blue-500'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="relative shrink-0">
          {currentUser ? (
            <>
              <button
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-[#10141d] hover:border-slate-700 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors"
              >
                <Avatar src={currentUser.avatarUrl} alt={currentUser.displayName} size="xs" />
                <span>@{currentUser.username}</span>
              </button>

              {accountMenuOpen && (
                <div className="absolute end-0 mt-2 w-56 rounded-xl bg-[#10141d] border border-slate-800 shadow-xl py-1.5 z-50">
                  <button
                    onClick={() => handleNav('profile')}
                    className="w-full px-4 py-2 text-start text-sm text-slate-200 hover:bg-slate-800/70 flex items-center gap-2.5"
                  >
                    <UserIcon className="w-4 h-4 text-slate-400" />
                    <span>{t.nav.profile}</span>
                  </button>
                  <button
                    onClick={() => handleNav('repositories')}
                    className="w-full px-4 py-2 text-start text-sm text-slate-200 hover:bg-slate-800/70 flex items-center gap-2.5"
                  >
                    <FolderGit2 className="w-4 h-4 text-slate-400" />
                    <span>{t.nav.repositories}</span>
                  </button>
                  <button
                    onClick={() => handleNav('notifications')}
                    className="w-full px-4 py-2 text-start text-sm text-slate-200 hover:bg-slate-800/70 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2.5">
                      <Bell className="w-4 h-4 text-slate-400" />
                      <span>{t.nav.notifications}</span>
                    </span>
                    {unreadNotifications > 0 && (
                      <span className="text-xs font-mono text-blue-400 tabular-nums">
                        {unreadNotifications}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => handleNav('settings')}
                    className="w-full px-4 py-2 text-start text-sm text-slate-200 hover:bg-slate-800/70 flex items-center gap-2.5"
                  >
                    <Settings className="w-4 h-4 text-slate-400" />
                    <span>{t.nav.settings}</span>
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full px-4 py-2 text-start text-sm text-rose-400 hover:bg-slate-800/70 flex items-center gap-2.5"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t.nav.signOut}</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <button
              onClick={() => handleNav('auth')}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors"
            >
              {t.nav.signIn}
            </button>
          )}
        </div>
      </header>

      {/* Mobile Compact Header (< 56px) */}
      <header className="lg:hidden sticky top-0 z-30 h-13 px-4 border-b border-slate-800/80 bg-[#090b10]/95 backdrop-blur-md flex items-center justify-between gap-3">
        <button
          onClick={() => handleNav('explore')}
          className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          githubBob
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onToggleLang}
            className="min-h-[40px] px-2.5 rounded-lg border border-slate-800 bg-[#10141d] text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
          >
            {lang === 'en' ? 'العربية' : 'EN'}
          </button>
          {currentUser ? (
            <button
              onClick={() => handleNav('profile')}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center"
              aria-label={t.nav.profile}
            >
              <Avatar src={currentUser.avatarUrl} alt={currentUser.displayName} size="sm" />
            </button>
          ) : (
            <button
              onClick={() => handleNav('auth')}
              className="min-h-[40px] px-3 rounded-lg bg-blue-600 text-xs font-medium text-white whitespace-nowrap"
            >
              {t.nav.signIn}
            </button>
          )}
        </div>
      </header>

      {/* Main Workspace Canvas: Left Sidebar (Desktop) + Main Viewport */}
      <div className="flex-1 flex min-w-0">
        <aside className="hidden lg:flex w-60 shrink-0 flex-col justify-between border-e border-slate-800/80 bg-[#0c0f16] p-4">
          <div className="space-y-5">
            <button
              onClick={onOpenNewRepo}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t.nav.newRepo}</span>
            </button>

            <nav className="space-y-1">
              {sidebarItems.map((item) => {
                const active =
                  activePage === item.id ||
                  (activePage === 'repo' && item.id === 'repositories');
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-slate-800/80 text-white'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className={active ? 'text-blue-400' : 'text-slate-500'}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="text-xs font-mono text-blue-400 tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
            <button
              onClick={onToggleLang}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-800 bg-[#10141d] hover:border-slate-700 text-xs font-medium text-slate-300 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Globe2 className="w-3.5 h-3.5 text-blue-400" />
                <span>{lang === 'en' ? 'Language: English' : 'اللغة: العربية'}</span>
              </span>
              <span className="text-slate-500 font-mono">{lang.toUpperCase()}</span>
            </button>
            <div className="flex justify-center">
              <PWAInstallButton label={t.common.installApp} compact />
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0 pb-20 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Thumb Navigation Bar (5 destinations, 56px height) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#0c0f16]/95 backdrop-blur-md border-t border-slate-800/80 grid grid-cols-5 items-center pb-safe">
        {(
          [
            ['explore', t.nav.explore, Compass],
            ['repositories', t.nav.repositories, FolderGit2],
            ['editor', t.nav.editor, Code2],
            ['issues', t.nav.issues, GitPullRequest],
          ] as [PageId, string, typeof Compass][]
        ).map(([id, label, Icon]) => {
          const active = activePage === id;
          return (
            <button
              key={id}
              onClick={() => handleNav(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
                active ? 'text-blue-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium truncate max-w-[64px]">{label}</span>
            </button>
          );
        })}

        <button
          onClick={() => setMobileSheetOpen(true)}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-slate-400 relative"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-medium">{t.nav.menu}</span>
          {unreadNotifications > 0 && (
            <span className="absolute top-1.5 end-5 text-[10px] font-mono text-blue-400">
              {unreadNotifications}
            </span>
          )}
        </button>
      </nav>

      {/* Mobile Bottom Sheet Menu */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-[#10141d] border-t border-slate-800 p-5 pb-8 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-700 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <span className="text-base font-semibold text-white">githubBob</span>
              <button
                onClick={() => setMobileSheetOpen(false)}
                className="p-2 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <button
              onClick={() => {
                setMobileSheetOpen(false);
                onOpenNewRepo();
              }}
              className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{t.nav.newRepo}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              {sidebarItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-start flex items-center justify-between text-xs font-medium ${
                    activePage === item.id
                      ? 'border-blue-500/60 bg-blue-600/10 text-white'
                      : 'border-slate-800 bg-[#090b10] text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="font-mono text-blue-400">{item.badge}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <PWAInstallButton label={t.common.installApp} />
              {currentUser ? (
                <button
                  onClick={() => {
                    setMobileSheetOpen(false);
                    onSignOut();
                  }}
                  className="min-h-[44px] px-4 rounded-lg text-xs font-medium text-rose-400 hover:bg-slate-800"
                >
                  {t.nav.signOut}
                </button>
              ) : (
                <button
                  onClick={() => handleNav('auth')}
                  className="min-h-[44px] px-4 rounded-lg bg-slate-800 text-xs font-medium text-white"
                >
                  {t.nav.signIn}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
