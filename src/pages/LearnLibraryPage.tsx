import React from 'react';
import { ArrowRight, FileText, FileUp } from 'lucide-react';
import { useApp } from '../lib/context.tsx';

export const LearnLibraryPage: React.FC = () => {
  const { subjects, lessons, profile, searchQuery, setSearchQuery, activeSubjectFilter, navigate } = useApp();

  const [selectedSubject, setSelectedSubject] = React.useState<string>(activeSubjectFilter || 'all');

  React.useEffect(() => {
    setSelectedSubject(activeSubjectFilter || 'all');
  }, [activeSubjectFilter]);

  const filteredLessons = lessons.filter((l) => {
    const matchesSub =
      selectedSubject === 'all' ||
      (selectedSubject === 'custom' ? Boolean(l.isCustomDocumentLesson) : l.subjectId === selectedSubject);
    const q = searchQuery.trim().toLowerCase();
    const matchesQ =
      !q ||
      l.title.toLowerCase().includes(q) ||
      l.subjectName.toLowerCase().includes(q) ||
      l.summary.toLowerCase().includes(q);
    return matchesSub && matchesQ;
  });

  const hasCustom = lessons.some((l) => l.isCustomDocumentLesson);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {profile?.ageGroup === 'under_14' ? 'Below 14 curriculum' : '14 and above curriculum'}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Explore subjects &amp; lessons
          </h1>
        </div>

        <button
          type="button"
          onClick={() => navigate('studio')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap self-start md:self-auto"
        >
          <FileUp className="w-4 h-4" />
          Convert PDF / Document
        </button>
      </div>

      {/* Subject filter controls */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedSubject('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            selectedSubject === 'all'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
          }`}
        >
          All subjects ({subjects.length})
        </button>
        {subjects.map((sub) => (
          <button
            key={sub.id}
            type="button"
            onClick={() => setSelectedSubject(sub.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              selectedSubject === sub.id
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
            }`}
          >
            {sub.name}
          </button>
        ))}
        {hasCustom && (
          <button
            type="button"
            onClick={() => setSelectedSubject('custom')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              selectedSubject === 'custom'
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
            }`}
          >
            Uploaded docs
          </button>
        )}
      </div>

      {/* Lessons grid */}
      {filteredLessons.length === 0 ? (
        <div className="glass-panel glass-panel-hover rounded-3xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-white">No lessons match that filter yet.</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">Clear your search or convert your own PDF handout in Document Studio.</p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setSelectedSubject('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={() => navigate('studio')}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
            >
              Open Document Studio
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredLessons.map((lesson) => {
            const prog = profile?.progress[lesson.id];
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => navigate('lesson', { lessonId: lesson.id, tab: 'explain' })}
                className="text-left glass-panel glass-panel-hover rounded-3xl p-6 flex flex-col justify-between gap-5 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {lesson.isCustomDocumentLesson && <FileText className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />}
                      {lesson.subjectName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lesson.estimatedMinutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{lesson.difficulty}</span>
                  </div>

                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white leading-snug">
                    {lesson.title}
                  </h2>

                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {lesson.summary}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{prog?.completed ? 'Completed' : prog ? 'In progress' : 'Ready to start'}</span>
                    <span>{prog?.masteryPercent ?? 0}% mastery</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${prog?.masteryPercent ?? 0}%` }}
                    />
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                    Open lesson
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
