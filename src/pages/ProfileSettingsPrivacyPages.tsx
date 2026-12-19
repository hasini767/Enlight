import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, Trash2, Trophy } from 'lucide-react';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/context.tsx';
import { GROUP_STYLES, GroupEmblem } from '../components/GroupEmblem.tsx';
import type { AgeGroup, LearningPreference } from '../../shared/types.ts';

export const ProfilePage: React.FC = () => {
  const { profile, setProfile, badges, quarterCup, navigate, notify } = useApp();
  const [nameInput, setNameInput] = useState(profile?.displayName ?? '');

  if (!profile) return null;

  const myGroup = quarterCup?.groups.find((g) => g.id === profile.groupId);
  const isReigningChamp = quarterCup?.previousChampionGroupId === profile.groupId;
  const isLeading = quarterCup?.leadingGroupId === profile.groupId;
  const groupStyle = myGroup ? GROUP_STYLES[myGroup.accent] : GROUP_STYLES.indigo;

  const handleSaveName = async () => {
    if (!nameInput.trim()) return;
    try {
      const res = await api.updateProfile({ displayName: nameInput.trim() });
      setProfile(res.profile);
      notify('Display name updated.', 'success');
    } catch {
      notify('Could not update display name.', 'warning');
    }
  };

  const handleSwitchAgeGroup = async (next: AgeGroup) => {
    try {
      const res = await api.updateProfile({ ageGroup: next });
      setProfile(res.profile);
      notify(`Switched curriculum to ${next === 'under_14' ? 'Below 14' : '14 and above'}.`, 'success');
    } catch {
      notify('Could not switch track.', 'warning');
    }
  };

  const togglePref = async (pref: LearningPreference) => {
    const exists = profile.preferences.includes(pref);
    const next = exists
      ? profile.preferences.length > 1
        ? profile.preferences.filter((p) => p !== pref)
        : profile.preferences
      : [...profile.preferences, pref];
    try {
      const res = await api.updateProfile({ preferences: next });
      setProfile(res.profile);
    } catch {
      notify('Could not save learning preference.', 'warning');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">{profile.learnerTitle}</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            {profile.displayName}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            @{profile.username} · Private email: {profile.emailMasked ?? 'Hidden'} · Private age category:{' '}
            {profile.ageGroup === 'under_14' ? 'Below 14' : '14 and above'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('settings')}
          className="self-start sm:self-auto px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold cursor-pointer"
        >
          Accessibility &amp; settings
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'XP', value: profile.xp },
          { label: 'Level', value: profile.level },
          { label: 'Streak', value: `${profile.streakDays}d` },
          { label: 'Badges', value: `${profile.achievements.length}/${badges.length}` },
        ].map((item) => (
          <div key={item.label} className="glass-panel rounded-3xl p-5">
            <div className="text-xs text-slate-500 dark:text-slate-400">{item.label}</div>
            <div className="font-display text-2xl font-bold tabular-nums mt-1">{item.value}</div>
          </div>
        ))}
      </div>

      {/* Edit basics */}
      <div className="glass-panel rounded-3xl p-6 space-y-6">
        <h2 className="font-display text-xl font-bold">Profile details</h2>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            aria-label="Display name"
            className="flex-1 max-w-sm px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <button
            type="button"
            onClick={() => void handleSaveName()}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer self-start"
          >
            Save name
          </button>
        </div>

        {/* Your Balanced Group & Quarter Cup Trophy */}
        <div className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${groupStyle.borderClass} ${groupStyle.softBgClass}`}>
          <div className="flex items-center gap-4">
            <GroupEmblem
              groupId={profile.groupId}
              accent={myGroup?.accent}
              size="lg"
              showTrophy={isReigningChamp || isLeading}
            />
            <div className="space-y-0.5">
              <div className={`text-xs font-mono uppercase tracking-wide ${groupStyle.textClass}`}>
                Assigned balanced group
              </div>
              <div className="font-display text-xl font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>{myGroup?.name ?? 'Your Group'}</span>
                {(isReigningChamp || isLeading) && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-300">
                    <Trophy className="w-3.5 h-3.5" />
                    {isReigningChamp ? 'Quarter Cup Holder' : 'Leading Cup'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {myGroup?.motto ? `${myGroup.motto} · ` : ''}
                {myGroup ? `${myGroup.memberCount} students · ` : ''}
                Your private contribution: <strong className="tabular-nums">{profile.groupContributedXp.toLocaleString()} XP</strong>
                {profile.quarterTrophiesWon > 0 && ` · ${profile.quarterTrophiesWon} Quarter ${profile.quarterTrophiesWon === 1 ? 'Trophy' : 'Trophies'}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('groups')}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-white/[0.15] bg-white/80 dark:bg-white/[0.06] text-xs font-semibold text-slate-900 dark:text-white hover:border-cyan-400/50 cursor-pointer whitespace-nowrap"
          >
            Standings
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">Private curriculum category</p>
          <div className="flex flex-wrap gap-2">
            {([
              { id: 'under_14', label: 'Below 14' },
              { id: '14_plus', label: '14 and above' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => void handleSwitchAgeGroup(opt.id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  profile.ageGroup === opt.id
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">Learning preferences</p>
          <div className="flex flex-wrap gap-2">
            {(['visual', 'audio', 'reading', 'stories', 'practice', 'short_videos'] as LearningPreference[]).map((p) => {
              const active = profile.preferences.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => void togglePref(p)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {p.replace('_', ' ')}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { profile, setProfile, theme, toggleTheme, logout, notify } = useApp();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!profile) return null;

  const patchSetting = async (patch: Partial<typeof profile.settings>) => {
    try {
      const res = await api.updateProfile({ settings: { ...profile.settings, ...patch } });
      setProfile(res.profile);
      notify('Settings saved.', 'success');
    } catch {
      notify('Could not update setting.', 'warning');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await api.deleteAccount();
      await logout();
    } catch {
      notify('Could not delete account right now.', 'warning');
    }
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Preferences &amp; accessibility</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
          Settings
        </h1>
      </div>

      <div className="glass-panel rounded-3xl p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold">Appearance</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Switch between serene light and deep navy dark mode.</div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer capitalize"
          >
            {theme} mode
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-sm font-semibold">Text size</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Adjust reading scale comfortably across lessons.</div>
          </div>
          <div className="flex gap-1.5">
            {(['default', 'large', 'xlarge'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => void patchSetting({ fontScale: sz })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer capitalize ${
                  profile.settings.fontScale === sz ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {sz === 'xlarge' ? 'XL' : sz}
              </button>
            ))}
          </div>
        </div>

        {[
          {
            key: 'reducedMotion' as const,
            title: 'Reduced motion',
            desc: 'Minimize animations and smooth scrolling transitions.',
          },
          {
            key: 'captionsEnabled' as const,
            title: 'Captions & transcript by default',
            desc: 'Keep synchronized text visible during audio and video lessons.',
          },
          {
            key: 'pauseStreakReminders' as const,
            title: 'Pause streak reminders',
            desc: 'Take healthy rest days without guilt or streak pressure.',
          },
          {
            key: 'shortFormModeAllowed' as const,
            title: 'Allow optional quick-cut mode',
            desc: 'Show the energetic short-form recap format alongside calm video lessons.',
          },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-sm font-semibold">{item.title}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</div>
            </div>
            <button
              type="button"
              onClick={() => void patchSetting({ [item.key]: !profile.settings[item.key] })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                profile.settings[item.key]
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {profile.settings[item.key] ? 'On' : 'Off'}
            </button>
          </div>
        ))}
      </div>

      {/* Danger zone */}
      <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-[#111A2E] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Trash2 className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Delete account</h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Removes your profile, progress history, and saved learning notes permanently.
            </p>
          </div>
        </div>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="px-4 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold cursor-pointer"
          >
            Delete my account
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleDeleteAccount()}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              Confirm permanent deletion
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  const { navigate } = useApp();
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="glass-panel rounded-3xl p-7 md:p-9 space-y-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Privacy, Safety &amp; Guardian Notice
          </h1>
        </div>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Minimal data collection</h2>
          <p>
            enlight stores only the age category you select (Below 14 or 14 and above)—never a date of birth. Email addresses and age categories are kept private and are never exposed publicly.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Safety for learners under 14</h2>
          <p>
            There are no public student-to-student chat rooms, individual XP leaderboards, ads, or randomized reward boxes. Students are sorted randomly into five equally sized groups and can view only their own personal XP plus aggregate group totals. Parents and guardians can turn off the optional quick-cut engagement format inside Settings or any lesson media tab.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Educational neutrality &amp; sources</h2>
          <p>
            Politics and Current Affairs lessons present multiple viewpoints neutrally, avoid endorsing parties or candidates, distinguish facts from opinions and uncertainty, and display source/date metadata.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Uploaded documents &amp; account deletion</h2>
          <p>
            PDF, DOCX, and text files uploaded to Document Studio are processed privately in server memory without publishing them publicly. You can delete your account and associated learning records at any time from Settings.
          </p>
        </section>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            Back to enlight home
          </button>
        </div>
      </div>
    </div>
  );
};

export const NotFoundPage: React.FC = () => {
  const { navigate } = useApp();
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center space-y-4">
      <div className="font-mono text-sm text-indigo-600 dark:text-indigo-400">404</div>
      <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Page not found</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md">
        We could not locate that view. Head back to your learning dashboard or home page.
      </p>
      <button
        type="button"
        onClick={() => navigate('dashboard')}
        className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
      >
        Return to dashboard
      </button>
    </div>
  );
};
