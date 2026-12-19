import React from 'react';
import { Award, CheckCircle2, Lock, Trophy } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../lib/context.tsx';
import { GROUP_STYLES, GroupEmblem } from '../components/GroupEmblem.tsx';

export const ProgressPage: React.FC = () => {
  const { profile, subjects, lessons, navigate, theme } = useApp();
  if (!profile) return null;

  const subjectChartData = subjects.map((sub) => {
    const subLessons = lessons.filter((l) => l.subjectId === sub.id);
    const mastery =
      subLessons.length > 0
        ? Math.round(
            subLessons.reduce((acc, l) => acc + (profile.progress[l.id]?.masteryPercent ?? 0), 0) /
              subLessons.length,
          )
        : 0;
    return { subject: sub.name.length > 10 ? sub.name.slice(0, 9) + '…' : sub.name, mastery };
  });

  const progressEntries = Object.values(profile.progress);
  const completedCount = progressEntries.filter((p) => p.completed).length;
  const overallMastery =
    progressEntries.length > 0
      ? Math.round(progressEntries.reduce((acc, p) => acc + p.masteryPercent, 0) / progressEntries.length)
      : 0;
  const avgQuizScore =
    profile.assessments.length > 0
      ? Math.round(profile.assessments.reduce((acc, a) => acc + a.percent, 0) / profile.assessments.length)
      : 0;

  const missedSet = Array.from(new Set(progressEntries.flatMap((p) => p.missedConcepts)));

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Progress analytics</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
          Your growth over time
        </h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Overall mastery', value: `${overallMastery}%` },
          { label: 'Lessons completed', value: `${completedCount}` },
          { label: 'Quiz accuracy', value: `${avgQuizScore}%` },
          { label: 'Time spent', value: `${profile.weeklyMinutes} min` },
        ].map((kpi) => (
          <div key={kpi.label} className="glass-panel rounded-3xl p-5">
            <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
            <div className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Mastery Chart */}
      <div className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Mastery by subject</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Current streak: {profile.streakDays}d · Longest: {profile.longestStreakDays}d
          </span>
        </div>

        {progressEntries.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-semibold">No chart data yet.</p>
            <p className="text-xs text-slate-500">Complete your first lesson or quiz to visualize subject mastery here.</p>
            <button
              type="button"
              onClick={() => navigate('learn')}
              className="mt-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
            >
              Browse lessons
            </button>
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData} margin={{ top: 10, right: 16, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1E293B' : '#E2E8F0'} vertical={false} />
                <XAxis
                  dataKey="subject"
                  tick={{ fill: theme === 'dark' ? '#94A3B8' : '#475569', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: theme === 'dark' ? '#94A3B8' : '#475569', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0F172A' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#334155' : '#E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="mastery" fill="#3B5BFF" radius={[6, 6, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Review concepts & assessment log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Concepts to revisit gently</h3>
          {missedSet.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">You have no flagged concepts waiting right now.</p>
          ) : (
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {missedSet.map((c) => (
                <li key={c} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                  <span>{c}</span>
                  <button
                    type="button"
                    onClick={() => navigate('practice')}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Practice
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Recent check-ins</h3>
          {profile.assessments.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Submit a practice quiz to track your check-in history.</p>
          ) : (
            <ul className="space-y-2.5">
              {profile.assessments.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0 text-sm">
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">{a.lessonTitle}</span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                    {a.percent}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export const AchievementsPage: React.FC = () => {
  const { badges, profile, quarterCup, navigate } = useApp();
  if (!profile) return null;

  const unlockedMap = new Map(profile.achievements.map((a) => [a.badgeId, a]));
  const myGroup = quarterCup?.groups.find((g) => g.id === profile.groupId);
  const isChamp = quarterCup?.previousChampionGroupId === profile.groupId;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
          {profile.achievements.length} of {badges.length} badges earned · {profile.xp} XP
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
          Achievements &amp; trophies
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          No loot boxes and no individual student rankings—just calm milestones and your group&apos;s Quarter Cup trophy.
        </p>
      </div>

      {/* Quarter Cup Trophy Showcase */}
      {myGroup && (
        <div
          className={`glass-panel rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border ${
            isChamp ? 'border-amber-400/45 bg-amber-500/[0.06]' : GROUP_STYLES[myGroup.accent].borderClass
          }`}
        >
          <div className="flex items-center gap-4">
            <GroupEmblem groupId={myGroup.id} accent={myGroup.accent} size="lg" showTrophy={isChamp} />
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wide text-amber-600 dark:text-amber-300">
                <Trophy className="w-3.5 h-3.5" />
                <span>Quarter Cup · {quarterCup?.quarterLabel}</span>
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {isChamp
                  ? `${myGroup.name} holds the reigning trophy`
                  : `${myGroup.name} · ${profile.quarterTrophiesWon} ${profile.quarterTrophiesWon === 1 ? 'Trophy' : 'Trophies'} earned`}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                {isChamp
                  ? 'Displayed proudly in your header and achievement archive until the next quarter closes.'
                  : 'Keep earning XP this quarter to lift your group into first place and claim the trophy.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('groups')}
            className="self-start sm:self-auto px-4 py-2 rounded-xl border border-slate-300 dark:border-white/[0.15] bg-white/80 dark:bg-white/[0.05] text-xs font-semibold text-slate-900 dark:text-white hover:border-amber-400/50 cursor-pointer whitespace-nowrap"
          >
            View standings
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {badges.map((badge) => {
          const earned = unlockedMap.get(badge.id);
          const isTrophyBadge = badge.id === 'badge-quarter-cup';
          return (
            <div
              key={badge.id}
              className={`rounded-2xl border p-6 space-y-3 ${
                earned
                  ? isTrophyBadge
                    ? 'border-amber-400/60 dark:border-amber-400/50 bg-amber-50/50 dark:bg-amber-950/20'
                    : 'border-indigo-300 dark:border-indigo-800 bg-white dark:bg-[#111A2E]'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    earned
                      ? isTrophyBadge
                        ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950'
                        : 'bg-indigo-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {earned ? (
                    isTrophyBadge ? <Trophy className="w-5 h-5" /> : <Award className="w-5 h-5" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                </div>
                {earned ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Earned
                  </span>
                ) : (
                  <span className="text-xs text-slate-500 dark:text-slate-400">{badge.requirement}</span>
                )}
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">{badge.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{badge.description}</p>
              </div>
              {earned && (
                <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {earned.note}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
