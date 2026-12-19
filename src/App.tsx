/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { X } from 'lucide-react';
import { AppProvider, useApp } from './lib/context.tsx';
import { AppShell } from './components/AppShell.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { LoginPage, OnboardingPage, SignUpPage } from './pages/AuthPages.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { LearnLibraryPage } from './pages/LearnLibraryPage.tsx';
import { LessonPage } from './pages/LessonPage.tsx';
import { DocumentStudioPage } from './pages/DocumentStudioPage.tsx';
import { AssessmentResultsPage, PracticeHubPage } from './pages/PracticeAndResultsPages.tsx';
import { GroupsPage } from './pages/GroupsPage.tsx';
import { AchievementsPage, ProgressPage } from './pages/ProgressAndAchievementsPages.tsx';
import {
  NotFoundPage,
  PrivacyPage,
  ProfilePage,
  SettingsPage,
} from './pages/ProfileSettingsPrivacyPages.tsx';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 space-y-4">
          <h1 className="font-display text-2xl font-bold">Something hiccuped</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md">
            Your progress is safe. Reload the page to continue learning on enlight.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
          >
            Reload enlight
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const ToastHost: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
            t.tone === 'success'
              ? 'bg-emerald-950 text-emerald-50 border-emerald-800'
              : t.tone === 'warning'
                ? 'bg-amber-950 text-amber-50 border-amber-800'
                : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          <span>{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

const RouterView: React.FC = () => {
  const { route, loading } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300">
        <div className="text-center space-y-2">
          <div className="font-display font-bold text-2xl text-slate-900 dark:text-white">enlight</div>
          <p className="text-sm">Preparing your learning space...</p>
        </div>
      </div>
    );
  }

  if (route === 'landing') return <LandingPage />;
  if (route === 'signup') return <SignUpPage />;
  if (route === 'login') return <LoginPage />;
  if (route === 'onboarding') return <OnboardingPage />;

  if (route === 'privacy') {
    return (
      <AppShell>
        <PrivacyPage />
      </AppShell>
    );
  }

  return (
    <AppShell>
      {route === 'dashboard' && <DashboardPage />}
      {route === 'learn' && <LearnLibraryPage />}
      {route === 'lesson' && <LessonPage />}
      {route === 'studio' && <DocumentStudioPage />}
      {route === 'practice' && <PracticeHubPage />}
      {route === 'assessment' && <AssessmentResultsPage />}
      {route === 'progress' && <ProgressPage />}
      {route === 'groups' && <GroupsPage />}
      {route === 'achievements' && <AchievementsPage />}
      {route === 'profile' && <ProfilePage />}
      {route === 'settings' && <SettingsPage />}
      {route === 'not_found' && <NotFoundPage />}
    </AppShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <RouterView />
        <ToastHost />
      </AppProvider>
    </ErrorBoundary>
  );
}
