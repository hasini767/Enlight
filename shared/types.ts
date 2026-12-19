export type AgeGroup = 'under_14' | '14_plus';

export type LearningPreference =
  | 'visual'
  | 'audio'
  | 'reading'
  | 'stories'
  | 'practice'
  | 'short_videos';

export type ExplanationStyle =
  | 'simple'
  | 'story'
  | 'visual'
  | 'real_world'
  | 'step_by_step'
  | 'exam_focused';

export type LearnerTitle =
  | 'The Pattern Finder'
  | 'The Curious Explorer'
  | 'The Story Strategist'
  | 'The Logic Builder'
  | 'The Visual Thinker'
  | 'The Big-Picture Learner'
  | 'The Question Master'
  | 'The Focused Challenger';

export type DiagramType = 'flowchart' | 'mind_map' | 'timeline' | 'concept_map' | 'comparison';

export interface DiagramNode {
  id: string;
  label: string;
  detail: string;
  group?: string;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface LessonDiagram {
  id: string;
  type: DiagramType;
  title: string;
  summary: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export interface StorySegment {
  heading: string;
  body: string;
}

export interface LessonStory {
  title: string;
  setting: string;
  characters: string[];
  segments: StorySegment[];
  keyConcept: string;
  reflectionQuestions: string[];
}

export interface VideoScene {
  id: string;
  timestamp: string;
  durationSec: number;
  title: string;
  caption: string;
  narration: string;
  visualPrompt: string;
  accent: 'indigo' | 'mint' | 'amber' | 'violet' | 'sky' | 'coral';
}

export interface BrainrotCard {
  id: string;
  hook: string;
  punchline: string;
  caption: string;
  accent: 'indigo' | 'mint' | 'amber' | 'violet' | 'coral' | 'sky';
}

export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_blank'
  | 'match_pairs'
  | 'arrange_steps'
  | 'short_answer'
  | 'scenario';

export interface QuizQuestion {
  id: string;
  lessonId: string;
  type: QuestionType;
  difficulty: 'foundational' | 'developing' | 'challenge';
  prompt: string;
  options?: string[];
  correctAnswer: string | string[];
  pairs?: { left: string; right: string }[];
  steps?: string[];
  explanation: string;
  conceptTag: string;
}

export interface ExplanationContent {
  style: ExplanationStyle;
  title: string;
  lead: string;
  sections: { heading: string; content: string; example?: string }[];
  analogy?: string;
  uncertaintyNote?: string;
  reflectiveQuestion: string;
  sourceMeta?: {
    source: string;
    date: string;
    confidenceLabel: 'verified' | 'balanced' | 'evergreen';
  };
  generatedBy?: 'groq' | 'gemini' | 'curated';
}

export interface LessonMedia {
  audioScript: string;
  durationLabel: string;
  transcript: { time: string; line: string }[];
  videoTitle: string;
  scenes: VideoScene[];
  brainrotCards: BrainrotCard[];
  heroImage?: string;
}

export interface Lesson {
  id: string;
  subjectId: string;
  subjectName: string;
  ageGroup: AgeGroup;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  summary: string;
  neutralityNote?: string;
  sourceMeta?: { source: string; date: string };
  explanations: Record<ExplanationStyle, ExplanationContent>;
  diagrams: LessonDiagram[];
  story: LessonStory;
  media: LessonMedia;
  questions: QuizQuestion[];
  isCustomDocumentLesson?: boolean;
  sourceFilename?: string;
  generatedBy?: 'groq' | 'gemini' | 'curated';
  synthesisNote?: string;
  createdAt?: string;
}

export interface Subject {
  id: string;
  name: string;
  ageGroup: AgeGroup;
  tagline: string;
  description: string;
  accent: 'indigo' | 'mint' | 'amber' | 'coral' | 'violet' | 'sky';
  lessonIds: string[];
  iconName: string;
}

export interface RandomFact {
  id: string;
  title: string;
  text: string;
  category:
    | 'Technology'
    | 'Science'
    | 'History'
    | 'Contemporary issues'
    | 'Media literacy'
    | 'Everyday problem solving';
  source: string;
  dateLabel: string;
  isContemporary: boolean;
  learnMoreLessonId?: string;
  ageGroup?: AgeGroup | 'both';
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  iconName: string;
  requirement: string;
  accent: 'indigo' | 'mint' | 'amber' | 'violet' | 'coral' | 'sky';
}

export interface Achievement {
  badgeId: string;
  earnedAt: string;
  note: string;
}

export interface ProgressEntry {
  lessonId: string;
  subjectId: string;
  completed: boolean;
  masteryPercent: number;
  bestScore: number;
  attempts: number;
  minutesSpent: number;
  lastStyleUsed: ExplanationStyle;
  missedConcepts: string[];
  lastVisitedAt: string;
}

export interface AssessmentResult {
  id: string;
  lessonId: string;
  lessonTitle: string;
  score: number;
  total: number;
  percent: number;
  strengths: string[];
  areasToReview: string[];
  recommendedNextLessonId?: string;
  encouragement: string;
  xpEarned: number;
  createdAt: string;
}

export interface AccessibilitySettings {
  theme: 'light' | 'dark';
  fontScale: 'default' | 'large' | 'xlarge';
  reducedMotion: boolean;
  captionsEnabled: boolean;
  speechRate: number;
  pauseStreakReminders: boolean;
  shortFormModeAllowed: boolean;
}

export type GroupId =
  | 'obsidian_vanguard'
  | 'solar_dominion'
  | 'apex_syndicate'
  | 'cipher_legion'
  | 'valkyrie_order';

export interface StudentGroup {
  id: GroupId;
  name: string;
  motto: string;
  accent: 'indigo' | 'amber' | 'cyan' | 'violet' | 'mint';
  memberCount: number;
  quarterXp: number;
  allTimeXp: number;
  trophiesWon: number;
}

export interface QuarterCupSummary {
  quarterLabel: string;
  leadingGroupId: GroupId;
  previousChampionGroupId: GroupId;
  groups: StudentGroup[];
  privacyNote: string;
}

export interface StudentProfile {
  id: string;
  displayName: string;
  username: string;
  emailMasked?: string;
  groupId: GroupId;
  groupContributedXp: number;
  quarterTrophiesWon: number;
  ageGroup: AgeGroup;
  preferences: LearningPreference[];
  favoriteSubjects: string[];
  learnerTitle: LearnerTitle;
  onboardingComplete: boolean;
  isDemoMode: boolean;
  xp: number;
  level: number;
  streakDays: number;
  longestStreakDays: number;
  weeklyMinutes: number;
  weeklyGoalMinutes: number;
  reviewStreakDays: number;
  comebackBonusAvailable: boolean;
  dailyChallengeCompleted: boolean;
  achievements: Achievement[];
  progress: Record<string, ProgressEntry>;
  assessments: AssessmentResult[];
  settings: AccessibilitySettings;
  createdAt: string;
}

export interface DocumentLessonJob {
  id: string;
  filename: string;
  wordCount: number;
  ageGroup: AgeGroup;
  generatedBy: 'groq' | 'gemini' | 'curated';
  synthesisNote?: string;
  lesson: Lesson;
}

export interface AuthStateResponse {
  authenticated: boolean;
  mode: 'demo' | 'clerk';
  clerkConfigured: boolean;
  groqConfigured: boolean;
  hindsightConfigured: boolean;
  geminiConfigured: boolean;
  profile: StudentProfile | null;
}

export type DocAgentMode = 'tutor' | 'quiz_me' | 'summarize' | 'eli5';

export type MemoryKind =
  | 'preference'
  | 'mistake'
  | 'lesson_note'
  | 'strength'
  | 'doc_fact'
  | 'doc_question'
  | 'confusion';

export interface HindsightMemoryItem {
  id: string;
  userId: string;
  docId?: string;
  docTitle?: string;
  kind: MemoryKind;
  content: string;
  createdAt: string;
}

export interface AgentTraceStep {
  tool: 'recall_memory' | 'search_document' | 'reason' | 'store_memory';
  label: string;
  detail: string;
}

export interface DocCitation {
  excerpt: string;
  sectionLabel: string;
}

export interface DocAgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: DocAgentMode;
  provider?: 'groq' | 'gemini' | 'local';
  memorySource?: 'hindsight' | 'local';
  recalledMemories?: string[];
  savedMemories?: string[];
  citations?: DocCitation[];
  followUps?: string[];
  trace?: AgentTraceStep[];
  createdAt: string;
}

export interface StudioDocumentSummary {
  docId: string;
  filename: string;
  title: string;
  wordCount: number;
  preview: string;
  createdAt: string;
  messageCount: number;
}

export interface DocAgentChatResponse {
  userMessage: DocAgentMessage;
  assistantMessage: DocAgentMessage;
  memories: HindsightMemoryItem[];
  memorySource: 'hindsight' | 'local';
}

