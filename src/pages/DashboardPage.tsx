import React from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileUp,
  RotateCcw,
  Target,
  Trophy,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/context.tsx';
import { FactCard } from '../components/FactCard.tsx';
import { GROUP_STYLES, GroupEmblem } from '../components/GroupEmblem.tsx';

export const DashboardPage: React.FC = () => {
  const { profile, subjects, lessons, badges, facts, quarterCup, navigate, setProfile, notify } = useApp();

  if (!profile) return null;

  const myGroup = quarterCup?.groups.find((g) => g.id === profile.groupId);
  const rankedGroups = quarterCup
    ? [...quarterCup.groups].sort((a, b) => b.quarterXp - a.quarterXp)
    : [];
  const myGroupRank = myGroup ? rankedGroups.findIndex((g) => g.id === myGroup.id) + 1 : null;
  const isChamp = quarterCup?.previousChampionGroupId === profile.groupId;
  const isLeader = quarterCup?.leadingGroupId === profile.groupId;
  const groupStyle = myGroup ? GROUP_STYLES[myGroup.accent] : GROUP_STYLES.indigo;

  const completedCount = Object.values(profile.progress).filter((p) => p.completed).length;
  const continueLesson =
    lessons.find((l) => profile.progress[l.id] && !profile.progress[l.id].completed) || lessons[0];
  const recommendedLesson =
    lessons.find((l) => !profile.progress[l.id]?.completed && l.id !== continueLesson?.id) || lessons[1] || lessons[0];
  const reviewLesson = lessons.find((l) => (profile.progress[l.id]?.missedConcepts?.length ?? 0) > 0);
  const weeklyPercent = Math.min(100, Math.round((profile.weeklyMinutes / Math.max(1, profile.weeklyGoalMinutes)) * 100));

  const handleDailyChallenge = async () => {
    try {
      const res = await api.completeDailyChallenge();
      setProfile(res.profile);
      notify('Daily curiosity challenge completed (+35 XP)!', 'success');
    } catch {
      notify('Could not update daily challenge right now.', 'warning');
    }
  };

  return (
    <div className="space-y-8">
      {/* Greeting Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {profile.learnerTitle}
            {profile.isDemoMode && ' · Demo mode'}
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight luminous-text mt-1">
            Welcome back, {profile.displayName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Steady curiosity beats rushing. Pick up right where you left off.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('studio')}
            className="glass-panel inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-cyan-400/50 cursor-pointer whitespace-nowrap"
          >
            <FileUp className="w-4 h-4" />
            Upload PDF
          </button>
          {continueLesson && (
            <button
              type="button"
              onClick={() => navigate('lesson', { lessonId: continueLesson.id, tab: 'explain' })}
              className="btn-futuristic inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Continue learning
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Current streak', value: `${profile.streakDays} days`, sub: profile.settings.pauseStreakReminders ? 'Reminders paused' : `Best: ${profile.longestStreakDays} days` },
          { label: 'XP & Level', value: `${profile.xp} XP`, sub: `Level ${profile.level}` },
          { label: 'Lessons completed', value: `${completedCount} / ${lessons.length}`, sub: 'Across active track' },
          { label: 'Weekly focus', value: `${profile.weeklyMinutes} min`, sub: `${weeklyPercent}% of ${profile.weeklyGoalMinutes} min goal` },
        ].map((metric) => (
          <div
            key={metric.label}
            className="glass-panel glass-panel-hover rounded-3xl p-5"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{metric.label}</div>
            <div className="font-display text-2xl md:text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-1.5">
              {metric.value}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">{metric.sub}</div>
          </div>
        ))}
      </div>

      {/* Primary Focus Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {continueLesson && (
          <div className="lg:col-span-7 glass-panel glass-panel-hover rounded-3xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Continue learning · {continueLesson.subjectName} · {continueLesson.estimatedMinutes} min
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {continueLesson.title}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {continueLesson.subtitle}
              </p>
              <div className="pt-2">
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
                  <span>Topic mastery</span>
                  <span>{profile.progress[continueLesson.id]?.masteryPercent ?? 0}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                    style={{ width: `${profile.progress[continueLesson.id]?.masteryPercent ?? 0}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('lesson', { lessonId: continueLesson.id, tab: 'explain' })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                Resume lesson
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('lesson', { lessonId: continueLesson.id, tab: 'visual' })}
                className="text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
              >
                Jump to diagrams
              </button>
            </div>
          </div>
        )}

        {/* Daily Challenge */}
        <div className="lg:col-span-5 glass-panel glass-panel-hover rounded-3xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-amber-600 dark:text-amber-400">
              Daily curiosity challenge · +35 XP
            </div>
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Explain one concept in your own words
            </h3>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {profile.ageGroup === 'under_14'
                ? 'Think of one thing in your kitchen or park that uses fractions or the water cycle—and describe it out loud.'
                : 'Pick a headline you read today and separate one verifiable fact from one value judgment.'}
            </p>
          </div>
          {profile.dailyChallengeCompleted ? (
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              Completed for today
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleDailyChallenge()}
              className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              Mark reflection done
            </button>
          )}
        </div>
      </div>

      {/* Your Group Standing */}
      {myGroup && (
        <div className={`glass-panel glass-panel-hover rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border ${groupStyle.borderClass}`}>
          <div className="flex items-center gap-4 min-w-0">
            <GroupEmblem
              groupId={myGroup.id}
              accent={myGroup.accent}
              size="md"
              showTrophy={isChamp || isLeader}
            />
            <div className="min-w-0">
              <div className={`text-xs font-mono uppercase tracking-wide ${groupStyle.textClass}`}>
                {quarterCup?.quarterLabel ?? 'Quarter Cup'} · #{myGroupRank} of 5
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {myGroup.name}
                </span>
                {(isChamp || isLeader) && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-300">
                    <Trophy className="w-3.5 h-3.5" />
                    {isChamp ? 'Reigning Cup' : 'Leading'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                {myGroup.quarterXp.toLocaleString()} group XP · Your contribution: +{profile.groupContributedXp.toLocaleString()} XP
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('groups')}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white/75 dark:bg-white/[0.05] text-xs font-semibold text-slate-900 dark:text-white hover:border-cyan-400/50 cursor-pointer whitespace-nowrap"
          >
            Group overlap
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Learn something new', icon: BookOpen, onClick: () => navigate('learn') },
          { label: 'Practice quiz', icon: Target, onClick: () => navigate('practice') },
          {
            label: 'Review mistakes',
            icon: RotateCcw,
            onClick: () =>
              reviewLesson
                ? navigate('lesson', { lessonId: reviewLesson.id, tab: 'practice' })
                : navigate('practice'),
          },
          { label: 'View progress', icon: BarChart3, onClick: () => navigate('progress') },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="flex items-center gap-3 p-4 glass-panel glass-panel-hover rounded-2xl hover:border-indigo-400 dark:hover:border-indigo-600 text-left text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
            >
              <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>{action.label}</span>
            </button>
          );
        })}
      </div>

      {/* Progress by Subject & Random Fact */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 glass-panel glass-panel-hover rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Progress by subject</h2>
            <button
              type="button"
              onClick={() => navigate('learn')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              All subjects
            </button>
          </div>
          <div className="space-y-4">
            {subjects.map((sub) => {
              const subLessons = lessons.filter((l) => l.subjectId === sub.id);
              const mastery =
                subLessons.length > 0
                  ? Math.round(
                      subLessons.reduce((acc, l) => acc + (profile.progress[l.id]?.masteryPercent ?? 0), 0) /
                        subLessons.length,
                    )
                  : 0;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => navigate('learn', { subjectId: sub.id })}
                  className="w-full text-left group cursor-pointer"
                >
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      {sub.name}
                    </span>
                    <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {mastery}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all"
                      style={{ width: `${mastery}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 flex">
          <div className="w-full">
            <FactCard
              facts={facts}
              compact
              onLearnMore={(lessonId) => navigate('lesson', { lessonId, tab: 'explain' })}
            />
          </div>
        </div>
      </div>

      {/* Recommended & Recent Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {recommendedLesson && (
          <div className="lg:col-span-6 glass-panel glass-panel-hover rounded-3xl p-6 space-y-3">
            <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Recommended next · {recommendedLesson.subjectName}
            </div>
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {recommendedLesson.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {recommendedLesson.summary}
            </p>
            <button
              type="button"
              onClick={() => navigate('lesson', { lessonId: recommendedLesson.id, tab: 'explain' })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline pt-1 cursor-pointer"
            >
              Start lesson
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="lg:col-span-6 glass-panel glass-panel-hover rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">Recent achievements</h3>
            <button
              type="button"
              onClick={() => navigate('achievements')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          {profile.achievements.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Complete your first lesson or diagram check to unlock your opening badge.
            </p>
          ) : (
            <ul className="space-y-3">
              {profile.achievements.slice(0, 3).map((ach) => {
                const badge = badges.find((b) => b.id === ach.badgeId);
                const isTrophy = badge?.id === 'badge-quarter-cup';
                return (
                  <li key={ach.badgeId} className="flex items-start gap-3">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isTrophy
                          ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950'
                          : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {isTrophy ? <Trophy className="w-4 h-4" /> : <Award className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {badge?.title ?? 'Milestone earned'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{ach.note}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
