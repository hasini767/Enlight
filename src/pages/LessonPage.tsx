import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  Lightbulb,
  Network,
  RefreshCw,
  Target,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { useApp, type LessonTab } from '../lib/context.tsx';
import type { ExplanationContent, ExplanationStyle, LessonStory, QuizQuestion } from '../../shared/types.ts';
import { DiagramRenderer } from '../components/DiagramRenderer.tsx';
import { AudioVideoPlayer } from '../components/AudioVideoPlayer.tsx';

const STYLES: { id: ExplanationStyle; label: string }[] = [
  { id: 'simple', label: 'Simple' },
  { id: 'story', label: 'Story-based' },
  { id: 'visual', label: 'Visual' },
  { id: 'real_world', label: 'Real-world' },
  { id: 'step_by_step', label: 'Step-by-step' },
  { id: 'exam_focused', label: 'Exam-focused' },
];

export const LessonPage: React.FC = () => {
  const {
    lessons,
    activeLessonId,
    activeLessonTab,
    profile,
    setProfile,
    setLatestAssessment,
    addLesson,
    navigate,
    notify,
  } = useApp();

  const lesson = lessons.find((l) => l.id === activeLessonId) ?? lessons[0];
  const [tab, setTab] = useState<LessonTab>(activeLessonTab);
  const [style, setStyle] = useState<ExplanationStyle>('simple');
  const [explanation, setExplanation] = useState<ExplanationContent | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [story, setStory] = useState<(LessonStory & { generatedBy?: string }) | null>(null);
  const [generatingStory, setGeneratingStory] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  // Practice state
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  useEffect(() => {
    setTab(activeLessonTab);
  }, [activeLessonTab]);

  useEffect(() => {
    if (!lesson) return;
    setExplanation(lesson.explanations.simple);
    setStory(lesson.story);
    setStyle('simple');
    setAnswers({});
    setCheckedQuestions({});
  }, [lesson?.id, lesson?.createdAt]);

  if (!lesson || !profile) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-8 text-center">
        <p className="font-semibold">Select a lesson from your library to begin.</p>
        <button
          type="button"
          onClick={() => navigate('learn')}
          className="mt-4 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
        >
          Browse subjects
        </button>
      </div>
    );
  }

  const handleStyleSelect = async (nextStyle: ExplanationStyle) => {
    setStyle(nextStyle);
    setExplanation(lesson.explanations[nextStyle]);
    setExplaining(true);
    try {
      const res = await api.explain(lesson.id, nextStyle);
      setExplanation(res.explanation);
    } catch {
      // Friendly fallback: already displaying curated explanation for selected style.
    } finally {
      setExplaining(false);
    }
  };

  const handleRefreshStory = async () => {
    setGeneratingStory(true);
    try {
      const res = await api.generateStory(lesson.id);
      setStory(res.story);
      setProfile(res.profile);
      notify('Story refreshed for this lesson.', 'success');
    } catch {
      notify('Showing the curated lesson story right now.', 'info');
    } finally {
      setGeneratingStory(false);
    }
  };

  const handleRegenerateLesson = async () => {
    setRegenerating(true);
    try {
      const res = await api.regenerateDocument(lesson.id);
      addLesson(res.lesson);
      setProfile(res.profile);
      setExplanation(res.lesson.explanations[style] || res.lesson.explanations.simple);
      setStory(res.lesson.story);
      notify(
        res.generatedBy === 'curated'
          ? 'Updated using offline summary mode — AI is temporarily busy.'
          : `Lesson deeply regenerated with ${res.generatedBy === 'groq' ? 'Groq' : 'Gemini'}!`,
        res.generatedBy === 'curated' ? 'info' : 'success',
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Unable to regenerate right now.',
        'warning',
      );
    } finally {
      setRegenerating(false);
    }
  };

  const handleDiagramInspect = () => {
    void api
      .markVisualExplored()
      .then((res) => {
        if (res.unlocked) {
          setProfile(res.profile);
          notify('Unlocked badge: Diagram Navigator (+15 XP)!', 'success');
        }
      })
      .catch(() => {});
  };

  const handleToggleShortForm = async (allowed: boolean) => {
    try {
      const res = await api.updateProfile({
        settings: { ...profile.settings, shortFormModeAllowed: allowed },
      });
      setProfile(res.profile);
      notify(allowed ? 'Quick-cut mode enabled.' : 'Quick-cut mode hidden for calmer viewing.', 'info');
    } catch {
      notify('Could not update content preference.', 'warning');
    }
  };

  const isQuestionCorrect = (q: QuizQuestion) => {
    const userAns = answers[q.id];
    if (q.type === 'arrange_steps' || q.type === 'match_pairs') {
      const exp = Array.isArray(q.correctAnswer) ? q.correctAnswer : [String(q.correctAnswer)];
      const given = Array.isArray(userAns) ? userAns : [];
      return (
        given.length === exp.length &&
        exp.every((v, i) => String(given[i] ?? '').trim().toLowerCase() === v.trim().toLowerCase())
      );
    }
    if (q.type === 'short_answer') {
      const g = String(userAns ?? '').trim().toLowerCase();
      return g.length >= 12 || g.includes(String(q.correctAnswer).trim().toLowerCase());
    }
    return String(userAns ?? '').trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase();
  };

  const handleMoveStep = (q: QuizQuestion, currentIdx: number, direction: -1 | 1) => {
    const list = Array.isArray(answers[q.id])
      ? [...(answers[q.id] as string[])]
      : [...(q.steps ?? [])].reverse();
    const target = currentIdx + direction;
    if (target < 0 || target >= list.length) return;
    [list[currentIdx], list[target]] = [list[target], list[currentIdx]];
    setAnswers((prev) => ({ ...prev, [q.id]: list }));
  };

  const handleSubmitAssessment = async () => {
    setSubmittingQuiz(true);
    try {
      const normalized: Record<string, string | string[]> = { ...answers };
      for (const q of lesson.questions) {
        if (q.type === 'arrange_steps' && !Array.isArray(normalized[q.id]) && q.steps) {
          normalized[q.id] = [...q.steps].reverse();
        }
      }
      const res = await api.submitAssessment(lesson.id, normalized);
      setProfile(res.profile);
      setLatestAssessment(res.result);
      notify(`Assessment saved (+${res.result.xpEarned} XP)!`, 'success');
      navigate('assessment');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit quiz.', 'warning');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const TABS: { id: LessonTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'explain', label: 'Explain', icon: Lightbulb },
    { id: 'visual', label: 'Diagrams', icon: Network },
    { id: 'story', label: 'Story mode', icon: BookOpen },
    { id: 'media', label: 'Audio & video', icon: Headphones },
    { id: 'practice', label: 'Practice', icon: Target },
  ];

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('learn')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to subjects
      </button>

      {/* Lesson Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">{lesson.subjectName}</span>
          <span aria-hidden="true">·</span>
          <span>{lesson.estimatedMinutes} min</span>
          <span aria-hidden="true">·</span>
          <span className="capitalize">{lesson.difficulty}</span>
          {lesson.sourceMeta && (
            <>
              <span aria-hidden="true">·</span>
              <span>{lesson.sourceMeta.source} ({lesson.sourceMeta.date})</span>
            </>
          )}
        </div>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
          {lesson.title}
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-3xl">
          {lesson.subtitle}
        </p>
      </div>

      {lesson.isCustomDocumentLesson && (
        <div
          className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
            lesson.generatedBy === 'groq' || lesson.generatedBy === 'gemini'
              ? 'border-blue-200/80 dark:border-cyan-400/25 bg-blue-50/70 dark:bg-blue-950/30 text-blue-900 dark:text-cyan-100'
              : 'border-amber-200/90 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-100'
          }`}
        >
          <div className="space-y-0.5 max-w-2xl">
            <div className="font-semibold">
              {lesson.generatedBy === 'groq'
                ? 'Deeply synthesized with Groq AI'
                : lesson.generatedBy === 'gemini'
                  ? 'Deeply synthesized with Gemini AI'
                  : 'Offline summary mode (AI synthesis didn’t complete)'}
            </div>
            {lesson.synthesisNote && (
              <p className="opacity-85 leading-relaxed">{lesson.synthesisNote}</p>
            )}
          </div>
          <button
            type="button"
            disabled={regenerating}
            onClick={() => void handleRegenerateLesson()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/90 dark:bg-[#111A2E] border border-current/20 font-semibold cursor-pointer hover:opacity-90 disabled:opacity-50 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            {regenerating ? 'Synthesizing...' : 'Regenerate lesson'}
          </button>
        </div>
      )}

      {lesson.neutralityNote && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/50 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          {lesson.neutralityNote}
        </div>
      )}

      {/* Stage Navigation */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white dark:bg-[#111A2E] text-indigo-700 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Stage 1 & 2: Explanation style + AI Explanation */}
      {tab === 'explain' && explanation && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">Explanation style:</span>
            {STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => void handleStyleSelect(st.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  style === st.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <article className="glass-panel rounded-3xl p-6 md:p-8 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="capitalize">{style.replace('_', ' ')} explanation</span>
                <span>
                  {explaining
                    ? 'Personalizing explanation...'
                    : explanation.generatedBy === 'groq'
                      ? 'Synthesized with Groq'
                      : explanation.generatedBy === 'gemini'
                        ? 'Synthesized with Gemini'
                        : 'Lesson guide'}
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {explanation.title}
              </h2>
              <p className="text-base leading-relaxed text-slate-700 dark:text-slate-200 max-w-3xl">
                {explanation.lead}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              {explanation.sections.map((sec, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-5 space-y-2"
                >
                  <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                    {sec.heading}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {sec.content}
                  </p>
                  {sec.example && (
                    <p className="text-xs font-mono bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-700 dark:text-slate-300">
                      Example: {sec.example}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {explanation.analogy && (
              <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 p-4 text-sm text-indigo-950 dark:text-indigo-100">
                <strong className="font-semibold">Helpful analogy:</strong> {explanation.analogy}
              </div>
            )}

            {explanation.uncertaintyNote && (
              <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 p-4 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                <strong className="font-semibold">Nuance &amp; uncertainty:</strong> {explanation.uncertaintyNote}
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Reflective question</p>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                  {explanation.reflectiveQuestion}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('visual')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shrink-0 cursor-pointer"
              >
                Next: Diagrams
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        </div>
      )}

      {/* Stage 3: Visualizations */}
      {tab === 'visual' && (
        <div className="space-y-6">
          {lesson.diagrams.map((diag) => (
            <DiagramRenderer key={diag.id} diagram={diag} onInspectNode={handleDiagramInspect} />
          ))}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTab('story')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              Next: Story mode
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Stage 4: Story Mode */}
      {tab === 'story' && story && (
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 md:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
                  Story mode · {story.setting}
                </p>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {story.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Characters: {story.characters.join(' · ')}
                </p>
              </div>
              <button
                type="button"
                disabled={generatingStory}
                onClick={() => void handleRefreshStory()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generatingStory ? 'animate-spin' : ''}`} />
                {generatingStory ? 'Drafting...' : 'Generate new version'}
              </button>
            </div>

            <div className="space-y-4 max-w-3xl">
              {story.segments.map((seg, idx) => (
                <div key={idx} className="space-y-1.5">
                  <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                    {seg.heading}
                  </h3>
                  <p className="text-base leading-relaxed text-slate-700 dark:text-slate-300">
                    {seg.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 p-4 text-sm text-emerald-950 dark:text-emerald-100">
              <strong className="font-semibold">Key concept:</strong> {story.keyConcept}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">What happened?</h4>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                {story.reflectionQuestions.map((rq, i) => (
                  <li key={i}>{rq}</li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setTab('media')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
              >
                Next: Audio &amp; video
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage 5: Audio & Video */}
      {tab === 'media' && (
        <div className="space-y-6">
          <AudioVideoPlayer
            media={lesson.media}
            speechRate={profile.settings.speechRate}
            captionsDefault={profile.settings.captionsEnabled}
            shortFormAllowed={profile.settings.shortFormModeAllowed}
            onToggleShortFormSetting={handleToggleShortForm}
            ageGroup={profile.ageGroup}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTab('practice')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              Next: Practice &amp; check-in
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Stage 6: Gamified Practice */}
      {tab === 'practice' && (
        <div className="space-y-5">
          {lesson.questions.map((q, qIdx) => {
            const checked = Boolean(checkedQuestions[q.id]);
            const correct = checked && isQuestionCorrect(q);
            const currentOrder = Array.isArray(answers[q.id])
              ? (answers[q.id] as string[])
              : [...(q.steps ?? [])].reverse();

            return (
              <div
                key={q.id}
                className="glass-panel rounded-3xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono tabular-nums">
                    Question {qIdx + 1} / {lesson.questions.length} · {q.conceptTag}
                  </span>
                  <span className="capitalize">{q.difficulty} · {q.type.replace('_', ' ')}</span>
                </div>

                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {q.prompt}
                </h3>

                {(q.type === 'multiple_choice' || q.type === 'true_false' || q.type === 'scenario') && q.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt) => {
                      const selected = answers[q.id] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setAnswers((prev) => ({ ...prev, [q.id]: opt }));
                            setCheckedQuestions((prev) => ({ ...prev, [q.id]: false }));
                          }}
                          className={`text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                            selected
                              ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === 'fill_blank' && (
                  <input
                    type="text"
                    value={String(answers[q.id] ?? '')}
                    onChange={(e) => {
                      setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }));
                      setCheckedQuestions((prev) => ({ ...prev, [q.id]: false }));
                    }}
                    placeholder="Type your answer..."
                    className="w-full max-w-sm px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                )}

                {q.type === 'short_answer' && (
                  <textarea
                    rows={3}
                    value={String(answers[q.id] ?? '')}
                    onChange={(e) => {
                      setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }));
                      setCheckedQuestions((prev) => ({ ...prev, [q.id]: false }));
                    }}
                    placeholder="Share your explanation in your own words..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                )}

                {q.type === 'arrange_steps' && q.steps && (
                  <div className="space-y-2">
                    {currentOrder.map((stepText, sIdx) => (
                      <div
                        key={stepText}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-sm"
                      >
                        <span>
                          <span className="font-mono text-xs text-slate-400 mr-2">{sIdx + 1}.</span>
                          {stepText}
                        </span>
                        <div className="flex gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveStep(q, sIdx, -1)}
                            disabled={sIdx === 0}
                            className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            Up
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveStep(q, sIdx, 1)}
                            disabled={sIdx === currentOrder.length - 1}
                            className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            Down
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {q.type === 'match_pairs' && q.pairs && (
                  <div className="space-y-2.5">
                    {q.pairs.map((pair, pIdx) => {
                      const currentArr = Array.isArray(answers[q.id]) ? [...(answers[q.id] as string[])] : [];
                      const selectedVal = currentArr[pIdx]?.split(':')[1] ?? '';
                      return (
                        <div key={pair.left} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                          <span className="text-sm font-semibold">{pair.left}</span>
                          <select
                            value={selectedVal}
                            onChange={(e) => {
                              const next = q.pairs!.map((p, i) =>
                                i === pIdx ? `${p.left}:${e.target.value}` : currentArr[i] ?? `${p.left}:`,
                              );
                              setAnswers((prev) => ({ ...prev, [q.id]: next }));
                              setCheckedQuestions((prev) => ({ ...prev, [q.id]: false }));
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm"
                          >
                            <option value="">Choose match...</option>
                            {q.pairs!.map((opt) => (
                              <option key={opt.right} value={opt.right}>
                                {opt.right}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (q.type === 'arrange_steps' && !Array.isArray(answers[q.id])) {
                        setAnswers((prev) => ({ ...prev, [q.id]: currentOrder }));
                      }
                      setCheckedQuestions((prev) => ({ ...prev, [q.id]: true }));
                    }}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Check answer
                  </button>
                </div>

                {checked && (
                  <div
                    className={`rounded-xl p-4 text-sm flex items-start gap-3 ${
                      correct
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 border border-emerald-200 dark:border-emerald-900/50'
                        : 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-100 border border-amber-200 dark:border-amber-900/50'
                    }`}
                  >
                    {correct ? (
                      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
                    )}
                    <div>
                      <div className="font-semibold">
                        {correct ? 'Great understanding!' : 'Keep building this skill — try another look'}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed opacity-90">{q.explanation}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-display font-bold text-lg text-slate-900 dark:text-white">Ready to save your progress?</h4>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Submitting logs your mastery score, XP, and personalized review suggestions.
              </p>
            </div>
            <button
              type="button"
              disabled={submittingQuiz}
              onClick={() => void handleSubmitAssessment()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer shrink-0"
            >
              {submittingQuiz ? 'Scoring...' : 'Complete assessment'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
