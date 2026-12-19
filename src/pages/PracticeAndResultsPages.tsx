import React from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Target } from 'lucide-react';
import { useApp } from '../lib/context.tsx';

export const PracticeHubPage: React.FC = () => {
  const { lessons, profile, navigate } = useApp();
  if (!profile) return null;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Practice arena</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
          Build lasting understanding
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Practice rewards persistence, reflection, and retries—never speed alone.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {lessons.map((lesson) => {
          const prog = profile.progress[lesson.id];
          return (
            <div
              key={lesson.id}
              className="glass-panel rounded-3xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {lesson.subjectName} · {lesson.questions.length} questions · Best: {prog?.bestScore ?? 0}%
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{lesson.title}</h2>
                {prog?.missedConcepts && prog.missedConcepts.length > 0 && (
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    Needs another look: {prog.missedConcepts.join(', ')}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('lesson', { lessonId: lesson.id, tab: 'practice' })}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5" />
                  Start practice
                </button>
                <button
                  type="button"
                  onClick={() => navigate('lesson', { lessonId: lesson.id, tab: 'explain' })}
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
                >
                  Review explanation
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AssessmentResultsPage: React.FC = () => {
  const { latestAssessment, profile, navigate } = useApp();
  const assessment = latestAssessment ?? profile?.assessments[0] ?? null;

  if (!assessment) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
        <h1 className="font-display text-2xl font-bold">No assessments yet</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Finish a lesson practice quiz to view strengths, areas to review, and XP earned.
        </p>
        <button
          type="button"
          onClick={() => navigate('practice')}
          className="mt-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
        >
          Go to practice
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="glass-panel rounded-3xl p-7 md:p-9 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Assessment check-in · +{assessment.xpEarned} XP
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            {assessment.lessonTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {assessment.encouragement}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 py-5 border-y border-slate-100 dark:border-slate-800 text-center">
          <div>
            <div className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {assessment.score}/{assessment.total}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Score</div>
          </div>
          <div>
            <div className="font-display text-3xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
              {assessment.percent}%
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Topic mastery</div>
          </div>
          <div>
            <div className="font-display text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              +{assessment.xpEarned}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">XP earned</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 p-4 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              Strengths
            </div>
            {assessment.strengths.length > 0 ? (
              <ul className="text-sm text-emerald-950 dark:text-emerald-100 space-y-1">
                {assessment.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80">Try switching explanation styles to lock in your first concept.</p>
            )}
          </div>

          <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 p-4 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <RotateCcw className="w-4 h-4" />
              Areas to review
            </div>
            {assessment.areasToReview.length > 0 ? (
              <ul className="text-sm text-amber-950 dark:text-amber-100 space-y-1">
                {assessment.areasToReview.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-amber-900/80 dark:text-amber-200/80">Everything on this topic looks solid right now.</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('lesson', { lessonId: assessment.lessonId, tab: 'practice' })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Review mistakes
          </button>

          {assessment.recommendedNextLessonId ? (
            <button
              type="button"
              onClick={() => navigate('lesson', { lessonId: assessment.recommendedNextLessonId!, tab: 'explain' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              Next recommended lesson
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
            >
              Back to dashboard
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
