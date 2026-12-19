import type {
  AgeGroup,
  AssessmentResult,
  ExplanationContent,
  ExplanationStyle,
  LearnerTitle,
  LearningPreference,
  Lesson,
  LessonDiagram,
  LessonStory,
  StudentProfile,
} from '../../shared/types.ts';
import { db } from '../db.ts';
import { generateStructuredJson } from './aiService.ts';
import { cleanExtractedText, selectRepresentativeStudyText } from './documentParser.ts';
import { memoryService } from './hindsightService.ts';

export function computeLearnerTitle(preferences: LearningPreference[], favoriteSubjects: string[]): LearnerTitle {
  const prefSet = new Set(preferences);
  if (prefSet.has('stories')) return 'The Story Strategist';
  if (prefSet.has('visual') && prefSet.has('practice')) return 'The Visual Thinker';
  if (prefSet.has('practice') && favoriteSubjects.some((s) => s.includes('coding') || s.includes('math'))) {
    return 'The Logic Builder';
  }
  if (prefSet.has('reading') && favoriteSubjects.some((s) => s.includes('politics') || s.includes('current'))) {
    return 'The Question Master';
  }
  if (prefSet.has('short_videos') || prefSet.has('audio')) return 'The Big-Picture Learner';
  if (prefSet.has('visual')) return 'The Pattern Finder';
  if (prefSet.has('practice')) return 'The Focused Challenger';
  return 'The Curious Explorer';
}

export function awardBadgeIfMissing(profile: StudentProfile, badgeId: string, note: string): boolean {
  if (profile.achievements.some((a) => a.badgeId === badgeId)) return false;
  profile.achievements.unshift({
    badgeId,
    earnedAt: new Date().toISOString(),
    note,
  });
  return true;
}

export function addXp(profile: StudentProfile, delta: number) {
  profile.xp = Math.max(0, profile.xp + delta);
  profile.level = Math.max(1, Math.floor(profile.xp / 120) + 1);
  if (delta > 0 && profile.groupId) {
    profile.groupContributedXp = (profile.groupContributedXp ?? 0) + delta;
    db.contributeXpToGroup(profile.groupId, delta);
  }
}

const STOP_WORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'almost', 'alone', 'along', 'already', 'always',
  'among', 'another', 'around', 'because', 'become', 'before', 'behind', 'below', 'between', 'beyond',
  'cannot', 'could', 'course', 'different', 'during', 'either', 'enough', 'every', 'example', 'first',
  'found', 'general', 'given', 'having', 'however', 'important', 'including', 'inside', 'instead',
  'large', 'later', 'learn', 'learning', 'lesson', 'little', 'making', 'maybe', 'means', 'might',
  'never', 'nothing', 'number', 'often', 'other', 'others', 'outside', 'particular', 'people',
  'person', 'place', 'point', 'possible', 'probably', 'question', 'rather', 'really', 'second',
  'section', 'should', 'since', 'small', 'something', 'sometimes', 'still', 'study', 'table',
  'their', 'there', 'these', 'thing', 'things', 'think', 'those', 'though', 'three', 'through',
  'together', 'toward', 'under', 'understand', 'until', 'using', 'usually', 'where', 'whether',
  'which', 'while', 'within', 'without', 'world', 'would', 'contents', 'chapter', 'basics', 'guide',
]);

export class ExplanationService {
  async generate(
    profile: StudentProfile,
    lesson: Lesson,
    style: ExplanationStyle,
  ): Promise<ExplanationContent> {
    const fallback = lesson.explanations[style] || lesson.explanations.simple;
    const memories = await memoryService.recall(profile.id, `${lesson.subjectName} ${lesson.title}`);
    const missed = profile.progress[lesson.id]?.missedConcepts ?? [];

    const sourceDoc = lesson.isCustomDocumentLesson
      ? db.getSourceDocument(profile.id, lesson.id)
      : null;
    const sourceContext = sourceDoc
      ? `\n\nKey passages from the student's uploaded document (${sourceDoc.filename}):\n${selectRepresentativeStudyText(sourceDoc.text, 4500)}`
      : `\n\nLesson summary for grounding: ${lesson.summary}`;

    const styleGuidance: Record<ExplanationStyle, string> = {
      simple: 'Explain in crystal-clear everyday words so a curious learner immediately clicks. Start with the big picture, then unpack 3 building blocks.',
      story: 'Frame the explanation as a memorable mini-narrative showing a character using the concept to solve a concrete problem.',
      visual: 'Describe mental pictures, spatial layouts, comparisons, and before/after diagrams in words so the learner can picture how the parts fit together.',
      real_world: 'Tie every idea to practical, everyday or career applications showing why people actually care about this topic.',
      step_by_step: 'Break the concept into a clear numbered sequence (Step 1 → Step 2 → Step 3 → Step 4) with a concrete worked example.',
      exam_focused: 'Highlight crisp definitions, key distinctions, common mistakes to avoid, and quick memory cues for recall.',
    };

    const prompt = `Create a ${style.replace('_', ' ')} explanation for the lesson "${lesson.title}" (${lesson.subjectName}).
Style goal: ${styleGuidance[style]}
Age group: ${profile.ageGroup === 'under_14' ? 'Under 14 (warm, clear, vivid, never condescending)' : '14 and above (mature, crisp, analytical, zero fluff)'}.
Student learning preferences: ${profile.preferences.join(', ')}.
Previous missed concepts: ${missed.join(', ') || 'none recorded yet'}.
Context from learner memory: ${memories.join(' | ') || 'none yet'}.
${lesson.neutralityNote ? `Strict neutrality requirement: ${lesson.neutralityNote}` : ''}${sourceContext}

Do NOT copy raw headings or bullet dumps verbatim. Synthesize the ideas so a student truly understands how and why they work.`;

    const schema: Record<string, unknown> = {
      type: 'object',
      properties: {
        title: { type: 'string' },
        lead: { type: 'string' },
        sections: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string' },
              content: { type: 'string' },
              example: { type: 'string' },
            },
            required: ['heading', 'content'],
          },
        },
        analogy: { type: 'string' },
        uncertaintyNote: { type: 'string' },
        reflectiveQuestion: { type: 'string' },
      },
      required: ['title', 'lead', 'sections', 'reflectiveQuestion'],
    };

    const aiRes = await generateStructuredJson<Omit<ExplanationContent, 'style' | 'generatedBy'>>(
      'You are an extraordinary educator for enlight. Never copy raw notes blindly—explain the underlying idea clearly with concrete analogies, examples, and why it matters.',
      prompt,
      (parsed) => {
        if (!parsed || typeof parsed !== 'object') return null;
        const p = parsed as Record<string, unknown>;
        if (typeof p.title !== 'string' || typeof p.lead !== 'string' || !Array.isArray(p.sections)) return null;
        const sections = p.sections
          .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
          .map((s) => ({
            heading: String(s.heading || 'Key idea').slice(0, 120),
            content: String(s.content || '').slice(0, 900),
            example: typeof s.example === 'string' && s.example.trim() ? s.example.slice(0, 360) : undefined,
          }))
          .filter((s) => s.content.length > 0);
        if (sections.length === 0) return null;
        return {
          title: p.title.slice(0, 140),
          lead: p.lead.slice(0, 480),
          sections: sections.slice(0, 4),
          analogy: typeof p.analogy === 'string' && p.analogy.trim() ? p.analogy.slice(0, 380) : undefined,
          uncertaintyNote:
            typeof p.uncertaintyNote === 'string' && p.uncertaintyNote.trim()
              ? p.uncertaintyNote.slice(0, 380)
              : undefined,
          reflectiveQuestion:
            typeof p.reflectiveQuestion === 'string' && p.reflectiveQuestion.trim()
              ? p.reflectiveQuestion.slice(0, 280)
              : fallback.reflectiveQuestion,
          sourceMeta: fallback.sourceMeta,
        };
      },
      { schema, maxTokens: 2048, timeoutMs: 28000, thinkingLevel: 'low' },
    );

    if (aiRes.data) {
      await memoryService.remember(profile.id, 'lesson_note', `Explored ${lesson.title} using ${style} style.`);
      return { ...aiRes.data, style, generatedBy: aiRes.provider };
    }
    return { ...fallback, generatedBy: 'curated' };
  }
}

export class StoryService {
  async generate(profile: StudentProfile, lesson: Lesson): Promise<LessonStory & { generatedBy?: string }> {
    const sourceDoc = lesson.isCustomDocumentLesson
      ? db.getSourceDocument(profile.id, lesson.id)
      : null;
    const grounding = sourceDoc
      ? selectRepresentativeStudyText(sourceDoc.text, 4000)
      : `${lesson.title}: ${lesson.summary}`;

    const prompt = `Write a genuinely gripping, crystal-clear 3-scene educational story teaching the REAL core ideas of "${lesson.title}" (${lesson.subjectName}) for age group ${profile.ageGroup === 'under_14' ? 'Below 14' : '14 and above'}.

Important rules:
- Characters MUST face a concrete problem that can only be solved by understanding and applying the concept itself (never just reading a textbook or PDF aloud!).
- Make each scene advance the plot and reveal a piece of how the concept actually works.
- Keep paragraphs punchy, vivid, humane, and accurate.

Topic grounding:
${grounding}`;

    const schema: Record<string, unknown> = {
      type: 'object',
      properties: {
        title: { type: 'string' },
        setting: { type: 'string' },
        characters: { type: 'array', items: { type: 'string' } },
        segments: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string' },
              body: { type: 'string' },
            },
            required: ['heading', 'body'],
          },
        },
        keyConcept: { type: 'string' },
        reflectionQuestions: { type: 'array', items: { type: 'string' } },
      },
      required: ['title', 'setting', 'characters', 'segments', 'keyConcept', 'reflectionQuestions'],
    };

    const res = await generateStructuredJson<LessonStory>(
      'You craft vivid, accurate short educational stories where characters actually apply the concept to solve a problem.',
      prompt,
      (parsed) => {
        if (!parsed || typeof parsed !== 'object') return null;
        const p = parsed as Record<string, unknown>;
        if (typeof p.title !== 'string' || !Array.isArray(p.segments) || typeof p.keyConcept !== 'string') return null;
        const segments = p.segments
          .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
          .map((s) => ({ heading: String(s.heading || 'Scene').slice(0, 90), body: String(s.body || '').slice(0, 750) }))
          .filter((s) => s.body.length > 0);
        if (segments.length === 0) return null;
        return {
          title: p.title.slice(0, 120),
          setting: typeof p.setting === 'string' ? p.setting.slice(0, 160) : lesson.story.setting,
          characters: Array.isArray(p.characters) ? p.characters.map(String).slice(0, 4) : lesson.story.characters,
          segments: segments.slice(0, 4),
          keyConcept: p.keyConcept.slice(0, 320),
          reflectionQuestions: Array.isArray(p.reflectionQuestions)
            ? p.reflectionQuestions.map(String).slice(0, 3)
            : lesson.story.reflectionQuestions,
        };
      },
      { schema, maxTokens: 2048, timeoutMs: 28000, thinkingLevel: 'low' },
    );
    if (res.data) return { ...res.data, generatedBy: res.provider };
    return { ...lesson.story, generatedBy: 'curated' };
  }
}

export class AssessmentService {
  evaluate(
    profile: StudentProfile,
    lesson: Lesson,
    answers: Record<string, string | string[]>,
  ): { result: AssessmentResult; newBadges: string[] } {
    const strengths: string[] = [];
    const areasToReview: string[] = [];
    let score = 0;

    for (const q of lesson.questions) {
      const userAns = answers[q.id];
      let correct = false;

      if (q.type === 'arrange_steps' || q.type === 'match_pairs') {
        const expected = Array.isArray(q.correctAnswer) ? q.correctAnswer : [String(q.correctAnswer)];
        const given = Array.isArray(userAns) ? userAns : [];
        correct =
          given.length === expected.length &&
          expected.every((val, idx) => String(given[idx] ?? '').trim().toLowerCase() === val.trim().toLowerCase());
      } else if (q.type === 'short_answer') {
        const given = String(userAns ?? '').trim().toLowerCase();
        const key = String(q.correctAnswer).trim().toLowerCase();
        correct = given.length >= 12 || (key.length > 0 && given.includes(key));
      } else {
        const given = String(userAns ?? '').trim().toLowerCase();
        const expected = String(q.correctAnswer).trim().toLowerCase();
        correct = given === expected;
      }

      if (correct) {
        score += 1;
        strengths.push(q.conceptTag);
      } else {
        areasToReview.push(q.conceptTag);
      }
    }

    const total = Math.max(1, lesson.questions.length);
    const percent = Math.round((score / total) * 100);
    const xpEarned = 25 + score * 15 + (percent >= 80 ? 20 : 0);

    const existing = profile.progress[lesson.id];
    profile.progress[lesson.id] = {
      lessonId: lesson.id,
      subjectId: lesson.subjectId,
      completed: true,
      masteryPercent: Math.max(existing?.masteryPercent ?? 0, percent),
      bestScore: Math.max(existing?.bestScore ?? 0, percent),
      attempts: (existing?.attempts ?? 0) + 1,
      minutesSpent: (existing?.minutesSpent ?? 0) + Math.max(4, Math.round(lesson.estimatedMinutes * 0.6)),
      lastStyleUsed: existing?.lastStyleUsed ?? 'simple',
      missedConcepts: areasToReview,
      lastVisitedAt: new Date().toISOString(),
    };

    profile.weeklyMinutes += Math.max(4, Math.round(lesson.estimatedMinutes * 0.6));
    addXp(profile, xpEarned);

    const newBadges: string[] = [];
    if (awardBadgeIfMissing(profile, 'badge-first-step', `Completed ${lesson.title}`)) {
      newBadges.push('badge-first-step');
    }
    if (awardBadgeIfMissing(profile, 'badge-quiz-builder', `Submitted practice for ${lesson.title}`)) {
      newBadges.push('badge-quiz-builder');
    }
    if (percent >= 80 && awardBadgeIfMissing(profile, 'badge-mastery-80', `Reached ${percent}% mastery on ${lesson.title}`)) {
      newBadges.push('badge-mastery-80');
    }
    if (profile.streakDays >= 3 && awardBadgeIfMissing(profile, 'badge-streak-3', 'Kept a calm 3-day rhythm')) {
      newBadges.push('badge-streak-3');
    }

    const groupLessons = db.getLessons(profile.ageGroup);
    const nextLesson =
      groupLessons.find((l) => l.id !== lesson.id && !profile.progress[l.id]?.completed) ||
      groupLessons.find((l) => l.id !== lesson.id);

    const encouragement =
      percent >= 90
        ? 'Strong command of the core ideas—you explained and applied them cleanly.'
        : percent >= 70
          ? 'You are building real momentum. A quick glance at the missed concept will lock it in.'
          : 'This concept needs another look—try switching explanation style or checking the story mode.';

    const result: AssessmentResult = {
      id: `assess_${Date.now()}`,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      score,
      total,
      percent,
      strengths: Array.from(new Set(strengths)),
      areasToReview: Array.from(new Set(areasToReview)),
      recommendedNextLessonId: nextLesson?.id,
      encouragement,
      xpEarned,
      createdAt: new Date().toISOString(),
    };

    profile.assessments.unshift(result);
    profile.assessments = profile.assessments.slice(0, 25);
    db.saveProfile(profile);

    if (areasToReview.length > 0) {
      void memoryService.remember(
        profile.id,
        'mistake',
        `Needs gentle review on ${areasToReview.join(', ')} from ${lesson.title}`,
      );
    }

    return { result, newBadges };
  }
}

interface SynthesizedDocPayload {
  title: string;
  subtitle: string;
  summary: string;
  coreConcepts: {
    heading: string;
    explanation: string;
    example: string;
    commonMistake: string;
  }[];
  explanationLeads: {
    simple: string;
    visual: string;
    real_world: string;
    step_by_step: string;
    exam_focused: string;
  };
  analogy: string;
  reflectiveQuestion: string;
  flowchart: {
    title: string;
    summary: string;
    steps: { label: string; detail: string; edgeLabel?: string }[];
  };
  mindMap: {
    title: string;
    centerLabel: string;
    centerDetail: string;
    branches: { label: string; detail: string; relation: string }[];
  };
  story: {
    title: string;
    setting: string;
    characters: string[];
    segments: { heading: string; body: string }[];
    keyConcept: string;
    reflectionQuestions: string[];
  };
  videoScenes: {
    title: string;
    narration: string;
    caption: string;
    keyPoints: string[];
  }[];
  audioScript: string;
  quickRecapCards: {
    hook: string;
    punchline: string;
    takeaway: string;
  }[];
  questions: {
    prompt: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    conceptTag: string;
  }[];
}

const DOC_SYNTHESIS_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    summary: { type: 'string' },
    coreConcepts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string' },
          explanation: { type: 'string' },
          example: { type: 'string' },
          commonMistake: { type: 'string' },
        },
        required: ['heading', 'explanation', 'example', 'commonMistake'],
      },
    },
    explanationLeads: {
      type: 'object',
      properties: {
        simple: { type: 'string' },
        visual: { type: 'string' },
        real_world: { type: 'string' },
        step_by_step: { type: 'string' },
        exam_focused: { type: 'string' },
      },
      required: ['simple', 'visual', 'real_world', 'step_by_step', 'exam_focused'],
    },
    analogy: { type: 'string' },
    reflectiveQuestion: { type: 'string' },
    flowchart: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        summary: { type: 'string' },
        steps: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              detail: { type: 'string' },
              edgeLabel: { type: 'string' },
            },
            required: ['label', 'detail'],
          },
        },
      },
      required: ['title', 'summary', 'steps'],
    },
    mindMap: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        centerLabel: { type: 'string' },
        centerDetail: { type: 'string' },
        branches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              detail: { type: 'string' },
              relation: { type: 'string' },
            },
            required: ['label', 'detail', 'relation'],
          },
        },
      },
      required: ['title', 'centerLabel', 'centerDetail', 'branches'],
    },
    story: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        setting: { type: 'string' },
        characters: { type: 'array', items: { type: 'string' } },
        segments: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string' },
              body: { type: 'string' },
            },
            required: ['heading', 'body'],
          },
        },
        keyConcept: { type: 'string' },
        reflectionQuestions: { type: 'array', items: { type: 'string' } },
      },
      required: ['title', 'setting', 'characters', 'segments', 'keyConcept', 'reflectionQuestions'],
    },
    videoScenes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          narration: { type: 'string' },
          caption: { type: 'string' },
          keyPoints: { type: 'array', items: { type: 'string' } },
        },
        required: ['title', 'narration', 'caption', 'keyPoints'],
      },
    },
    audioScript: { type: 'string' },
    quickRecapCards: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          hook: { type: 'string' },
          punchline: { type: 'string' },
          takeaway: { type: 'string' },
        },
        required: ['hook', 'punchline', 'takeaway'],
      },
    },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          prompt: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          correctAnswer: { type: 'string' },
          explanation: { type: 'string' },
          conceptTag: { type: 'string' },
        },
        required: ['prompt', 'options', 'correctAnswer', 'explanation', 'conceptTag'],
      },
    },
  },
  required: [
    'title',
    'subtitle',
    'summary',
    'coreConcepts',
    'explanationLeads',
    'analogy',
    'reflectiveQuestion',
    'flowchart',
    'mindMap',
    'story',
    'videoScenes',
    'audioScript',
    'quickRecapCards',
    'questions',
  ],
};

function sanitizeTitle(filename: string): string {
  return (
    filename
      .replace(/\.[^/.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b(sm|final|copy|v\d+)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim() || 'Uploaded Study Notes'
  );
}

function extractCleanSentences(rawText: string): string[] {
  const cleaned = selectRepresentativeStudyText(cleanExtractedText(rawText), 14000);
  const parts = cleaned
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/\s+/g, ' ').replace(/^[·•\-*\d.)\s]+/, '').trim())
    .filter((s) => {
      if (s.length < 36 || s.length > 290) return false;
      if (/table of contents|all rights reserved|copyright|isbn|--\s*\d+/i.test(s)) return false;
      const letters = s.replace(/[^a-zA-Z]/g, '');
      const upper = s.replace(/[^A-Z]/g, '');
      if (letters.length > 10 && upper.length / letters.length > 0.55) return false;
      if ((s.match(/·/g) ?? []).length >= 3) return false;
      return true;
    });

  // Deduplicate near-identical sentences
  const unique: string[] = [];
  const seenPrefixes = new Set<string>();
  for (const s of parts) {
    const key = s.toLowerCase().slice(0, 42);
    if (!seenPrefixes.has(key)) {
      seenPrefixes.add(key);
      unique.push(s);
    }
  }

  // Score sentences by explanatory clarity
  return unique
    .map((text, idx) => {
      let score = 0;
      if (/\b(is a|are |means |refers to|defined as|used to|allows |helps |because |therefore |for example|such as|consists of|works by|returns|combines|filters|stores|creates|modifies|difference between)\b/i.test(text)) {
        score += 5;
      }
      if (text.length >= 60 && text.length <= 210) score += 2;
      if (idx < 30) score += 1;
      return { text, score, idx };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 16)
    .sort((a, b) => a.idx - b.idx)
    .map((x) => x.text);
}

function extractTopicPhrases(text: string, fallbackTitle: string): string[] {
  const counts = new Map<string, number>();
  // Prefer capitalized multi-word terms or acronyms (e.g., "Primary Key", "DDL", "Data Manipulation")
  const phraseMatches = text.match(/\b([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,}){0,2}|[A-Z]{2,5})\b/g) ?? [];
  for (const raw of phraseMatches) {
    const clean = raw.trim();
    const lower = clean.toLowerCase();
    if (clean.length < 3 || STOP_WORDS.has(lower)) continue;
    if (/^(THE|AND|FOR|NOT|BUT|WITH|FROM|THIS|THAT|PAGE|UNIT|PART|TABLE|CONTENTS|LET)$/i.test(clean)) continue;
    counts.set(clean, (counts.get(clean) ?? 0) + 1);
  }

  const ranked = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term);

  if (ranked.length >= 5) return ranked.slice(0, 6);

  const words = (text.match(/\b[A-Za-z]{5,}\b/g) ?? [])
    .map((w) => w.toLowerCase())
    .filter((w) => !STOP_WORDS.has(w));
  const wordCounts = new Map<string, number>();
  for (const w of words) wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
  const topWords = Array.from(wordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w[0].toUpperCase() + w.slice(1));

  const combined = Array.from(new Set([...ranked, ...topWords]));
  while (combined.length < 5) {
    combined.push(['Core Idea', 'How It Works', 'Key Rule', 'Application', 'Review Point'][combined.length]);
  }
  return combined.slice(0, 6) || [fallbackTitle];
}

export class DocumentStudioService {
  /**
   * Builds a clean, non-repetitive offline summary lesson if both Groq and Gemini
   * are temporarily unavailable. Strips PDF noise, avoids duplicate sentences across
   * tabs, and never inserts nonsensical quiz distractors.
   */
  private buildHeuristicLesson(
    filename: string,
    rawText: string,
    ageGroup: AgeGroup,
    existingId?: string,
    synthesisNote?: string,
  ): Lesson {
    const cleanTitle = sanitizeTitle(filename);
    const sentences = extractCleanSentences(rawText);
    const terms = extractTopicPhrases(selectRepresentativeStudyText(rawText, 12000), cleanTitle);
    const t1 = terms[0] ?? 'Core Idea';
    const t2 = terms[1] ?? 'Structure';
    const t3 = terms[2] ?? 'Process';
    const t4 = terms[3] ?? 'Application';
    const t5 = terms[4] ?? 'Key Takeaway';

    const pick = (i: number, fallback: string) => sentences[i] ?? fallback;
    const id = existingId || `doc-lesson-${Date.now()}`;
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const monthStr = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

    const s0 = pick(0, `${cleanTitle} introduces core foundations around ${t1} and ${t2}.`);
    const s1 = pick(1, `As ideas build, ${t2} connects with ${t3} to turn rules into working results.`);
    const s2 = pick(2, `${t3} is applied in practice whenever you need to organize or transform information.`);
    const s3 = pick(3, `Watch how ${t4} links back to ${t1} so each rule supports the overall goal.`);
    const s4 = pick(4, `Reviewing ${t5} alongside ${t1} helps solidify the mental model before moving on.`);
    const s5 = pick(5, `Comparing ${t2} and ${t4} clarifies when to apply each approach accurately.`);

    const flowchart: LessonDiagram = {
      id: `diag-flow-${id}`,
      type: 'flowchart',
      title: `How ${cleanTitle} Fits Together`,
      summary: `Key ideas pulled from clean passages in ${filename} (offline mode — click Regenerate for deeper AI synthesis).`,
      nodes: [
        { id: 'd1', label: t1, detail: s0 },
        { id: 'd2', label: t2, detail: s1 },
        { id: 'd3', label: t3, detail: s2 },
        { id: 'd4', label: t4, detail: s3 },
      ],
      edges: [
        { from: 'd1', to: 'd2', label: 'builds into' },
        { from: 'd2', to: 'd3', label: 'enables' },
        { from: 'd3', to: 'd4', label: 'applied in' },
      ],
    };

    const mindMap: LessonDiagram = {
      id: `diag-map-${id}`,
      type: 'mind_map',
      title: `Concept Map: ${cleanTitle}`,
      summary: 'Explore how each recurring topic connects back to the central theme.',
      nodes: [
        { id: 'mm0', label: cleanTitle.slice(0, 32), detail: s0 },
        { id: 'mm1', label: t1, detail: s1, group: 'Foundation' },
        { id: 'mm2', label: t2, detail: s2, group: 'Core rule' },
        { id: 'mm3', label: t3, detail: s3, group: 'Action' },
        { id: 'mm4', label: t5, detail: s4, group: 'Takeaway' },
      ],
      edges: [
        { from: 'mm0', to: 'mm1', label: 'starts with' },
        { from: 'mm0', to: 'mm2', label: 'relies on' },
        { from: 'mm0', to: 'mm3', label: 'executes via' },
        { from: 'mm0', to: 'mm4', label: 'leads to' },
      ],
    };

    const coreSections = [
      { heading: `1. ${t1}`, content: s0, example: s2 },
      { heading: `2. ${t2} & ${t3}`, content: s1, example: s3 },
      { heading: `3. Putting ${t4} Together`, content: s4, example: s5 },
    ];

    const makeMeta = () => ({
      source: `Uploaded file: ${filename}`,
      date: monthStr,
      confidenceLabel: 'evergreen' as const,
    });

    return {
      id,
      subjectId: ageGroup === 'under_14' ? 'language-u14' : 'current-affairs-14p',
      subjectName: 'Document Studio',
      ageGroup,
      title: cleanTitle,
      subtitle: `Structured study guide built from ${filename}.`,
      estimatedMinutes: Math.max(6, Math.min(20, Math.ceil(rawText.split(/\s+/).length / 180))),
      difficulty: ageGroup === 'under_14' ? 'foundational' : 'intermediate',
      summary: `Covers key concepts including ${t1}, ${t2}, ${t3}, and ${t4}. ${s0}`.slice(0, 290),
      sourceMeta: { source: filename, date: dateStr },
      isCustomDocumentLesson: true,
      sourceFilename: filename,
      generatedBy: 'curated',
      synthesisNote:
        synthesisNote ||
        'Generated in offline summary mode. Click "Regenerate with AI" to build a deeper explained lesson, custom story, and smarter diagrams.',
      createdAt: new Date().toISOString(),
      explanations: {
        simple: {
          style: 'simple',
          title: `Big Picture: ${cleanTitle}`,
          lead: `This guide highlights how ${t1}, ${t2}, and ${t3} work together based on your uploaded notes.`,
          sections: coreSections,
          analogy: `Think of ${cleanTitle} like a blueprint: ${t1} lays the frame while ${t2} and ${t3} explain how things move inside it.`,
          reflectiveQuestion: `In one sentence, how does ${t1} connect to ${t3}?`,
          sourceMeta: makeMeta(),
          generatedBy: 'curated',
        },
        story: {
          style: 'story',
          title: `Story Angle: ${cleanTitle}`,
          lead: `Follow how a real problem is solved step by step using ${t1} and ${t2}.`,
          sections: [
            { heading: 'The Challenge', content: s0 },
            { heading: 'Applying the Ideas', content: `${s1} ${s2}` },
          ],
          reflectiveQuestion: `Where might someone run into a mistake if they skipped ${t2}?`,
          sourceMeta: makeMeta(),
          generatedBy: 'curated',
        },
        visual: {
          style: 'visual',
          title: `Visual Blueprint: ${cleanTitle}`,
          lead: `Picture four connected blocks: ${t1} → ${t2} → ${t3} → ${t4}.`,
          sections: [
            { heading: 'Input / Setup', content: s0 },
            { heading: 'Transformation', content: s1 },
            { heading: 'Result / Insight', content: s3 },
          ],
          reflectiveQuestion: `Which link in the chain (${t1} → ${t2} → ${t3}) feels least clear?`,
          sourceMeta: makeMeta(),
          generatedBy: 'curated',
        },
        real_world: {
          style: 'real_world',
          title: `Real-World View: ${cleanTitle}`,
          lead: `Why ${t1} and ${t4} show up in real projects and day-to-day problem solving.`,
          sections: [
            { heading: `Why ${t1} Matters`, content: s2 },
            { heading: `Putting ${t4} to Work`, content: s5 },
          ],
          reflectiveQuestion: `Name one practical place you might use ${t3} this week.`,
          sourceMeta: makeMeta(),
          generatedBy: 'curated',
        },
        step_by_step: {
          style: 'step_by_step',
          title: `Step-by-Step Guide: ${cleanTitle}`,
          lead: `Work through ${cleanTitle} one manageable layer at a time.`,
          sections: [
            { heading: `Step 1 — Start with ${t1}`, content: s0 },
            { heading: `Step 2 — Connect ${t2}`, content: s1 },
            { heading: `Step 3 — Practice ${t3}`, content: s2 },
            { heading: `Step 4 — Check ${t4}`, content: s3 },
          ],
          reflectiveQuestion: `Which step would you review first before a quiz?`,
          sourceMeta: makeMeta(),
          generatedBy: 'curated',
        },
        exam_focused: {
          style: 'exam_focused',
          title: `Quick Revision: ${cleanTitle}`,
          lead: `Focus on distinguishing ${t1}, ${t2}, ${t3}, and ${t4} accurately.`,
          sections: [
            { heading: 'Must-Know Definitions', content: s0, example: s4 },
            { heading: 'Common Distinction', content: s5 },
          ],
          reflectiveQuestion: `Can you contrast ${t1} and ${t2} without looking back at your notes?`,
          sourceMeta: makeMeta(),
          generatedBy: 'curated',
        },
      },
      diagrams: [flowchart, mindMap],
      story: {
        title: `Solving the ${t1} Puzzle`,
        setting: 'Project workshop',
        characters: ['Nadia (builder)', 'Sam (reviewer)'],
        segments: [
          {
            heading: 'Setting up the problem',
            body: `Nadia and Sam opened their notes on ${cleanTitle} trying to organize real data cleanly. First they grounded themselves in ${t1}: ${s0}`,
          },
          {
            heading: 'Making the connection',
            body: `When their first draft broke down, Sam spotted how ${t2} shaped the next step: ${s1}`,
          },
          {
            heading: 'Locking it in',
            body: `By checking how ${t3} and ${t4} worked together, they finally saw the complete picture: ${s2}`,
          },
        ],
        keyConcept: `${t1} sets the foundation, ${t2} governs the structure, and ${t3} puts it into action.`,
        reflectionQuestions: [
          `What changed once Nadia and Sam connected ${t1} to ${t2}?`,
          `Which step from ${cleanTitle} would you double-check in a real project?`,
        ],
      },
      media: {
        heroImage: '/src/assets/images/studio_doc_transform_1797676614602.jpg',
        audioScript: `Welcome to your quick walkthrough of ${cleanTitle}. Start with the core anchor, ${t1}: ${s0} Next, pay attention to ${t2}: ${s1} When you apply these ideas, ${t3} connects everything together: ${s2} Finally, remember how ${t4} closes the loop: ${s3} Try explaining that flow in your own words before taking the quiz.`,
        durationLabel: '2 min 10 sec',
        transcript: [
          { time: '0:00', line: `${t1}: ${s0}` },
          { time: '0:35', line: `${t2}: ${s1}` },
          { time: '1:10', line: `${t3}: ${s2}` },
          { time: '1:45', line: `${t4}: ${s3}` },
        ],
        videoTitle: `Visual Walkthrough: ${cleanTitle}`,
        scenes: [
          {
            id: `${id}-s1`,
            timestamp: '0:00',
            durationSec: 6,
            title: `1. ${t1}`,
            caption: s0.slice(0, 140),
            narration: s0,
            visualPrompt: `Anchor idea: ${t1} || Sets up ${cleanTitle} || Connects forward to ${t2}`,
            accent: 'indigo',
          },
          {
            id: `${id}-s2`,
            timestamp: '0:35',
            durationSec: 6,
            title: `2. ${t2}`,
            caption: s1.slice(0, 140),
            narration: s1,
            visualPrompt: `Core mechanism: ${t2} || Shapes how rules behave || Prepares for ${t3}`,
            accent: 'sky',
          },
          {
            id: `${id}-s3`,
            timestamp: '1:10',
            durationSec: 6,
            title: `3. ${t3}`,
            caption: s2.slice(0, 140),
            narration: s2,
            visualPrompt: `Active step: ${t3} || Turns theory into action || Watch for ${t4}`,
            accent: 'mint',
          },
          {
            id: `${id}-s4`,
            timestamp: '1:45',
            durationSec: 6,
            title: `4. ${t4} & Recap`,
            caption: s3.slice(0, 140),
            narration: s3,
            visualPrompt: `Putting it together || Link ${t1} → ${t4} || Review ${t5} next`,
            accent: 'violet',
          },
        ],
        brainrotCards: [
          {
            id: `${id}-b1`,
            hook: `The #1 anchor in ${cleanTitle.slice(0, 28)}`,
            punchline: `${t1} sets everything else up.`,
            caption: s0.slice(0, 110),
            accent: 'indigo',
          },
          {
            id: `${id}-b2`,
            hook: `Don't mix these up`,
            punchline: `${t2} vs ${t3} — each plays a different role.`,
            caption: s1.slice(0, 110),
            accent: 'sky',
          },
          {
            id: `${id}-b3`,
            hook: `Lock it in`,
            punchline: `Trace ${t1} → ${t2} → ${t3} → ${t4} from memory.`,
            caption: `Then quiz yourself to spot any weak link.`,
            accent: 'mint',
          },
        ],
      },
      questions: [
        {
          id: `${id}-q1`,
          lessonId: id,
          type: 'multiple_choice',
          difficulty: 'foundational',
          prompt: `Which sequence best represents how key ideas flow in "${cleanTitle}"?`,
          options: [
            `${t1} → ${t2} → ${t3} → ${t4}`,
            `${t4} → ${t1} with no connection to ${t2}`,
            `Only ${t5} matters; skip ${t1} and ${t3}`,
            `All topics are unrelated definitions`,
          ],
          correctAnswer: `${t1} → ${t2} → ${t3} → ${t4}`,
          explanation: `Understanding the progression from ${t1} through ${t2} and ${t3} to ${t4} turns isolated facts into a connected mental model.`,
          conceptTag: t1,
        },
        {
          id: `${id}-q2`,
          lessonId: id,
          type: 'true_false',
          difficulty: 'foundational',
          prompt: `True or False: In "${cleanTitle}", explaining ${t1} and ${t2} in your own words reveals understanding gaps faster than rereading.`,
          options: ['True', 'False'],
          correctAnswer: 'True',
          explanation: 'Active recall forces your brain to reconstruct the relationship between concepts rather than recognizing familiar text.',
          conceptTag: t2,
        },
        {
          id: `${id}-q3`,
          lessonId: id,
          type: 'short_answer',
          difficulty: 'developing',
          prompt: `In 1–2 sentences, explain what "${t1}" means in "${cleanTitle}" and how it connects to "${t2}".`,
          correctAnswer: t1.toLowerCase(),
          explanation: `A clear answer connects the role of ${t1} directly to ${t2} using your own example from the notes.`,
          conceptTag: t3,
        },
      ],
    };
  }

  async convertDocument(
    profile: StudentProfile,
    filename: string,
    extractedText: string,
    options?: { existingLessonId?: string; skipRewards?: boolean },
  ): Promise<{ lesson: Lesson; generatedBy: 'groq' | 'gemini' | 'curated'; synthesisNote?: string }> {
    const representativeText = selectRepresentativeStudyText(extractedText, 11000);
    const cleanTitleGuess = sanitizeTitle(filename);

    const systemCore = `You are a master educator at enlight who turns raw student PDFs and notes into crystal-clear, genuinely illuminating lessons.
Rules:
- NEVER copy-paste raw PDF dumps, table-of-contents lines, or page numbers (like "-- 2 of 226 --").
- ALWAYS synthesize and teach the actual concepts in plain, accurate English adapted for ${profile.ageGroup === 'under_14' ? 'students under 14 (warm, clear, never baby talk)' : 'students 14 and above (sharp, mature, analytical)'}.
- Return strictly valid JSON with EXACTLY these top-level keys:
  "title": string,
  "subtitle": string,
  "summary": string (2 clear sentences explaining what this topic is and why it matters),
  "coreConcepts": array of 3 objects { "heading", "explanation", "example", "commonMistake" },
  "explanationLeads": { "simple", "visual", "real_world", "step_by_step", "exam_focused" },
  "analogy": string,
  "reflectiveQuestion": string,
  "flowchart": { "title", "summary", "steps": array of 4 objects { "label", "detail", "edgeLabel" } } (use real relationship verbs like "defines structure for", "filters rows via" — never "next"),
  "mindMap": { "title", "centerLabel", "centerDetail", "branches": array of 4 objects { "label", "detail", "relation" } },
  "questions": array of 4 multiple-choice objects { "prompt", "options": [4 realistic strings], "correctAnswer" (EXACT match to one option), "explanation", "conceptTag" }.`;

    const systemCreative = `You are a master educational storyteller and video scriptwriter at enlight.
Rules:
- NEVER dump raw notes or have characters read a PDF aloud.
- Teach the REAL concepts from the source notes through vivid narrative and visual slides for ${profile.ageGroup === 'under_14' ? 'students under 14' : 'students 14 and above'}.
- Return strictly valid JSON with EXACTLY these top-level keys:
  "story": { "title", "setting", "characters": [2-3 names], "segments": array of 3 objects { "heading", "body" } (characters solve a real problem by applying the actual concepts!), "keyConcept", "reflectionQuestions": [2 questions] },
  "videoScenes": array of 4 objects { "title", "narration" (2 clear spoken sentences), "caption" (1 crisp takeaway line), "keyPoints": [3 short phrases of 3-7 words each] },
  "audioScript": string (warm 60-90s spoken teacher walkthrough in plain paragraphs, no bullets),
  "quickRecapCards": array of 3 objects { "hook", "punchline", "takeaway" }.`;

    const userPrompt = `Source filename: ${filename}
Topic hint: ${cleanTitleGuess}

Cleaned representative excerpts from the document:
${representativeText}`;

    const coreSchema: Record<string, unknown> = {
      type: 'object',
      properties: DOC_SYNTHESIS_SCHEMA.properties && {
        title: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).title,
        subtitle: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).subtitle,
        summary: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).summary,
        coreConcepts: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).coreConcepts,
        explanationLeads: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).explanationLeads,
        analogy: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).analogy,
        reflectiveQuestion: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).reflectiveQuestion,
        flowchart: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).flowchart,
        mindMap: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).mindMap,
        questions: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).questions,
      },
      required: ['title', 'subtitle', 'summary', 'coreConcepts', 'explanationLeads', 'analogy', 'reflectiveQuestion', 'flowchart', 'mindMap', 'questions'],
    };

    const creativeSchema: Record<string, unknown> = {
      type: 'object',
      properties: {
        story: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).story,
        videoScenes: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).videoScenes,
        audioScript: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).audioScript,
        quickRecapCards: (DOC_SYNTHESIS_SCHEMA.properties as Record<string, unknown>).quickRecapCards,
      },
      required: ['story', 'videoScenes', 'audioScript', 'quickRecapCards'],
    };

    type CorePart = Pick<
      SynthesizedDocPayload,
      'title' | 'subtitle' | 'summary' | 'coreConcepts' | 'explanationLeads' | 'analogy' | 'reflectiveQuestion' | 'flowchart' | 'mindMap' | 'questions'
    >;
    type CreativePart = Pick<SynthesizedDocPayload, 'story' | 'videoScenes' | 'audioScript' | 'quickRecapCards'>;

    const [coreRes, creativeRes] = await Promise.all([
      generateStructuredJson<CorePart>(
        systemCore,
        userPrompt,
        (parsed) => {
          if (!parsed || typeof parsed !== 'object') return null;
          const p = parsed as Record<string, unknown>;
          if (typeof p.title !== 'string' || !p.title.trim()) return null;
          const coreConceptsRaw = Array.isArray(p.coreConcepts) ? p.coreConcepts : [];
          const coreConcepts = coreConceptsRaw
            .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
            .map((c) => ({
              heading: String(c.heading || 'Key Concept').slice(0, 100),
              explanation: String(c.explanation || '').slice(0, 850),
              example: String(c.example || '').slice(0, 380),
              commonMistake: String(c.commonMistake || '').slice(0, 280),
            }))
            .filter((c) => c.explanation.length > 15)
            .slice(0, 4);
          if (coreConcepts.length < 2) return null;

          const fcRaw = (p.flowchart ?? {}) as Record<string, unknown>;
          const fcSteps = Array.isArray(fcRaw.steps)
            ? fcRaw.steps
                .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === 'object'))
                .map((n) => ({
                  label: String(n.label || 'Step').slice(0, 48),
                  detail: String(n.detail || '').slice(0, 280),
                  edgeLabel: typeof n.edgeLabel === 'string' && n.edgeLabel.trim() ? n.edgeLabel.slice(0, 32) : undefined,
                }))
                .filter((n) => n.detail.length > 8)
                .slice(0, 5)
            : [];

          const mmRaw = (p.mindMap ?? {}) as Record<string, unknown>;
          const mmBranches = Array.isArray(mmRaw.branches)
            ? mmRaw.branches
                .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
                .map((b) => ({
                  label: String(b.label || 'Branch').slice(0, 42),
                  detail: String(b.detail || '').slice(0, 260),
                  relation: String(b.relation || 'connects to').slice(0, 28),
                }))
                .filter((b) => b.detail.length > 8)
                .slice(0, 5)
            : [];

          const qRaw = Array.isArray(p.questions) ? p.questions : [];
          const questions = qRaw
            .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object' && Array.isArray(q.options)))
            .map((q) => {
              const opts = (q.options as unknown[]).map((o) => String(o).trim()).filter(Boolean).slice(0, 4);
              const rawCorrect = String(q.correctAnswer || '').trim();
              const matchedCorrect = opts.find((o) => o.toLowerCase() === rawCorrect.toLowerCase()) || opts[0] || rawCorrect;
              return {
                prompt: String(q.prompt || '').slice(0, 280),
                options: opts,
                correctAnswer: matchedCorrect,
                explanation: String(q.explanation || '').slice(0, 360),
                conceptTag: String(q.conceptTag || 'Core concept').slice(0, 40),
              };
            })
            .filter((q) => q.prompt.length > 10 && q.options.length >= 2)
            .slice(0, 4);

          const leadsRaw = (p.explanationLeads ?? {}) as Record<string, unknown>;
          return {
            title: p.title.trim().slice(0, 120),
            subtitle: typeof p.subtitle === 'string' ? p.subtitle.trim().slice(0, 200) : `Clear guide to ${cleanTitleGuess}.`,
            summary: typeof p.summary === 'string' ? p.summary.trim().slice(0, 420) : coreConcepts[0].explanation.slice(0, 320),
            coreConcepts,
            explanationLeads: {
              simple: String(leadsRaw.simple || coreConcepts[0].explanation).slice(0, 420),
              visual: String(leadsRaw.visual || `Picture how ${p.title} connects step by step.`).slice(0, 420),
              real_world: String(leadsRaw.real_world || coreConcepts[0].example).slice(0, 420),
              step_by_step: String(leadsRaw.step_by_step || `Follow ${p.title} from setup to final result.`).slice(0, 420),
              exam_focused: String(leadsRaw.exam_focused || coreConcepts[0].commonMistake).slice(0, 420),
            },
            analogy: typeof p.analogy === 'string' ? p.analogy.trim().slice(0, 420) : '',
            reflectiveQuestion:
              typeof p.reflectiveQuestion === 'string'
                ? p.reflectiveQuestion.trim().slice(0, 260)
                : `How would you explain ${p.title} to someone learning it for the first time?`,
            flowchart: {
              title: String(fcRaw.title || `Process Flow: ${p.title}`).slice(0, 110),
              summary: String(fcRaw.summary || 'Follow each step to see how one idea leads directly to the next.').slice(0, 220),
              steps: fcSteps,
            },
            mindMap: {
              title: String(mmRaw.title || `Concept Map: ${p.title}`).slice(0, 110),
              centerLabel: String(mmRaw.centerLabel || p.title).slice(0, 42),
              centerDetail: String(mmRaw.centerDetail || p.summary || coreConcepts[0].explanation).slice(0, 260),
              branches: mmBranches,
            },
            questions,
          };
        },
        { schema: coreSchema, maxTokens: 6144, timeoutMs: 42000, thinkingLevel: 'low' },
      ),
      generateStructuredJson<CreativePart>(
        systemCreative,
        userPrompt,
        (parsed) => {
          if (!parsed || typeof parsed !== 'object') return null;
          const p = parsed as Record<string, unknown>;
          const storyRaw = (p.story ?? {}) as Record<string, unknown>;
          const storySegments = Array.isArray(storyRaw.segments)
            ? storyRaw.segments
                .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
                .map((s) => ({
                  heading: String(s.heading || 'Scene').slice(0, 90),
                  body: String(s.body || '').slice(0, 750),
                }))
                .filter((s) => s.body.length > 15)
                .slice(0, 4)
            : [];

          const videoScenesRaw = Array.isArray(p.videoScenes) ? p.videoScenes : [];
          const videoScenes = videoScenesRaw
            .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
            .map((s) => ({
              title: String(s.title || 'Slide').slice(0, 90),
              narration: String(s.narration || '').slice(0, 480),
              caption: String(s.caption || '').slice(0, 180),
              keyPoints: Array.isArray(s.keyPoints)
                ? s.keyPoints.map((k) => String(k).slice(0, 65)).filter(Boolean).slice(0, 4)
                : [],
            }))
            .filter((s) => s.narration.length > 15)
            .slice(0, 5);

          if (videoScenes.length < 2 && storySegments.length < 1) return null;

          const recapRaw = Array.isArray(p.quickRecapCards) ? p.quickRecapCards : [];
          const quickRecapCards = recapRaw
            .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
            .map((r) => ({
              hook: String(r.hook || 'Key idea').slice(0, 90),
              punchline: String(r.punchline || '').slice(0, 180),
              takeaway: String(r.takeaway || '').slice(0, 140),
            }))
            .filter((r) => r.punchline.length > 8)
            .slice(0, 4);

          return {
            story: {
              title: String(storyRaw.title || `Putting ${cleanTitleGuess} to Work`).slice(0, 120),
              setting: String(storyRaw.setting || 'Real-world project').slice(0, 140),
              characters: Array.isArray(storyRaw.characters)
                ? storyRaw.characters.map(String).slice(0, 4)
                : ['Maya', 'Devon'],
              segments: storySegments,
              keyConcept: String(storyRaw.keyConcept || '').slice(0, 300),
              reflectionQuestions: Array.isArray(storyRaw.reflectionQuestions)
                ? storyRaw.reflectionQuestions.map(String).slice(0, 3)
                : [`Which decision in the story mattered most, and why?`],
            },
            videoScenes,
            audioScript:
              typeof p.audioScript === 'string' && p.audioScript.trim().length > 40
                ? p.audioScript.trim().slice(0, 2400)
                : videoScenes.map((sc) => sc.narration).join(' '),
            quickRecapCards,
          };
        },
        { schema: creativeSchema, maxTokens: 6144, timeoutMs: 42000, thinkingLevel: 'low' },
      ),
    ]);

    const aiResult: {
      data: SynthesizedDocPayload | null;
      provider: 'groq' | 'gemini' | 'curated';
      errorNote?: string;
    } = coreRes.data
      ? {
          provider: coreRes.provider,
          data: {
            ...coreRes.data,
            story:
              creativeRes.data?.story && creativeRes.data.story.segments.length > 0
                ? creativeRes.data.story
                : {
                    title: `Putting ${coreRes.data.title} to Work`,
                    setting: 'Real-world studio',
                    characters: ['Maya', 'Devon'],
                    segments: coreRes.data.coreConcepts.slice(0, 3).map((c) => ({
                      heading: c.heading,
                      body: `${c.explanation} ${c.example}`.trim(),
                    })),
                    keyConcept: coreRes.data.summary,
                    reflectionQuestions: [coreRes.data.reflectiveQuestion],
                  },
            videoScenes:
              creativeRes.data?.videoScenes && creativeRes.data.videoScenes.length >= 2
                ? creativeRes.data.videoScenes
                : coreRes.data.coreConcepts.map((c) => ({
                    title: c.heading,
                    narration: c.explanation,
                    caption: c.example || c.commonMistake || c.heading,
                    keyPoints: [c.heading, c.example.slice(0, 50), c.commonMistake.slice(0, 50)].filter(Boolean),
                  })),
            audioScript:
              creativeRes.data?.audioScript ||
              `${coreRes.data.summary} ${coreRes.data.coreConcepts.map((c) => `${c.heading}: ${c.explanation}`).join(' ')}`,
            quickRecapCards:
              creativeRes.data?.quickRecapCards && creativeRes.data.quickRecapCards.length > 0
                ? creativeRes.data.quickRecapCards
                : coreRes.data.coreConcepts.slice(0, 3).map((c) => ({
                    hook: c.heading,
                    punchline: c.explanation.slice(0, 150),
                    takeaway: c.commonMistake.slice(0, 110) || c.example.slice(0, 110),
                  })),
          },
        }
      : { data: null, provider: 'curated', errorNote: coreRes.errorNote || creativeRes.errorNote };

    const fallback = this.buildHeuristicLesson(
      filename,
      extractedText,
      profile.ageGroup,
      options?.existingLessonId,
      aiResult.errorNote,
    );

    if (aiResult.data) {
      const d = aiResult.data;
      const accents: Array<'indigo' | 'sky' | 'mint' | 'violet' | 'amber'> = ['indigo', 'sky', 'mint', 'violet', 'amber'];
      const id = options?.existingLessonId || fallback.id;
      const sourceMeta = {
        source: `Synthesized from ${filename}`,
        date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        confidenceLabel: 'verified' as const,
      };

      const diagrams: LessonDiagram[] = [];
      if (d.flowchart.steps.length >= 2) {
        diagrams.push({
          id: `diag-flow-${id}`,
          type: 'flowchart',
          title: d.flowchart.title,
          summary: d.flowchart.summary,
          nodes: d.flowchart.steps.map((st, idx) => ({
            id: `fn${idx}`,
            label: st.label,
            detail: st.detail,
          })),
          edges: d.flowchart.steps.slice(0, -1).map((st, idx) => ({
            from: `fn${idx}`,
            to: `fn${idx + 1}`,
            label: st.edgeLabel || 'leads to',
          })),
        });
      }
      if (d.mindMap.branches.length >= 2) {
        diagrams.push({
          id: `diag-map-${id}`,
          type: 'mind_map',
          title: d.mindMap.title,
          summary: 'Explore how each theme branches out from the central idea and why it matters.',
          nodes: [
            { id: 'mm0', label: d.mindMap.centerLabel, detail: d.mindMap.centerDetail },
            ...d.mindMap.branches.map((br, idx) => ({
              id: `mm${idx + 1}`,
              label: br.label,
              detail: br.detail,
              group: br.relation,
            })),
          ],
          edges: d.mindMap.branches.map((br, idx) => ({
            from: 'mm0',
            to: `mm${idx + 1}`,
            label: br.relation,
          })),
        });
      }

      const lesson: Lesson = {
        ...fallback,
        id,
        title: d.title,
        subtitle: d.subtitle,
        summary: d.summary,
        generatedBy: aiResult.provider,
        synthesisNote: undefined,
        explanations: {
          simple: {
            style: 'simple',
            title: `Plain-Language Guide: ${d.title}`,
            lead: d.explanationLeads.simple,
            sections: d.coreConcepts.map((c) => ({
              heading: c.heading,
              content: c.explanation,
              example: c.example || undefined,
            })),
            analogy: d.analogy || undefined,
            reflectiveQuestion: d.reflectiveQuestion,
            sourceMeta,
            generatedBy: aiResult.provider,
          },
          story: {
            style: 'story',
            title: d.story.title,
            lead: d.story.segments[0]?.body.slice(0, 260) ?? d.story.keyConcept,
            sections: d.story.segments.map((seg) => ({
              heading: seg.heading,
              content: seg.body,
            })),
            analogy: d.story.keyConcept,
            reflectiveQuestion: d.story.reflectionQuestions[0] ?? d.reflectiveQuestion,
            sourceMeta,
            generatedBy: aiResult.provider,
          },
          visual: {
            style: 'visual',
            title: `Visual Model: ${d.title}`,
            lead: d.explanationLeads.visual,
            sections: (d.flowchart.steps.length ? d.flowchart.steps : d.coreConcepts.map((c) => ({ label: c.heading, detail: c.explanation }))).map((st, idx) => ({
              heading: `Block ${idx + 1}: ${st.label}`,
              content: st.detail,
              example: 'edgeLabel' in st && st.edgeLabel ? `Connects forward by: ${st.edgeLabel}` : undefined,
            })),
            analogy: d.analogy || undefined,
            reflectiveQuestion: d.reflectiveQuestion,
            sourceMeta,
            generatedBy: aiResult.provider,
          },
          real_world: {
            style: 'real_world',
            title: `Real-World Applications: ${d.title}`,
            lead: d.explanationLeads.real_world,
            sections: d.coreConcepts.map((c) => ({
              heading: `In Practice: ${c.heading}`,
              content: c.example || c.explanation,
              example: c.explanation.slice(0, 220),
            })),
            analogy: d.analogy || undefined,
            reflectiveQuestion: `Where would you apply ${d.coreConcepts[0]?.heading ?? d.title} in a real project?`,
            sourceMeta,
            generatedBy: aiResult.provider,
          },
          step_by_step: {
            style: 'step_by_step',
            title: `Step-by-Step Breakdown: ${d.title}`,
            lead: d.explanationLeads.step_by_step,
            sections: d.coreConcepts.map((c, idx) => ({
              heading: `Step ${idx + 1}: ${c.heading}`,
              content: c.explanation,
              example: c.example || undefined,
            })),
            analogy: d.analogy || undefined,
            reflectiveQuestion: d.reflectiveQuestion,
            sourceMeta,
            generatedBy: aiResult.provider,
          },
          exam_focused: {
            style: 'exam_focused',
            title: `Exam & Mistake Radar: ${d.title}`,
            lead: d.explanationLeads.exam_focused,
            sections: d.coreConcepts.map((c) => ({
              heading: c.heading,
              content: `Watch out for this mistake: ${c.commonMistake || 'Mixing up its core role with a neighboring concept.'}`,
              example: `Key truth: ${c.explanation.slice(0, 240)}`,
            })),
            reflectiveQuestion: `Which common mistake above is easiest to slip into?`,
            sourceMeta,
            generatedBy: aiResult.provider,
          },
        },
        diagrams: diagrams.length > 0 ? diagrams : fallback.diagrams,
        story: d.story.segments.length >= 1 ? d.story : fallback.story,
        media: {
          heroImage: '/src/assets/images/studio_doc_transform_1797676614602.jpg',
          audioScript: d.audioScript,
          durationLabel: `${Math.max(1, Math.round((d.audioScript.split(/\s+/).length / 135) * 10) / 10)} min`,
          transcript: d.videoScenes.map((sc, i) => ({
            time: `${Math.floor((i * 32) / 60)}:${String((i * 32) % 60).padStart(2, '0')}`,
            line: `${sc.title}: ${sc.narration}`,
          })),
          videoTitle: `Guided Lesson: ${d.title}`,
          scenes: d.videoScenes.map((sc, i) => ({
            id: `${id}-ai-s${i}`,
            timestamp: `${Math.floor((i * 32) / 60)}:${String((i * 32) % 60).padStart(2, '0')}`,
            durationSec: 7,
            title: sc.title,
            caption: sc.caption,
            narration: sc.narration,
            visualPrompt: sc.keyPoints.join(' || '),
            accent: accents[i % accents.length],
          })),
          brainrotCards:
            d.quickRecapCards.length > 0
              ? d.quickRecapCards.map((rc, i) => ({
                  id: `${id}-ai-b${i}`,
                  hook: rc.hook,
                  punchline: rc.punchline,
                  caption: rc.takeaway,
                  accent: accents[i % accents.length],
                }))
              : d.videoScenes.slice(0, 3).map((sc, i) => ({
                  id: `${id}-ai-b${i}`,
                  hook: sc.title,
                  punchline: sc.caption,
                  caption: sc.keyPoints[0] || d.title,
                  accent: accents[i % accents.length],
                })),
        },
        questions:
          d.questions.length > 0
            ? d.questions.map((q, i) => ({
                id: `${id}-ai-q${i}`,
                lessonId: id,
                type: 'multiple_choice' as const,
                difficulty: i === 0 ? 'foundational' : i === d.questions.length - 1 ? 'challenge' : 'developing',
                prompt: q.prompt,
                options: q.options,
                correctAnswer: q.correctAnswer,
                explanation: q.explanation,
                conceptTag: q.conceptTag,
              }))
            : fallback.questions,
      };

      db.addCustomLesson(lesson);
      if (!options?.skipRewards) {
        awardBadgeIfMissing(profile, 'badge-doc-studio', `Converted ${filename} into a multi-format lesson`);
        addXp(profile, 45);
        db.saveProfile(profile);
        await memoryService.remember(
          profile.id,
          'lesson_note',
          `Converted uploaded file "${filename}" into synthesized lesson "${lesson.title}".`,
        );
      }
      return { lesson, generatedBy: aiResult.provider };
    }

    db.addCustomLesson(fallback);
    if (!options?.skipRewards) {
      awardBadgeIfMissing(profile, 'badge-doc-studio', `Converted ${filename} into a multi-format lesson`);
      addXp(profile, 35);
      db.saveProfile(profile);
    }
    return { lesson: fallback, generatedBy: 'curated', synthesisNote: aiResult.errorNote };
  }
}

export const explanationService = new ExplanationService();
export const storyService = new StoryService();
export const assessmentService = new AssessmentService();
export const documentStudioService = new DocumentStudioService();
