import React from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  FileUp,
  Home,
  LogOut,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  Trophy,
  User,
} from 'lucide-react';
import { useApp, type AppRoute } from '../lib/context.tsx';
import { GROUP_STYLES, GroupEmblem } from './GroupEmblem.tsx';

interface AppShellProps {
  children: React.ReactNode;
}

const DESKTOP_NAV: { route: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { route: 'dashboard', label: 'Home', icon: Home },
  { route: 'learn', label: 'Learn', icon: BookOpen },
  { route: 'studio', label: 'Doc Studio', icon: FileUp },
  { route: 'practice', label: 'Practice', icon: Target },
  { route: 'groups', label: 'Groups', icon: Trophy },
  { route: 'progress', label: 'Progress', icon: BarChart3 },
  { route: 'achievements', label: 'Achievements', icon: Award },
  { route: 'profile', label: 'Profile', icon: User },
];

const MOBILE_NAV: { route: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { route: 'dashboard', label: 'Home', icon: Home },
  { route: 'learn', label: 'Learn', icon: BookOpen },
  { route: 'groups', label: 'Groups', icon: Trophy },
  { route: 'practice', label: 'Practice', icon: Target },
  { route: 'profile', label: 'Profile', icon: User },
];

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { route, navigate, profile, quarterCup, theme, toggleTheme, searchQuery, setSearchQuery, logout } = useApp();
  const myGroup = profile ? quarterCup?.groups.find((g) => g.id === profile.groupId) : undefined;
  const holdsTrophy = Boolean(
    profile &&
      quarterCup &&
      (profile.groupId === quarterCup.previousChampionGroupId || profile.groupId === quarterCup.leadingGroupId),
  );
  const isReigningChamp = Boolean(profile && quarterCup && profile.groupId === quarterCup.previousChampionGroupId);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('learn');
  };

  return (
    <div className="min-h-screen flex spatial-canvas text-slate-900 dark:text-slate-100">
      {/* Frosted Sky-Blue / Obsidian Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-blue-200/75 dark:border-white/[0.08] bg-white/82 dark:bg-[#060A16]/85 backdrop-blur-2xl px-4 py-6 z-20">
        <button
          type="button"
          onClick={() => navigate('landing')}
          title="Back to enlight front page"
          className="flex items-center gap-3 px-3 mb-8 text-left cursor-pointer focus-visible:outline-none group"
        >
          <span className="w-8 h-8 rounded-xl btn-futuristic text-white font-display font-bold flex items-center justify-center text-lg">
            e
          </span>
          <span className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-white group-hover:text-cyan-300 transition-colors">
            enlight
          </span>
        </button>

        <nav aria-label="Main navigation" className="space-y-1 flex-1">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              route === item.route ||
              (item.route === 'learn' && route === 'lesson') ||
              (item.route === 'practice' && route === 'assessment');
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => navigate(item.route)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer whitespace-nowrap border ${
                  active
                    ? 'bg-blue-500/12 dark:bg-gradient-to-r dark:from-indigo-500/20 dark:to-cyan-500/10 border-blue-500/25 dark:border-cyan-400/25 text-blue-800 dark:text-white font-semibold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-blue-50/75 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-700 dark:text-cyan-300' : ''}`} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 mt-4 border-t border-slate-200/80 dark:border-white/[0.08] space-y-1">
          <button
            type="button"
            onClick={() => navigate('settings')}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Settings</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('privacy')}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Privacy &amp; safety</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-10">
        {/* Top Command Header */}
        <header className="sticky top-0 z-30 h-16 px-4 md:px-8 border-b border-blue-200/75 dark:border-white/[0.08] bg-white/78 dark:bg-[#040711]/75 backdrop-blur-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-white cursor-pointer"
            >
              enlight
            </button>
          </div>

          <form onSubmit={handleSearchSubmit} className="hidden sm:flex items-center max-w-md flex-1">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search lessons or topics..."
                aria-label="Search lessons or topics"
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-slate-100/70 dark:bg-white/[0.04] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 focus:border-cyan-400/50"
              />
            </div>
          </form>

          <div className="flex items-center gap-2.5 shrink-0">
            {profile && (
              <span className="hidden xl:inline font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                {profile.ageGroup === 'under_14' ? 'Under 14' : '14+'} · Lvl {profile.level} · {profile.xp} XP
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/[0.1] bg-white/70 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:border-cyan-400/40 cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            {profile && (
              <button
                type="button"
                onClick={() => navigate('groups')}
                aria-label={`View ${myGroup?.name ?? 'group'} standings`}
                title={
                  isReigningChamp
                    ? `${myGroup?.name} — Reigning Quarter Cup Champion`
                    : holdsTrophy
                      ? `${myGroup?.name} — Currently Leading Quarter Cup`
                      : `${myGroup?.name ?? 'Your group'} standings`
                }
                className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border bg-white/80 dark:bg-white/[0.04] hover:border-cyan-400/50 transition-colors cursor-pointer whitespace-nowrap ${
                  myGroup ? GROUP_STYLES[myGroup.accent].borderClass : 'border-slate-200 dark:border-white/[0.1]'
                }`}
              >
                <GroupEmblem
                  groupId={profile.groupId}
                  accent={myGroup?.accent}
                  size="xs"
                  showTrophy={false}
                />
                <span className="hidden sm:inline text-xs font-semibold text-slate-900 dark:text-white">
                  {myGroup ? GROUP_STYLES[myGroup.accent].shortName : 'Group'}
                </span>
                {holdsTrophy && (
                  <Trophy
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isReigningChamp ? 'text-amber-500 dark:text-amber-300' : 'text-cyan-500 dark:text-cyan-300'
                    }`}
                    aria-label={isReigningChamp ? 'Reigning Quarter Cup Trophy' : 'Quarter Cup pace leader'}
                  />
                )}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 md:px-8 py-7 md:py-9">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#060A16]/95 backdrop-blur-xl flex items-center justify-around px-2"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = route === item.route || (item.route === 'learn' && route === 'lesson');
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => navigate(item.route)}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] py-1 text-[11px] font-medium cursor-pointer ${
                active ? 'text-indigo-600 dark:text-cyan-300' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
