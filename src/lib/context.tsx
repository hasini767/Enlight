import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AgeGroup,
  AssessmentResult,
  Badge,
  Lesson,
  QuarterCupSummary,
  RandomFact,
  StudentProfile,
  Subject,
} from '../../shared/types.ts';
import { api, clearSessionToken, setSessionToken } from './api.ts';

export type AppRoute =
  | 'landing'
  | 'signup'
  | 'login'
  | 'onboarding'
  | 'dashboard'
  | 'learn'
  | 'lesson'
  | 'studio'
  | 'practice'
  | 'assessment'
  | 'progress'
  | 'groups'
  | 'achievements'
  | 'profile'
  | 'settings'
  | 'privacy'
  | 'not_found';

export type LessonTab = 'explain' | 'visual' | 'story' | 'media' | 'practice';

interface Integrations {
  groqConfigured: boolean;
  hindsightConfigured: boolean;
  clerkConfigured: boolean;
  geminiConfigured: boolean;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

interface AppContextValue {
  route: AppRoute;
  activeLessonId: string | null;
  activeLessonTab: LessonTab;
  activeSubjectFilter: string | null;
  latestAssessment: AssessmentResult | null;
  profile: StudentProfile | null;
  subjects: Subject[];
  lessons: Lesson[];
  badges: Badge[];
  facts: RandomFact[];
  quarterCup: QuarterCupSummary | null;
  integrations: Integrations;
  loading: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  navigate: (route: AppRoute, opts?: { lessonId?: string; tab?: LessonTab; subjectId?: string }) => void;
  enterDemo: (ageGroup: AgeGroup, targetRoute?: AppRoute) => Promise<void>;
  refreshData: (ageGroup?: AgeGroup) => Promise<void>;
  refreshGroups: () => Promise<void>;
  setProfile: (p: StudentProfile) => void;
  setLatestAssessment: (a: AssessmentResult | null) => void;
  addLesson: (l: Lesson) => void;
  logout: () => Promise<void>;
  notify: (text: string, tone?: 'info' | 'success' | 'warning') => void;
  dismissToast: (id: number) => void;
  toasts: ToastMessage[];
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [activeLessonTab, setActiveLessonTab] = useState<LessonTab>('explain');
  const [activeSubjectFilter, setActiveSubjectFilter] = useState<string | null>(null);
  const [latestAssessment, setLatestAssessment] = useState<AssessmentResult | null>(null);
  const [profile, setProfileState] = useState<StudentProfile | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [facts, setFacts] = useState<RandomFact[]>([]);
  const [quarterCup, setQuarterCup] = useState<QuarterCupSummary | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('enlight_theme_v3');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [integrations, setIntegrations] = useState<Integrations>({
    groqConfigured: false,
    hindsightConfigured: false,
    clerkConfigured: false,
    geminiConfigured: false,
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: 'info' | 'success' | 'warning' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
    try {
      localStorage.setItem('enlight_theme_v3', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove('text-scale-large', 'text-scale-xlarge', 'reduced-motion');
    if (profile?.settings.fontScale === 'large') html.classList.add('text-scale-large');
    if (profile?.settings.fontScale === 'xlarge') html.classList.add('text-scale-xlarge');
    if (profile?.settings.reducedMotion) html.classList.add('reduced-motion');
  }, [profile?.settings.fontScale, profile?.settings.reducedMotion]);

  const refreshGroups = useCallback(async () => {
    try {
      const summary = await api.getGroups();
      setQuarterCup(summary);
    } catch {
      // Keep previous standings if momentarily unavailable
    }
  }, []);

  const refreshData = useCallback(async (ageGroup?: AgeGroup) => {
    const [subjRes, lessRes, badgeRes, factRes, groupRes] = await Promise.all([
      api.getSubjects(ageGroup),
      api.getLessons(ageGroup),
      api.getBadges(),
      api.getFacts(ageGroup),
      api.getGroups().catch(() => null),
    ]);
    setSubjects(subjRes.subjects);
    setLessons(lessRes.lessons);
    setBadges(badgeRes.badges);
    setFacts(factRes.facts);
    if (groupRes) setQuarterCup(groupRes);
  }, []);

  useEffect(() => {
    let active = true;
    async function boot() {
      try {
        const sess = await api.getSession();
        if (!active) return;
        setIntegrations({
          groqConfigured: sess.groqConfigured,
          hindsightConfigured: sess.hindsightConfigured,
          clerkConfigured: sess.clerkConfigured,
          geminiConfigured: sess.geminiConfigured,
        });
        if (sess.profile) {
          setProfileState(sess.profile);
        }
        await refreshData(sess.profile?.ageGroup);
      } catch {
        // Silent boot fallback
      } finally {
        if (active) setLoading(false);
      }
    }
    void boot();
    return () => {
      active = false;
    };
  }, [refreshData]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (profile) {
        void api.updateProfile({ settings: { ...profile.settings, theme: next } }).catch(() => {});
      }
      return next;
    });
  }, [profile]);

  const setProfile = useCallback(
    (p: StudentProfile) => {
      const prevAge = profile?.ageGroup;
      const prevXp = profile?.xp;
      const prevGroup = profile?.groupId;
      setProfileState(p);
      if (prevAge && prevAge !== p.ageGroup) {
        void refreshData(p.ageGroup);
      } else if (prevXp !== p.xp || prevGroup !== p.groupId) {
        void refreshGroups();
      }
    },
    [profile?.ageGroup, profile?.xp, profile?.groupId, refreshData, refreshGroups],
  );

  const navigate = useCallback(
    (nextRoute: AppRoute, opts?: { lessonId?: string; tab?: LessonTab; subjectId?: string }) => {
      if (opts?.lessonId) setActiveLessonId(opts.lessonId);
      if (opts?.tab) setActiveLessonTab(opts.tab);
      if (opts?.subjectId !== undefined) setActiveSubjectFilter(opts.subjectId || null);
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const enterDemo = useCallback(
    async (ageGroup: AgeGroup, targetRoute: AppRoute = 'dashboard') => {
      try {
        const res = await api.startDemo(ageGroup);
        setSessionToken(res.token);
        setProfileState(res.profile);
        await refreshData(ageGroup);
        notify(`Entered demo mode (${ageGroup === 'under_14' ? 'Below 14' : '14 and above'}).`, 'success');
        navigate(targetRoute);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to start demo mode.', 'warning');
      }
    },
    [navigate, notify, refreshData],
  );

  const addLesson = useCallback((lesson: Lesson) => {
    setLessons((prev) => [lesson, ...prev.filter((l) => l.id !== lesson.id)]);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    clearSessionToken();
    setRoute('landing');
    notify('You have been signed out safely.', 'info');
  }, [notify]);

  return (
    <AppContext.Provider
      value={{
        route,
        activeLessonId,
        activeLessonTab,
        activeSubjectFilter,
        latestAssessment,
        profile,
        subjects,
        lessons,
        badges,
        facts,
        quarterCup,
        integrations,
        loading,
        searchQuery,
        setSearchQuery,
        theme,
        toggleTheme,
        navigate,
        enterDemo,
        refreshData,
        refreshGroups,
        setProfile,
        setLatestAssessment,
        addLesson,
        logout,
        notify,
        dismissToast,
        toasts,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
