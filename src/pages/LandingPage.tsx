import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Compass,
  Crown,
  Eye,
  FileUp,
  GitBranch,
  Headphones,
  Lightbulb,
  Menu,
  Moon,
  Network,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trophy,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp, type AppRoute } from '../lib/context.tsx';
import { GROUP_STYLES, GroupEmblem } from '../components/GroupEmblem.tsx';
import type { GroupId, StudentGroup } from '../../shared/types.ts';

const HERO_PREVIEW_MODES = [
  {
    id: 'visual',
    label: 'Visual explanation',
    title: 'Sunlight lifts, gravity returns',
    body: 'Warm ocean water rises as invisible vapor, cools into floating cloud droplets aloft, and drops back as rain—restarting the loop endlessly.',
    meta: 'Science · Below 14',
  },
  {
    id: 'flow',
    label: 'Flowchart',
    title: 'Halving the search space',
    body: 'Check the midpoint of 1,000,000 sorted entries and discard half immediately. Worst-case lookup finishes in just 20 calm steps.',
    meta: 'Coding · 14 and above',
  },
  {
    id: 'story',
    label: 'Story mode',
    title: 'The Bakery Measuring Mystery',
    body: 'When the 3/4 cup vanished, Tessa matched two 1/8 scoops to one 1/4 scoop—discovering equivalent fractions without changing the recipe.',
    meta: 'Math · Below 14',
  },
] as const;

type MethodId =
  | 'visual'
  | 'diagrams'
  | 'flowcharts'
  | 'mindmaps'
  | 'stories'
  | 'video'
  | 'audio'
  | 'practice';

const LEARNING_METHODS: {
  id: MethodId;
  title: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  iconBg: string;
  demoHeading: string;
  demoBody: string;
}[] = [
  {
    id: 'visual',
    title: 'Visual explanations',
    tagline: 'See the idea before you read about it.',
    icon: Eye,
    accent: 'text-sky-700 dark:text-sky-300',
    iconBg: 'bg-sky-500/12 border-sky-400/30 text-sky-700 dark:text-sky-300',
    demoHeading: 'Picture first, terminology second',
    demoBody:
      'Every tough concept opens with a clean spatial mental model—so your brain locks onto the shape of the idea before equations or jargon ever appear.',
  },
  {
    id: 'diagrams',
    title: 'Diagrams',
    tagline: 'Clear structures that show how parts connect.',
    icon: Network,
    accent: 'text-blue-700 dark:text-blue-300',
    iconBg: 'bg-blue-500/12 border-blue-400/30 text-blue-700 dark:text-blue-300',
    demoHeading: 'Interactive labeled systems',
    demoBody:
      'Tap any node inside a system diagram to inspect how inputs, constraints, and outputs influence one another across science, coding, and civics.',
  },
  {
    id: 'flowcharts',
    title: 'Flowcharts',
    tagline: 'Follow processes one decision at a time.',
    icon: GitBranch,
    accent: 'text-indigo-700 dark:text-indigo-300',
    iconBg: 'bg-indigo-500/12 border-indigo-400/30 text-indigo-700 dark:text-indigo-300',
    demoHeading: 'Step-by-step decision logic',
    demoBody:
      'Untangle messy algorithms, historical turning points, or scientific proofs into clear yes/no branches you can trace effortlessly.',
  },
  {
    id: 'mindmaps',
    title: 'Mind maps',
    tagline: 'Branch out from one idea to the whole topic.',
    icon: Share2,
    accent: 'text-cyan-700 dark:text-cyan-300',
    iconBg: 'bg-cyan-500/12 border-cyan-400/30 text-cyan-700 dark:text-cyan-300',
    demoHeading: 'Big-picture memory webs',
    demoBody:
      'Start from a single anchor question and expand into subtopics, real-world examples, counterarguments, and fast recall hooks.',
  },
  {
    id: 'stories',
    title: 'Stories',
    tagline: 'Characters and situations that make concepts stick.',
    icon: BookOpen,
    accent: 'text-violet-700 dark:text-violet-300',
    iconBg: 'bg-violet-500/12 border-violet-400/30 text-violet-700 dark:text-violet-300',
    demoHeading: 'Narrative memory anchors',
    demoBody:
      'Short, humane scenes put abstract ideas into action—complete with key concept callouts and reflective questions afterward.',
  },
  {
    id: 'video',
    title: 'Video',
    tagline: 'Narrated slides and optional short-form recaps.',
    icon: Video,
    accent: 'text-blue-700 dark:text-cyan-300',
    iconBg: 'bg-sky-500/12 border-sky-400/30 text-sky-700 dark:text-cyan-300',
    demoHeading: 'Calm storyboards + quick recaps',
    demoBody:
      'Step through visual chapters with synchronized captions, or toggle optional high-energy quick-cut recaps whenever you want a fast refresher.',
  },
  {
    id: 'audio',
    title: 'Audio',
    tagline: 'Natural narration with captions and transcripts.',
    icon: Headphones,
    accent: 'text-indigo-700 dark:text-sky-300',
    iconBg: 'bg-indigo-500/12 border-indigo-400/30 text-indigo-700 dark:text-sky-300',
    demoHeading: 'Listen anywhere, read along live',
    demoBody:
      'Switch to audio-only mode with adjustable playback speed, crisp volume control, and line-by-line highlighted transcripts.',
  },
  {
    id: 'practice',
    title: 'Gamified practice',
    tagline: 'Rewards for understanding and persistence, not speed.',
    icon: Target,
    accent: 'text-emerald-700 dark:text-emerald-300',
    iconBg: 'bg-emerald-500/12 border-emerald-400/30 text-emerald-700 dark:text-emerald-300',
    demoHeading: 'Mastery checks that lift your group',
    demoBody:
      'Solve multiple-choice, matching, step ordering, and real-world scenarios. Every XP earned powers your personal growth and your balanced group.',
  },
];

const FALLBACK_GROUPS: StudentGroup[] = [
  { id: 'solar_dominion', name: 'Solar Dominion', motto: 'Unstoppable momentum. Brighter clarity.', accent: 'amber', memberCount: 24, quarterXp: 12190, allTimeXp: 48950, trophiesWon: 2 },
  { id: 'apex_syndicate', name: 'Apex Syndicate', motto: 'Precision over noise. Always climbing.', accent: 'cyan', memberCount: 24, quarterXp: 11960, allTimeXp: 45120, trophiesWon: 0 },
  { id: 'obsidian_vanguard', name: 'Obsidian Vanguard', motto: 'Built in shadow. Sharp by design.', accent: 'indigo', memberCount: 24, quarterXp: 11840, allTimeXp: 46200, trophiesWon: 1 },
  { id: 'valkyrie_order', name: 'Valkyrie Order', motto: 'Steady courage. Rise every quarter.', accent: 'mint', memberCount: 24, quarterXp: 11790, allTimeXp: 44700, trophiesWon: 0 },
  { id: 'cipher_legion', name: 'Cipher Legion', motto: 'Decode complexity. Own the signal.', accent: 'violet', memberCount: 24, quarterXp: 11620, allTimeXp: 43880, trophiesWon: 1 },
];

const QUICK_APP_LINKS: { label: string; route: AppRoute; desc: string }[] = [
  { label: 'Dashboard', route: 'dashboard', desc: 'Your daily hub & progress' },
  { label: 'Learn Library', route: 'learn', desc: '5+ subjects & more coming' },
  { label: 'Doc Studio', route: 'studio', desc: 'PDF & notes to lessons' },
  { label: 'Practice Hub', route: 'practice', desc: 'Adaptive mastery quizzes' },
  { label: 'Groups & Cup', route: 'groups', desc: 'Live 5-group competition' },
  { label: 'Progress', route: 'progress', desc: 'Mastery charts & growth' },
  { label: 'Achievements', route: 'achievements', desc: 'Badges & trophies' },
  { label: 'Profile', route: 'profile', desc: 'Group card & preferences' },
  { label: 'Settings', route: 'settings', desc: 'Accessibility & theme' },
  { label: 'Privacy Notice', route: 'privacy', desc: 'Safety & guardian info' },
];

const MARQUEE_ITEMS = [
  'Visual explanations',
  'Interactive diagrams',
  'Step-by-step flowcharts',
  'Memory mind maps',
  'Story mode',
  'Narrated video',
  'Audio & captions',
  'Gamified practice',
  '5 balanced groups',
  'Quarter Cup Trophy',
  '5+ subjects & more coming',
  'Zero ads · No date of birth',
];

function useScrollReveal() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

const MethodLiveStage: React.FC<{ methodId: MethodId }> = ({ methodId }) => {
  if (methodId === 'flowcharts') {
    return (
      <div className="space-y-3">
        {[
          { step: '01', label: 'Question received', sub: 'Is the list sorted?' },
          { step: '02', label: 'Check midpoint', sub: 'Match? Done immediately.' },
          { step: '03', label: 'Halve search space', sub: 'Keep only left or right half.' },
        ].map((n, i) => (
          <React.Fragment key={n.step}>
            <div className="flex items-center gap-3 rounded-2xl border border-blue-200/80 dark:border-white/[0.12] bg-white/90 dark:bg-white/[0.04] px-4 py-3 shadow-sm">
              <span className="font-mono text-xs font-bold text-blue-600 dark:text-cyan-300 w-7 shrink-0">{n.step}</span>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{n.label}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{n.sub}</div>
              </div>
            </div>
            {i < 2 && (
              <div className="flex justify-center">
                <ArrowDown className="w-4 h-4 text-blue-500/80 dark:text-cyan-400" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    );
  }

  if (methodId === 'mindmaps') {
    return (
      <div className="space-y-4">
        <div className="mx-auto w-fit rounded-2xl btn-futuristic text-white px-5 py-2.5 text-sm font-display font-bold shadow">
          Climate Systems
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            { branch: 'Solar Input', detail: 'Drives ocean warmth' },
            { branch: 'Air Currents', detail: 'Moves moisture globally' },
            { branch: 'Feedback Loops', detail: 'Ice albedo & cloud cover' },
            { branch: 'Human Impact', detail: 'Energy & land choices' },
          ].map((b) => (
            <div
              key={b.branch}
              className="rounded-xl border border-sky-200/90 dark:border-white/[0.12] bg-sky-50/80 dark:bg-white/[0.04] p-3 text-center"
            >
              <div className="text-xs font-bold text-blue-800 dark:text-cyan-300">{b.branch}</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">{b.detail}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (methodId === 'diagrams') {
    return (
      <div className="grid grid-cols-3 gap-2.5 items-center">
        {[
          { k: 'Input', v: 'Sunlight + H₂O' },
          { k: 'Process', v: 'Evaporation → Cloud' },
          { k: 'Output', v: 'Rain & Runoff' },
        ].map((item, i) => (
          <div key={item.k} className="relative rounded-2xl border border-blue-200/90 dark:border-white/[0.12] bg-white/90 dark:bg-white/[0.04] p-3.5 text-center shadow-sm">
            <div className="text-[10px] font-mono uppercase tracking-wide text-blue-600 dark:text-cyan-300">{item.k}</div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white mt-1 leading-snug">{item.v}</div>
            {i < 2 && (
              <ArrowRight className="w-3.5 h-3.5 text-blue-500 hidden sm:block absolute -right-3 top-1/2 -translate-y-1/2 z-10" />
            )}
          </div>
        ))}
        <div className="col-span-3 rounded-xl bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-800/40 px-4 py-2.5 text-xs text-blue-900 dark:text-blue-200 text-center">
          Click any node inside a lesson to expand cause-and-effect details.
        </div>
      </div>
    );
  }

  if (methodId === 'audio') {
    return (
      <div className="space-y-4">
        <div className="h-20 rounded-2xl border border-sky-200/80 dark:border-white/[0.1] bg-gradient-to-r from-sky-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:to-slate-900 px-5 flex items-end justify-between gap-1.5 py-4" aria-hidden="true">
          {[0.38, 0.72, 0.5, 0.96, 0.62, 0.88, 0.44, 1, 0.7, 0.56, 0.9, 0.42, 0.82, 0.64, 0.52, 0.86].map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-full bg-gradient-to-t from-blue-600 to-sky-400 eq-bar"
              style={{ height: `${h * 100}%`, animationDelay: `${i * 80}ms` }}
            />
          ))}
        </div>
        <div className="rounded-xl bg-white/90 dark:bg-white/[0.04] border border-blue-200/70 dark:border-white/[0.1] px-4 py-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <span className="font-mono text-blue-600 dark:text-cyan-300 font-semibold mr-2">00:14</span>
          &ldquo;Notice how cutting the list in half turns a million checks into just twenty calm steps.&rdquo;
        </div>
      </div>
    );
  }

  if (methodId === 'stories') {
    return (
      <div className="rounded-2xl border border-violet-200/80 dark:border-violet-400/25 bg-gradient-to-br from-violet-50/90 via-white to-sky-50/80 dark:from-violet-950/30 dark:to-slate-900 p-5 space-y-2.5">
        <div className="text-[11px] font-mono uppercase tracking-wide text-violet-700 dark:text-violet-300">
          Scene 01 · The Harbor Compass
        </div>
        <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
          &ldquo;If we sail straight east on a flat paper map,&rdquo; Maya asked, &ldquo;why does the captain curve north near the Arctic?&rdquo;
        </p>
        <div className="pt-2 border-t border-violet-200/70 dark:border-white/[0.08] text-xs font-semibold text-blue-700 dark:text-cyan-300">
          Concept unlocked: Great-circle paths on a sphere
        </div>
      </div>
    );
  }

  if (methodId === 'video') {
    return (
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { t: '0:00', title: 'Hook', color: 'from-blue-600 to-sky-500' },
          { t: '0:25', title: 'Visual Model', color: 'from-indigo-600 to-blue-500' },
          { t: '0:55', title: 'Key Takeaway', color: 'from-sky-600 to-cyan-500' },
        ].map((frame) => (
          <div key={frame.t} className={`rounded-2xl bg-gradient-to-br ${frame.color} text-white p-3.5 flex flex-col justify-between aspect-[4/3] shadow-sm`}>
            <span className="font-mono text-[10px] opacity-85">{frame.t}</span>
            <span className="font-display font-bold text-xs leading-tight">{frame.title}</span>
          </div>
        ))}
        <p className="col-span-3 text-xs text-slate-600 dark:text-slate-400 text-center pt-1">
          Includes calm narrated slides + optional quick-cut recap toggle.
        </p>
      </div>
    );
  }

  if (methodId === 'practice') {
    return (
      <div className="space-y-3 rounded-2xl border border-emerald-200/90 dark:border-emerald-400/25 bg-white/95 dark:bg-white/[0.04] p-4">
        <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
          <span>Self-check · No countdown</span>
          <span className="text-emerald-600 dark:text-emerald-300 font-semibold">+25 Group XP</span>
        </div>
        <div className="text-sm font-semibold text-slate-900 dark:text-white">
          Which condition must hold before running binary search?
        </div>
        <div className="grid grid-cols-1 gap-2">
          <div className="px-3 py-2 rounded-lg border border-emerald-400/70 bg-emerald-50/90 dark:bg-emerald-950/30 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            The list must already be sorted
          </div>
          <div className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/[0.1] text-xs text-slate-600 dark:text-slate-400">
            The list must contain fewer than 100 items
          </div>
        </div>
      </div>
    );
  }

  // Default: visual explanation
  return (
    <div className="rounded-2xl border border-sky-200/90 dark:border-white/[0.12] bg-gradient-to-br from-sky-50 via-white to-blue-50 dark:from-slate-900 dark:to-blue-950/30 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        {[1, 2, 3, 4].map((seg) => (
          <div
            key={seg}
            className={`h-12 flex-1 rounded-xl flex items-center justify-center font-mono text-xs font-bold border ${
              seg <= 3
                ? 'bg-gradient-to-br from-blue-600 to-sky-500 text-white border-blue-500/40 shadow-sm'
                : 'bg-sky-100/80 dark:bg-white/[0.05] text-blue-700 dark:text-slate-300 border-sky-200 dark:border-white/[0.1]'
            }`}
          >
            1/4
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
        <span className="font-semibold">3 shaded = 3/4 = 6/8 = 75%</span>
        <span className="font-mono text-blue-600 dark:text-cyan-300">Visual intuition</span>
      </div>
    </div>
  );
};

export const LandingPage: React.FC = () => {
  const { navigate, enterDemo, profile, facts, quarterCup, theme, toggleTheme } = useApp();
  const [previewIdx, setPreviewIdx] = useState(0);
  const [activeMethodId, setActiveMethodId] = useState<MethodId>('visual');
  const [factCursor, setFactCursor] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const methodsReveal = useScrollReveal();
  const groupsReveal = useScrollReveal();
  const tracksReveal = useScrollReveal();
  const factsReveal = useScrollReveal();
  const studioReveal = useScrollReveal();

  useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const openAppPage = async (target: AppRoute, preferredAge: 'under_14' | '14_plus' = '14_plus') => {
    setMenuOpen(false);
    setMobileNavOpen(false);
    if (target === 'landing' || target === 'signup' || target === 'login' || target === 'privacy') {
      navigate(target);
      return;
    }
    if (profile) {
      navigate(target);
      return;
    }
    await enterDemo(preferredAge, target);
  };

  const openLessonFromFact = async (lessonId?: string) => {
    if (!lessonId) {
      await openAppPage('learn');
      return;
    }
    if (profile) {
      navigate('lesson', { lessonId, tab: 'explain' });
      return;
    }
    await enterDemo('14_plus', 'dashboard');
    navigate('lesson', { lessonId, tab: 'explain' });
  };

  const activePreview = HERO_PREVIEW_MODES[previewIdx];
  const activeMethod = LEARNING_METHODS.find((m) => m.id === activeMethodId) ?? LEARNING_METHODS[0];
  const groupsList = [...(quarterCup?.groups ?? FALLBACK_GROUPS)].sort((a, b) => b.quarterXp - a.quarterXp);
  const maxGroupXp = groupsList[0]?.quarterXp ?? 1;
  const champGroupId: GroupId = quarterCup?.previousChampionGroupId ?? 'solar_dominion';

  const spotlightFact = facts.length > 0 ? facts[factCursor % facts.length] : null;
  const visibleFactDeck =
    facts.length > 0
      ? [0, 1, 2].map((offset) => facts[(factCursor + offset) % facts.length])
      : [];

  return (
    <div className="min-h-screen spatial-canvas text-slate-900 dark:text-slate-100 overflow-x-clip">
      {/* Luminous Frosted Sticky Header with Scroll Progress */}
      <header className="sticky top-0 z-40 border-b border-blue-200/70 dark:border-white/[0.08] bg-white/82 dark:bg-[#040711]/78 backdrop-blur-xl">
        <div className="max-w-[1240px] mx-auto px-5 md:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-xl btn-futuristic text-white font-display font-bold flex items-center justify-center text-base">
              e
            </span>
            <span className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-white">
              enlight
            </span>
          </button>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-700 dark:text-slate-300">
            <a href="#methods" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap">
              8 Methods
            </a>
            <a href="#groups" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap">
              Groups
            </a>
            <a href="#tracks" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap">
              Subjects
            </a>
            <a href="#facts" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap">
              Fun facts
            </a>
            <a href="#studio" className="hover:text-blue-700 dark:hover:text-cyan-300 transition-colors whitespace-nowrap">
              Doc Studio
            </a>

            {/* Easy Jump Dropdown to EVERY App Page */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-cyan-300 hover:opacity-80 cursor-pointer whitespace-nowrap"
              >
                All pages
                <ChevronDown className={`w-4 h-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-3 w-72 z-20 glass-panel rounded-2xl p-2 shadow-xl border border-blue-200/80 dark:border-white/[0.12] grid grid-cols-1 gap-0.5">
                    {QUICK_APP_LINKS.map((item) => (
                      <button
                        key={item.route}
                        type="button"
                        onClick={() => void openAppPage(item.route)}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-50/90 dark:hover:bg-white/[0.06] transition-colors cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">{item.label}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-blue-500 dark:text-cyan-300 shrink-0" />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="p-2 rounded-xl border border-blue-200/80 dark:border-white/[0.1] bg-white/80 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 hover:border-blue-400 cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('login')}
              className="hidden sm:inline text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-cyan-300 px-2 cursor-pointer whitespace-nowrap"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => navigate('signup')}
              className="btn-futuristic px-4 py-2 rounded-xl text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              Start learning
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl border border-blue-200/80 dark:border-white/[0.1] bg-white/80 dark:bg-white/[0.05] text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Live Scroll Progress Rail */}
        <div className="h-[2.5px] w-full bg-blue-100/70 dark:bg-white/[0.05]">
          <div
            className="h-full bg-gradient-to-r from-sky-400 via-blue-600 to-indigo-600 transition-[width] duration-75"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        {/* Mobile Quick Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden border-t border-blue-200/70 dark:border-white/[0.08] bg-white/95 dark:bg-[#060A16]/95 backdrop-blur-xl px-5 py-4 space-y-4">
            <div className="flex flex-wrap gap-3 text-sm font-semibold text-blue-700 dark:text-cyan-300">
              <a href="#methods" onClick={() => setMobileNavOpen(false)}>8 Methods</a>
              <a href="#groups" onClick={() => setMobileNavOpen(false)}>Groups</a>
              <a href="#tracks" onClick={() => setMobileNavOpen(false)}>Subjects</a>
              <a href="#facts" onClick={() => setMobileNavOpen(false)}>Fun facts</a>
              <a href="#studio" onClick={() => setMobileNavOpen(false)}>Doc Studio</a>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-blue-100 dark:border-white/[0.08]">
              {QUICK_APP_LINKS.map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => void openAppPage(item.route)}
                  className="text-left px-3 py-2 rounded-xl bg-blue-50/70 dark:bg-white/[0.05] text-xs font-semibold text-slate-800 dark:text-white cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 1. Luminous Sky-Blue Spatial Hero */}
        <section className="relative">
          <div className="max-w-[1240px] mx-auto px-5 md:px-6 pt-12 pb-12 md:pt-20 md:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="text-xs font-mono uppercase tracking-wider text-blue-700 dark:text-cyan-300 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Adaptive learning · Under 14 &amp; 14+ · Quarter Cup live</span>
                </div>

                <h1
                  className="font-display font-extrabold tracking-tight leading-[1.03] luminous-text"
                  style={{ fontSize: 'clamp(2.6rem, 5vw, 4.45rem)', textWrap: 'balance' }}
                >
                  Understand more. Remember better. Learn your way.
                </h1>

                <p className="text-base md:text-lg leading-relaxed text-slate-700 dark:text-slate-300 max-w-xl">
                  Explore concepts through visuals, diagrams, flowcharts, mind maps, stories, video, audio, and gamified practice—and earn XP for one of five balanced groups competing for the Quarter Cup trophy.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('signup')}
                    className="btn-futuristic inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl text-white font-semibold text-sm cursor-pointer whitespace-nowrap"
                  >
                    Start learning
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAppPage('dashboard')}
                    className="glass-panel inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-blue-950 dark:text-white font-semibold text-sm hover:border-blue-500/60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Explore demo
                    <ArrowUpRight className="w-4 h-4 text-blue-600 dark:text-cyan-300" />
                  </button>
                  <a
                    href="#groups"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-cyan-300 hover:underline px-2 py-2 whitespace-nowrap"
                  >
                    <Trophy className="w-4 h-4 text-amber-500" />
                    Quarter Cup
                  </a>
                </div>

                {/* Woven-in Safety & Privacy Highlights (no bloated section needed!) */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 pt-1">
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Safe for under 14
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>No birth date stored</span>
                  <span aria-hidden="true">·</span>
                  <span>Zero ads or open chat</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => navigate('privacy')}
                    className="text-blue-700 dark:text-cyan-300 hover:underline cursor-pointer"
                  >
                    Privacy details
                  </button>
                </div>
              </div>

              {/* Sick Hero Glass Prism Stage */}
              <div className="lg:col-span-6">
                <div className="relative rounded-3xl overflow-hidden border border-blue-300/60 dark:border-white/[0.12] bg-[#061229] aspect-[16/10] shadow-2xl shadow-blue-900/20 dark:shadow-black/60 animate-float">
                  <img
                    src="/src/assets/images/futuristic_hero_prism_1797677418647.jpg"
                    alt="Smoked glass prism refracting indigo and cyan light planes through orbital glass rings"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-right scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#05122b]/92 via-[#05122b]/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
                    <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                      {HERO_PREVIEW_MODES.map((m, idx) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPreviewIdx(idx)}
                          className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                            idx === previewIdx
                              ? 'bg-sky-400/25 text-white border border-sky-200/45 backdrop-blur-md'
                              : 'text-sky-100/80 hover:text-white border border-transparent'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <div className="font-display font-semibold text-base md:text-lg text-white">
                          {activePreview.title}
                        </div>
                        <p className="text-xs md:text-sm text-sky-100/90 mt-1 max-w-md leading-relaxed">
                          {activePreview.body}
                        </p>
                      </div>
                      <span className="hidden sm:inline text-[11px] font-mono text-sky-300 whitespace-nowrap shrink-0">
                        {activePreview.meta}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Crisp Metrics Rail */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12">
              {[
                { value: '08', label: 'Learning methods', detail: 'Visual, diagrams, maps, audio & more' },
                { value: '10+', label: 'Subjects & growing', detail: '5+ per track, more coming soon' },
                { value: '05', label: 'Balanced groups', detail: 'Equal teams · Quarter Cup trophy' },
                { value: 'PDF+', label: 'Document Studio', detail: 'Turn notes into full lessons' },
              ].map((stat) => (
                <div key={stat.label} className="glass-panel glass-panel-hover rounded-2xl p-5">
                  <div className="font-display text-3xl font-extrabold tabular-nums luminous-text">
                    {stat.value}
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                    {stat.label}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {stat.detail}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Visible Fun Fact Ribbon RIGHT Below the Hero (Never Hidden!) */}
          {spotlightFact && (
            <div className="max-w-[1240px] mx-auto px-5 md:px-6 pb-8">
              <div className="glass-panel rounded-2xl border border-sky-300/60 dark:border-cyan-400/25 px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-sky-50/90 via-white/95 to-blue-50/90 dark:from-slate-900 dark:to-blue-950/35">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Lightbulb className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-blue-700 dark:text-cyan-300">
                      <span className="font-bold uppercase tracking-wide">Fun fact · {spotlightFact.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{spotlightFact.dateLabel}</span>
                    </div>
                    <p className="text-sm text-slate-800 dark:text-slate-200 mt-0.5 leading-snug">
                      <strong className="font-display font-bold text-slate-950 dark:text-white mr-1.5">
                        {spotlightFact.title}:
                      </strong>
                      {spotlightFact.text}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 pl-12 md:pl-0">
                  <button
                    type="button"
                    onClick={() => setFactCursor((prev) => prev + 1)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Next fact
                  </button>
                  <button
                    type="button"
                    onClick={() => void openLessonFromFact(spotlightFact.learnMoreLessonId)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-cyan-300 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Explore
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Endless Smooth Marquee Ticker */}
          <div className="border-y border-blue-200/70 dark:border-white/[0.08] bg-gradient-to-r from-blue-600 via-sky-600 to-indigo-600 text-white overflow-hidden py-3">
            <div className="marquee-track">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
                <span key={`${item}-${i}`} className="inline-flex items-center gap-6 px-6 text-xs md:text-sm font-display font-semibold tracking-wide whitespace-nowrap">
                  <span>{item}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-200/80" aria-hidden="true" />
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 2. ALL 8 Learning Methods — Interactive Showcase */}
        <section
          id="methods"
          ref={methodsReveal.ref}
          className={`max-w-[1240px] mx-auto px-5 md:px-6 py-20 reveal-section ${methodsReveal.visible ? 'is-visible' : ''}`}
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-mono uppercase tracking-wider text-blue-700 dark:text-cyan-300 mb-2">
                All 8 ways your mind learns
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Click any method to see how enlight turns hard ideas crystal clear
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void openAppPage('learn')}
              className="self-start md:self-auto inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 dark:text-cyan-300 hover:underline cursor-pointer whitespace-nowrap"
            >
              Browse lessons
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* All 8 Method Cards Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {LEARNING_METHODS.map((method) => {
                const Icon = method.icon;
                const active = method.id === activeMethodId;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setActiveMethodId(method.id)}
                    className={`text-left rounded-2xl p-5 border transition-all cursor-pointer flex items-start gap-3.5 ${
                      active
                        ? 'glass-panel border-blue-500/70 dark:border-cyan-400/60 ring-2 ring-blue-500/15 shadow-lg shadow-blue-900/10 -translate-y-0.5'
                        : 'bg-white/75 dark:bg-white/[0.03] border-blue-200/70 dark:border-white/[0.09] hover:border-blue-400/60 hover:bg-white dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${method.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                        {method.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 mt-1">
                        {method.tagline}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live Interactive Method Preview Stage */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 glass-panel rounded-3xl p-6 md:p-7 space-y-5 border border-blue-300/60 dark:border-cyan-400/20">
              <div className="flex items-center justify-between gap-3">
                <div className={`text-xs font-mono uppercase tracking-wide font-semibold ${activeMethod.accent}`}>
                  Interactive preview · {activeMethod.title}
                </div>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {LEARNING_METHODS.findIndex((m) => m.id === activeMethod.id) + 1} / 8
                </span>
              </div>

              <div>
                <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {activeMethod.demoHeading}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 mt-1.5">
                  {activeMethod.demoBody}
                </p>
              </div>

              <MethodLiveStage methodId={activeMethod.id} />

              <button
                type="button"
                onClick={() => void openAppPage('dashboard')}
                className="w-full btn-futuristic inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-semibold cursor-pointer"
              >
                Try {activeMethod.title.toLowerCase()} in demo
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* 3. Group-Driven Competition Arena — Quarter Cup */}
        <section
          id="groups"
          ref={groupsReveal.ref}
          className={`blue-band border-y border-blue-200/80 dark:border-white/[0.08] py-20 reveal-section ${groupsReveal.visible ? 'is-visible' : ''}`}
        >
          <div className="max-w-[1240px] mx-auto px-5 md:px-6 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-2.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-amber-700 dark:text-amber-300 font-semibold">
                  <Crown className="w-4 h-4" />
                  <span>{quarterCup?.quarterLabel ?? 'Q1 2026'} · Group-driven competition</span>
                </div>
                <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Five rival houses. One Quarter Cup trophy.
                </h2>
                <p className="text-sm md:text-base leading-relaxed text-slate-700 dark:text-slate-300">
                  Every new student is sorted randomly into whichever group needs a teammate—so all five teams stay equally sized. Every XP you earn lifts your group&apos;s live score. At quarter close, the winning house wears the trophy in their header and profile achievements.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void openAppPage('groups')}
                className="self-start lg:self-auto btn-futuristic inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <Trophy className="w-4 h-4" />
                Open Quarter Cup leaderboard
              </button>
            </div>

            {/* Live 5-Group Crest & Overlap Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {groupsList.map((group, idx) => {
                const st = GROUP_STYLES[group.accent];
                const isChamp = group.id === champGroupId;
                const pct = Math.round((group.quarterXp / Math.max(1, maxGroupXp)) * 100);
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => void openAppPage('groups')}
                    className={`glass-panel glass-panel-hover rounded-3xl p-5 text-left flex flex-col justify-between gap-4 cursor-pointer border ${
                      isChamp ? 'border-amber-400/70 ring-1 ring-amber-400/30' : st.borderClass
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <GroupEmblem groupId={group.id} accent={group.accent} size="md" showTrophy={isChamp} />
                      <span className="font-mono text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
                        #{idx + 1}
                      </span>
                    </div>
                    <div>
                      <div className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                        {group.name}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">
                        {group.motto}
                      </p>
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-blue-100 dark:border-white/[0.08]">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {group.quarterXp.toLocaleString()} XP
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {group.memberCount}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-blue-100 dark:bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: st.barHex }}
                        />
                      </div>
                      {isChamp && (
                        <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1 pt-0.5">
                          <Trophy className="w-3 h-3" />
                          Reigning Cup Holder
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700 dark:text-slate-300 pt-1">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                Private competition: you see only your own personal XP and all five groups&apos; aggregate overlap—never other students&apos; names or scores.
              </span>
              <span className="font-mono text-blue-700 dark:text-cyan-300">Equal rosters · Zero pay-to-win</span>
            </div>
          </div>
        </section>

        {/* 4. Two Sick Age-Group Portals (5+ subjects & more coming) */}
        <section
          id="tracks"
          ref={tracksReveal.ref}
          className={`max-w-[1240px] mx-auto px-5 md:px-6 py-20 reveal-section ${tracksReveal.visible ? 'is-visible' : ''}`}
        >
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-mono uppercase tracking-wider text-blue-700 dark:text-cyan-300 mb-2">
              Age-adaptive tracks · Expanding library
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              Two tailored worlds—5 core subjects each, and more coming
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <div className="glass-panel glass-panel-hover rounded-3xl overflow-hidden flex flex-col">
              <div className="aspect-[16/9] bg-[#061229] overflow-hidden relative">
                <img
                  src="/src/assets/images/futuristic_track_u14_1797677418908.jpg"
                  alt="Translucent frosted-glass fraction wedges, glowing orbital globe, and water cycle spheres"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#061229]/75 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-5 text-xs font-mono font-semibold text-sky-200">
                  Below 14 · Discovery track · 5+ subjects
                </div>
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Math, History, Language, Science, Geography — and more coming soon
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Friendly visual metaphors, vivid story mode, step-by-step scaffolding, and guardian-safe defaults with zero open student chat or birth-date collection.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void enterDemo('under_14', 'dashboard')}
                    className="btn-futuristic inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer"
                  >
                    Enter Below 14 demo
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAppPage('learn', 'under_14')}
                    className="text-xs font-semibold text-blue-700 dark:text-cyan-300 hover:underline cursor-pointer"
                  >
                    Browse library
                  </button>
                </div>
              </div>
            </div>

            <div className="glass-panel glass-panel-hover rounded-3xl overflow-hidden flex flex-col">
              <div className="aspect-[16/9] bg-[#061229] overflow-hidden relative">
                <img
                  src="/src/assets/images/futuristic_track_14p_1797677419824.jpg"
                  alt="Translucent glass DNA helix interlaced with brushed titanium rings and luminous pathways"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#061229]/75 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-5 text-xs font-mono font-semibold text-sky-200">
                  14 and above · Analytical track · 5+ subjects
                </div>
              </div>
              <div className="p-7 flex-1 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Politics, Coding, Business, Advanced Science, Current Affairs — and more coming soon
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Neutral multi-perspective civic framing, dated source citations, algorithmic efficiency, unit economics, and media-literacy checks.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void enterDemo('14_plus', 'dashboard')}
                    className="btn-futuristic inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer"
                  >
                    Enter 14+ demo
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void openAppPage('learn', '14_plus')}
                    className="text-xs font-semibold text-blue-700 dark:text-cyan-300 hover:underline cursor-pointer"
                  >
                    Browse library
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Full Visible Fun Facts Deck */}
        <section
          id="facts"
          ref={factsReveal.ref}
          className={`max-w-[1240px] mx-auto px-5 md:px-6 py-16 reveal-section ${factsReveal.visible ? 'is-visible' : ''}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-blue-700 dark:text-cyan-300 mb-1.5">
                Curiosity spark · Always on view
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Random fun facts worth remembering
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setFactCursor((prev) => prev + 1)}
              className="self-start sm:self-auto glass-panel inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-blue-800 dark:text-cyan-300 hover:border-blue-500 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Shuffle fun facts
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {visibleFactDeck.map((fact) => (
              <div
                key={fact.id}
                className="glass-panel glass-panel-hover rounded-3xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-blue-700 dark:text-cyan-300">{fact.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{fact.dateLabel}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    {fact.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {fact.text}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-blue-100 dark:border-white/[0.08] text-xs">
                  <span className="text-slate-500 dark:text-slate-400 truncate pr-2">{fact.source}</span>
                  <button
                    type="button"
                    onClick={() => void openLessonFromFact(fact.learnMoreLessonId)}
                    className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-cyan-300 hover:underline cursor-pointer shrink-0"
                  >
                    Learn more
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Document Studio Feature Banner */}
        <section
          id="studio"
          ref={studioReveal.ref}
          className={`max-w-[1240px] mx-auto px-5 md:px-6 py-16 reveal-section ${studioReveal.visible ? 'is-visible' : ''}`}
        >
          <div className="glass-panel rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch border border-blue-300/60 dark:border-white/[0.1]">
            <div className="lg:col-span-6 p-8 md:p-12 flex flex-col justify-center space-y-5">
              <div className="w-10 h-10 rounded-xl bg-blue-500/12 border border-blue-400/30 text-blue-700 dark:text-cyan-300 flex items-center justify-center">
                <FileUp className="w-5 h-5" />
              </div>
              <p className="text-xs font-mono uppercase tracking-wider text-blue-700 dark:text-cyan-300">
                Document-to-Lesson Studio
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Drop a PDF. Leave with diagrams, audio, video &amp; quizzes.
              </h2>
              <p className="text-sm md:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Upload handouts, PDFs, DOCX files, or pasted lecture notes—processed privately in memory. Leave with structured reading sections, concept flows, narrated audio with captions, video storyboards, and practice checks.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] font-semibold text-blue-900 dark:text-sky-200">
                {['01 Upload file', '02 Read & map', '03 Listen / watch', '04 Earn XP'].map((step) => (
                  <div key={step} className="rounded-lg bg-blue-50/90 dark:bg-white/[0.05] border border-blue-200/70 dark:border-white/[0.08] px-2.5 py-2 text-center">
                    {step}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void openAppPage('studio')}
                className="self-start btn-futuristic inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-semibold cursor-pointer"
              >
                Launch Document Studio
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="lg:col-span-6 bg-[#061229] min-h-[280px] overflow-hidden">
              <img
                src="/src/assets/images/studio_doc_transform_1797676614602.jpg"
                alt="Document unfolding into text layout, audio waveform, and video storyboard streams"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
              />
            </div>
          </div>
        </section>

        {/* 7. High-Energy Blue Closing Call to Action */}
        <section className="max-w-[1240px] mx-auto px-5 md:px-6 pb-20 pt-4">
          <div className="rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 text-white p-9 md:p-14 shadow-2xl shadow-blue-900/20 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-sky-100">
                <Compass className="w-4 h-4" />
                <span>Jump right in · Zero friction</span>
              </div>
              <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
                Pick your age track, join your house, and start climbing the Quarter Cup.
              </h2>
              <p className="text-sm text-sky-100/95">
                Private by design: no date of birth collected, zero ads, no public individual rankings, and full account deletion anytime.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('signup')}
                className="px-7 py-3.5 rounded-xl bg-white text-blue-800 hover:bg-sky-50 font-semibold text-sm inline-flex items-center gap-2 shadow cursor-pointer whitespace-nowrap"
              >
                Create free account
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => void openAppPage('groups')}
                className="px-6 py-3.5 rounded-xl border border-white/40 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm cursor-pointer whitespace-nowrap"
              >
                See live standings
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Comprehensive Easy-Route Footer Site Map */}
      <footer className="border-t border-blue-200/80 dark:border-white/[0.08] bg-white/75 dark:bg-[#040711]/85 backdrop-blur-xl">
        <div className="max-w-[1240px] mx-auto px-5 md:px-6 py-12 grid grid-cols-2 md:grid-cols-5 gap-8 text-xs">
          <div className="col-span-2 md:col-span-1 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg btn-futuristic text-white font-display font-bold flex items-center justify-center text-sm">
                e
              </span>
              <span className="font-display font-bold text-base text-slate-900 dark:text-white">enlight</span>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Understand more. Remember better. Learn your way.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="font-display font-bold text-sm text-slate-900 dark:text-white">Explore</div>
            <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
              <li><button type="button" onClick={() => void openAppPage('dashboard')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Dashboard</button></li>
              <li><button type="button" onClick={() => void openAppPage('learn')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Learn Library (5+)</button></li>
              <li><button type="button" onClick={() => void openAppPage('studio')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Document Studio</button></li>
              <li><button type="button" onClick={() => void openAppPage('practice')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Practice Hub</button></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-display font-bold text-sm text-slate-900 dark:text-white">Compete &amp; Grow</div>
            <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
              <li><button type="button" onClick={() => void openAppPage('groups')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Groups &amp; Quarter Cup</button></li>
              <li><button type="button" onClick={() => void openAppPage('progress')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Progress Analytics</button></li>
              <li><button type="button" onClick={() => void openAppPage('achievements')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Achievements &amp; Trophy</button></li>
              <li><a href="#facts" className="hover:text-blue-700 dark:hover:text-cyan-300">Fun Facts</a></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-display font-bold text-sm text-slate-900 dark:text-white">Account</div>
            <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
              <li><button type="button" onClick={() => navigate('signup')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Create account</button></li>
              <li><button type="button" onClick={() => navigate('login')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Sign in</button></li>
              <li><button type="button" onClick={() => void openAppPage('profile')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Profile &amp; House</button></li>
              <li><button type="button" onClick={() => void openAppPage('settings')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Accessibility Settings</button></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-display font-bold text-sm text-slate-900 dark:text-white">Trust &amp; Policies</div>
            <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
              <li><button type="button" onClick={() => navigate('privacy')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Privacy &amp; Safety</button></li>
              <li><button type="button" onClick={() => navigate('privacy')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Guardian Notice</button></li>
              <li><button type="button" onClick={() => navigate('privacy')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Terms &amp; Neutrality</button></li>
              <li><button type="button" onClick={() => navigate('privacy')} className="hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer">Contact</button></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-blue-100 dark:border-white/[0.06] py-4 px-5 md:px-6 text-center text-[11px] text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} enlight · Private by design · Built for curious minds under 14 &amp; 14+.
        </div>
      </footer>
    </div>
  );
};
