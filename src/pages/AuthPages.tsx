import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { api, setSessionToken } from '../lib/api.ts';
import { useApp } from '../lib/context.tsx';
import type { AgeGroup, LearningPreference } from '../../shared/types.ts';

export const SignUpPage: React.FC = () => {
  const { navigate, setProfile, refreshData, notify, enterDemo } = useApp();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.signup({ displayName, username, email });
      setSessionToken(res.token);
      setProfile(res.profile);
      await refreshData(res.profile.ageGroup);
      notify('Account created! Let us tailor your learning path.', 'success');
      navigate('onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen spatial-canvas flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to enlight
        </button>

        <div className="glass-panel rounded-3xl p-7 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Create your learner account</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              We never ask for your date of birth, and your email stays private.
            </p>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              <span>Display name</span>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Maya"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="block space-y-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              <span>Username</span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. maya_learns"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <label className="block space-y-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              <span>Email address (kept private)</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Creating account...' : 'Continue to onboarding'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 text-center text-xs text-slate-500 dark:text-slate-400">
            <p>
              Already have an account?{' '}
              <button type="button" onClick={() => navigate('login')} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                Sign in
              </button>
            </p>
            <button
              type="button"
              onClick={() => void enterDemo('14_plus')}
              className="font-semibold text-slate-700 dark:text-slate-200 hover:underline cursor-pointer"
            >
              Explore demo without signing up
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const { navigate, setProfile, refreshData, notify, enterDemo } = useApp();
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.login(identifier);
      setSessionToken(res.token);
      setProfile(res.profile);
      await refreshData(res.profile.ageGroup);
      notify(`Welcome back, ${res.profile.displayName}.`, 'success');
      navigate('dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen spatial-canvas flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to enlight
        </button>

        <div className="glass-panel rounded-3xl p-7 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Welcome back</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Sign in with your email address or username.
            </p>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-900/60 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              <span>Email or username</span>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com or username"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 text-center text-xs text-slate-500 dark:text-slate-400">
            <p>
              New to enlight?{' '}
              <button type="button" onClick={() => navigate('signup')} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                Create account
              </button>
            </p>
            <button
              type="button"
              onClick={() => void enterDemo('14_plus')}
              className="font-semibold text-slate-700 dark:text-slate-200 hover:underline cursor-pointer"
            >
              Continue in demo mode
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const PREF_OPTIONS: { id: LearningPreference; label: string; desc: string }[] = [
  { id: 'visual', label: 'Visual', desc: 'Diagrams, flowcharts & maps' },
  { id: 'audio', label: 'Audio', desc: 'Spoken narration & transcripts' },
  { id: 'reading', label: 'Reading', desc: 'Clear structured breakdowns' },
  { id: 'stories', label: 'Stories', desc: 'Memorable scenes & analogies' },
  { id: 'practice', label: 'Practice', desc: 'Quizzes & hands-on checks' },
  { id: 'short_videos', label: 'Short videos', desc: 'Paced visual storyboards' },
];

export const OnboardingPage: React.FC = () => {
  const { profile, setProfile, refreshData, navigate, notify } = useApp();
  const [step, setStep] = useState(1);
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(profile?.ageGroup ?? '14_plus');
  const [prefs, setPrefs] = useState<LearningPreference[]>(profile?.preferences ?? ['visual', 'practice']);
  const [favSubjects, setFavSubjects] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const subjectChoices =
    ageGroup === 'under_14'
      ? [
          { id: 'math-u14', label: 'Math' },
          { id: 'history-u14', label: 'History' },
          { id: 'language-u14', label: 'Language' },
          { id: 'science-u14', label: 'Science' },
          { id: 'geography-u14', label: 'Geography' },
        ]
      : [
          { id: 'politics-14p', label: 'Politics' },
          { id: 'coding-14p', label: 'Coding' },
          { id: 'business-14p', label: 'Business' },
          { id: 'adv-science-14p', label: 'Advanced Science' },
          { id: 'current-affairs-14p', label: 'Current Affairs' },
        ];

  const togglePref = (id: LearningPreference) => {
    setPrefs((prev) => (prev.includes(id) ? (prev.length > 1 ? prev.filter((p) => p !== id) : prev) : [...prev, id]));
  };

  const toggleSubject = (id: string) => {
    setFavSubjects((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const finishOnboarding = async () => {
    setSaving(true);
    try {
      const res = await api.saveOnboarding({
        displayName: profile?.displayName,
        ageGroup,
        preferences: prefs,
        favoriteSubjects: favSubjects,
      });
      setProfile(res.profile);
      await refreshData(ageGroup);
      const groupNameMap: Record<string, string> = {
        obsidian_vanguard: 'Obsidian Vanguard',
        solar_dominion: 'Solar Dominion',
        apex_syndicate: 'Apex Syndicate',
        cipher_legion: 'Cipher Legion',
        valkyrie_order: 'Valkyrie Order',
      };
      notify(
        `Profile unlocked: ${res.profile.learnerTitle} · Assigned to ${groupNameMap[res.profile.groupId] ?? 'your balanced group'}`,
        'success',
      );
      navigate('dashboard');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save preferences.', 'warning');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen spatial-canvas flex flex-col justify-center px-4 py-12">
      <div className="max-w-xl w-full mx-auto glass-panel rounded-3xl p-7 md:p-9 space-y-7">
        <div className="space-y-2">
          <p className="text-xs font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
            Step {step} of 3
          </p>
          <div className="flex gap-2">
            {[1, 2, 3].map((s) => (
              <div key={s} className={`h-1.5 flex-1 rounded-full ${s <= step ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'}`} />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Choose your age category</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                We only store the category you pick—no birth date needed.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([
                { id: 'under_14', title: 'Below 14', desc: 'Math, History, Language, Science & Geography with friendly story-driven lessons.' },
                { id: '14_plus', title: '14 and above', desc: 'Politics, Coding, Business, Advanced Science & Current Affairs with balanced depth.' },
              ] as const).map((opt) => {
                const active = ageGroup === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAgeGroup(opt.id);
                      setFavSubjects([]);
                    }}
                    className={`text-left rounded-xl p-5 border-2 transition-all cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div className="font-display font-bold text-lg text-slate-900 dark:text-white">{opt.title}</div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 mt-1.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">How do you like to learn?</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Pick as many as feel natural. We will shape your learner-strength title from these.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PREF_OPTIONS.map((opt) => {
                const active = prefs.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => togglePref(opt.id)}
                    className={`flex items-start justify-between gap-3 text-left rounded-xl p-4 border transition-all cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-sm text-slate-900 dark:text-white">{opt.label}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</div>
                    </div>
                    {active && <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Pick favorite subjects</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Choose topics you are most curious to explore first.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {subjectChoices.map((sub) => {
                const active = favSubjects.includes(sub.id);
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => toggleSubject(sub.id)}
                    className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep(step - 1) : navigate('landing'))}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold cursor-pointer"
            >
              Next
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => void finishOnboarding()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Building profile...' : 'Enter dashboard'}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
