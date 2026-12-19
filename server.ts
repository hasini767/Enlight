import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { config, getIntegrationStatus } from './server/config.ts';
import { db } from './server/db.ts';
import { createDemoProfile } from './server/seedMeta.ts';
import { checkRateLimit } from './server/services/rateLimit.ts';
import { memoryService } from './server/services/hindsightService.ts';
import { parseUploadedDocument } from './server/services/documentParser.ts';
import { runDocAgentTurn } from './server/services/docAgentService.ts';
import {
  addXp,
  assessmentService,
  awardBadgeIfMissing,
  computeLearnerTitle,
  documentStudioService,
  explanationService,
  storyService,
} from './server/services/learningServices.ts';
import type { AgeGroup, ExplanationStyle, LearningPreference, StudentProfile } from './shared/types.ts';

const app = express();
app.use(express.json({ limit: '2mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function getAuthToken(req: express.Request): string {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

function getAuthenticatedProfile(req: express.Request): StudentProfile {
  const token = getAuthToken(req);
  if (token) {
    const sess = db.getSession(token);
    if (sess) {
      const profile = db.getProfile(sess.userId);
      if (profile) return profile;
    }
  }
  // Safe default demo profile when previewing without live Clerk session token
  let demo = db.getProfile('demo-student');
  if (!demo) {
    demo = createDemoProfile('14_plus');
    db.saveProfile(demo);
  }
  return demo;
}

// Health & integration status (booleans only, never returns keys)
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ...getIntegrationStatus() });
});

app.get('/api/auth/session', (req, res) => {
  const token = getAuthToken(req);
  const sess = token ? db.getSession(token) : null;
  const profile = sess ? db.getProfile(sess.userId) : db.getProfile('demo-student');
  res.json({
    authenticated: Boolean(sess),
    mode: sess?.mode ?? 'demo',
    ...getIntegrationStatus(),
    profile,
  });
});

app.post('/api/auth/demo', (req, res) => {
  const schema = z.object({
    ageGroup: z.enum(['under_14', '14_plus']).optional(),
  });
  const parsed = schema.safeParse(req.body ?? {});
  const ageGroup: AgeGroup = parsed.success && parsed.data.ageGroup ? parsed.data.ageGroup : '14_plus';
  const assignedGroup = db.assignBalancedGroup();
  const profile = createDemoProfile(ageGroup, assignedGroup);
  db.saveProfile(profile);
  const token = crypto.randomBytes(24).toString('hex');
  db.createSession(token, profile.id, 'demo');
  res.json({ token, profile, mode: 'demo', quarterCup: db.getQuarterCupSummary() });
});

app.post('/api/auth/signup', (req, res) => {
  const schema = z.object({
    displayName: z.string().min(1).max(40),
    username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/),
    email: z.string().email().max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid display name, username (letters, numbers, _), and email.' });
    return;
  }

  const { displayName, username, email } = parsed.data;
  const [local, domain] = email.split('@');
  const masked = `${local.slice(0, 1)}•••@${domain}`;
  const id = `user_${crypto.randomBytes(6).toString('hex')}`;
  const assignedGroup = db.assignBalancedGroup();
  const cup = db.getQuarterCupSummary();
  const isChamp = assignedGroup === cup.previousChampionGroupId;
  const profile: StudentProfile = {
    id,
    displayName: displayName.trim(),
    username: username.trim().toLowerCase(),
    emailMasked: masked,
    groupId: assignedGroup,
    groupContributedXp: 0,
    quarterTrophiesWon: isChamp ? 1 : 0,
    ageGroup: '14_plus',
    preferences: ['visual', 'practice'],
    favoriteSubjects: [],
    learnerTitle: 'The Curious Explorer',
    onboardingComplete: false,
    isDemoMode: !getIntegrationStatus().clerkConfigured,
    xp: 0,
    level: 1,
    streakDays: 0,
    longestStreakDays: 0,
    weeklyMinutes: 0,
    weeklyGoalMinutes: 120,
    reviewStreakDays: 0,
    comebackBonusAvailable: false,
    dailyChallengeCompleted: false,
    achievements: isChamp
      ? [{ badgeId: 'badge-quarter-cup', earnedAt: new Date().toISOString(), note: 'Member of the reigning Quarter Cup champion group.' }]
      : [],
    progress: {},
    assessments: [],
    settings: {
      theme: 'light',
      fontScale: 'default',
      reducedMotion: false,
      captionsEnabled: true,
      speechRate: 1.0,
      pauseStreakReminders: false,
      shortFormModeAllowed: true,
    },
    createdAt: new Date().toISOString(),
  };

  db.saveProfile(profile);
  const token = crypto.randomBytes(24).toString('hex');
  db.createSession(token, profile.id, getIntegrationStatus().clerkConfigured ? 'clerk' : 'demo');
  res.status(201).json({
    token,
    profile,
    verificationNote: 'Verification flow is ready; connect Clerk credentials in Secrets for live email verification.',
  });
});

app.post('/api/auth/login', (req, res) => {
  const schema = z.object({
    identifier: z.string().min(2).max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter your email or username.' });
    return;
  }
  const clean = parsed.data.identifier.trim().toLowerCase();
  const display = clean.includes('@') ? clean.split('@')[0] : clean;
  const existingId = `sess_${crypto.createHash('sha256').update(clean).digest('hex').slice(0, 10)}`;
  const existing = db.getProfile(existingId);
  let activeProfile: StudentProfile;
  if (existing) {
    activeProfile = existing;
  } else {
    const assignedGroup = db.assignBalancedGroup();
    const cup = db.getQuarterCupSummary();
    const isChamp = assignedGroup === cup.previousChampionGroupId;
    const maskedEmail = clean.includes('@')
      ? `${clean.split('@')[0].slice(0, 1)}•••@${clean.split('@')[1]}`
      : undefined;
    const created: StudentProfile = {
      id: existingId,
      displayName: display.charAt(0).toUpperCase() + display.slice(1).slice(0, 24),
      username: display.replace(/[^a-z0-9_]/g, '_') || 'learner',
      emailMasked: maskedEmail,
      groupId: assignedGroup,
      groupContributedXp: 0,
      quarterTrophiesWon: isChamp ? 1 : 0,
      ageGroup: '14_plus',
      preferences: ['visual', 'practice'],
      favoriteSubjects: [],
      learnerTitle: 'The Curious Explorer',
      onboardingComplete: false,
      isDemoMode: !getIntegrationStatus().clerkConfigured,
      xp: 0,
      level: 1,
      streakDays: 0,
      longestStreakDays: 0,
      weeklyMinutes: 0,
      weeklyGoalMinutes: 120,
      reviewStreakDays: 0,
      comebackBonusAvailable: false,
      dailyChallengeCompleted: false,
      achievements: isChamp
        ? [{ badgeId: 'badge-quarter-cup', earnedAt: new Date().toISOString(), note: 'Member of the reigning Quarter Cup champion group.' }]
        : [],
      progress: {},
      assessments: [],
      settings: {
        theme: 'light',
        fontScale: 'default',
        reducedMotion: false,
        captionsEnabled: true,
        speechRate: 1.0,
        pauseStreakReminders: false,
        shortFormModeAllowed: true,
      },
      createdAt: new Date().toISOString(),
    };
    activeProfile = db.saveProfile(created);
  }
  const token = crypto.randomBytes(24).toString('hex');
  db.createSession(token, activeProfile.id, getIntegrationStatus().clerkConfigured ? 'clerk' : 'demo');
  res.json({ token, profile: activeProfile });
});

app.post('/api/auth/logout', (req, res) => {
  const token = getAuthToken(req);
  if (token) db.deleteSession(token);
  res.json({ ok: true });
});

app.get('/api/profile', (req, res) => {
  const profile = getAuthenticatedProfile(req);
  res.json({ profile, memories: memoryService.getLocalSummary(profile.id) });
});

app.patch('/api/profile', (req, res) => {
  const schema = z.object({
    displayName: z.string().min(1).max(40).optional(),
    ageGroup: z.enum(['under_14', '14_plus']).optional(),
    preferences: z
      .array(z.enum(['visual', 'audio', 'reading', 'stories', 'practice', 'short_videos']))
      .max(6)
      .optional(),
    favoriteSubjects: z.array(z.string().max(40)).max(5).optional(),
    weeklyGoalMinutes: z.number().min(30).max(600).optional(),
    settings: z
      .object({
        theme: z.enum(['light', 'dark']).optional(),
        fontScale: z.enum(['default', 'large', 'xlarge']).optional(),
        reducedMotion: z.boolean().optional(),
        captionsEnabled: z.boolean().optional(),
        speechRate: z.number().min(0.6).max(1.8).optional(),
        pauseStreakReminders: z.boolean().optional(),
        shortFormModeAllowed: z.boolean().optional(),
      })
      .optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile update payload.' });
    return;
  }

  const profile = getAuthenticatedProfile(req);
  const d = parsed.data;
  if (d.displayName) profile.displayName = d.displayName.trim();
  if (d.ageGroup) profile.ageGroup = d.ageGroup;
  if (d.preferences) profile.preferences = d.preferences as LearningPreference[];
  if (d.favoriteSubjects) profile.favoriteSubjects = d.favoriteSubjects;
  if (d.weeklyGoalMinutes) profile.weeklyGoalMinutes = d.weeklyGoalMinutes;
  if (d.settings) {
    profile.settings = { ...profile.settings, ...d.settings };
  }
  if (d.preferences || d.favoriteSubjects) {
    profile.learnerTitle = computeLearnerTitle(profile.preferences, profile.favoriteSubjects);
  }
  db.saveProfile(profile);
  res.json({ profile });
});

app.post('/api/onboarding', (req, res) => {
  const schema = z.object({
    displayName: z.string().min(1).max(40).optional(),
    ageGroup: z.enum(['under_14', '14_plus']),
    preferences: z.array(z.enum(['visual', 'audio', 'reading', 'stories', 'practice', 'short_videos'])).min(1),
    favoriteSubjects: z.array(z.string().max(40)).max(5),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select an age group and at least one learning preference.' });
    return;
  }

  const profile = getAuthenticatedProfile(req);
  if (parsed.data.displayName) profile.displayName = parsed.data.displayName.trim();
  profile.ageGroup = parsed.data.ageGroup;
  profile.preferences = parsed.data.preferences as LearningPreference[];
  profile.favoriteSubjects = parsed.data.favoriteSubjects;
  profile.learnerTitle = computeLearnerTitle(profile.preferences, profile.favoriteSubjects);
  profile.onboardingComplete = true;
  db.saveProfile(profile);
  void memoryService.remember(
    profile.id,
    'preference',
    `Prefers ${profile.preferences.join(', ')}; learner profile: ${profile.learnerTitle}.`,
  );
  res.json({ profile });
});

app.delete('/api/account', (req, res) => {
  const profile = getAuthenticatedProfile(req);
  memoryService.clearUserMemories(profile.id);
  db.deleteProfile(profile.id);
  res.json({ ok: true, deleted: true });
});

// Curriculum
app.get('/api/subjects', (req, res) => {
  const rawAge = req.query.ageGroup;
  const ageGroup: AgeGroup | undefined =
    rawAge === 'under_14' || rawAge === '14_plus' ? rawAge : undefined;
  res.json({ subjects: db.getSubjects(ageGroup) });
});

app.get('/api/lessons', (req, res) => {
  const rawAge = req.query.ageGroup;
  const ageGroup: AgeGroup | undefined =
    rawAge === 'under_14' || rawAge === '14_plus' ? rawAge : undefined;
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const lessons = q ? db.searchLessons(q, ageGroup) : db.getLessons(ageGroup);
  res.json({ lessons });
});

app.get('/api/lessons/:id', (req, res) => {
  const lesson = db.getLessonById(req.params.id);
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }
  res.json({ lesson });
});

// AI Explanations & Story
app.post('/api/ai/explain', async (req, res) => {
  const profile = getAuthenticatedProfile(req);
  const rl = checkRateLimit(`explain:${profile.id}:${req.ip}`, 25, 60_000);
  if (!rl.allowed) {
    res.status(429).json({ error: `Please wait ${rl.retryAfterSec}s before generating another explanation.` });
    return;
  }

  const schema = z.object({
    lessonId: z.string().min(1).max(80),
    style: z.enum(['simple', 'story', 'visual', 'real_world', 'step_by_step', 'exam_focused']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid explanation request.' });
    return;
  }

  const lesson = db.getLessonById(parsed.data.lessonId);
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }

  const explanation = await explanationService.generate(profile, lesson, parsed.data.style as ExplanationStyle);
  const existing = profile.progress[lesson.id];
  profile.progress[lesson.id] = {
    lessonId: lesson.id,
    subjectId: lesson.subjectId,
    completed: existing?.completed ?? false,
    masteryPercent: existing?.masteryPercent ?? 10,
    bestScore: existing?.bestScore ?? 0,
    attempts: existing?.attempts ?? 0,
    minutesSpent: (existing?.minutesSpent ?? 0) + 1,
    lastStyleUsed: parsed.data.style,
    missedConcepts: existing?.missedConcepts ?? [],
    lastVisitedAt: new Date().toISOString(),
  };
  db.saveProfile(profile);
  res.json({ explanation, provider: explanation.generatedBy ?? 'curated' });
});

app.post('/api/ai/story', async (req, res) => {
  const profile = getAuthenticatedProfile(req);
  const rl = checkRateLimit(`story:${profile.id}:${req.ip}`, 15, 60_000);
  if (!rl.allowed) {
    res.status(429).json({ error: `Please wait ${rl.retryAfterSec}s before generating a new story.` });
    return;
  }
  const lessonId = typeof req.body?.lessonId === 'string' ? req.body.lessonId : '';
  const lesson = db.getLessonById(lessonId);
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }
  const story = await storyService.generate(profile, lesson);
  awardBadgeIfMissing(profile, 'badge-story-seeker', `Explored ${lesson.title} through Story Mode`);
  db.saveProfile(profile);
  res.json({ story, profile });
});

// Track visual diagram exploration
app.post('/api/progress/visual-explored', (req, res) => {
  const profile = getAuthenticatedProfile(req);
  const unlocked = awardBadgeIfMissing(profile, 'badge-visual-mind', 'Inspected interactive diagram nodes');
  if (unlocked) addXp(profile, 15);
  db.saveProfile(profile);
  res.json({ unlocked, profile });
});

// Daily challenge toggle
app.post('/api/gamification/daily-challenge', (req, res) => {
  const profile = getAuthenticatedProfile(req);
  if (!profile.dailyChallengeCompleted) {
    profile.dailyChallengeCompleted = true;
    addXp(profile, 35);
    db.saveProfile(profile);
  }
  res.json({ profile });
});

// Quiz / Assessment submission
app.post('/api/assessments/submit', (req, res) => {
  const schema = z.object({
    lessonId: z.string().min(1).max(80),
    answers: z.record(z.string(), z.union([z.string(), z.array(z.string())])),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quiz submission.' });
    return;
  }

  const lesson = db.getLessonById(parsed.data.lessonId);
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found.' });
    return;
  }

  const profile = getAuthenticatedProfile(req);
  const { result, newBadges } = assessmentService.evaluate(profile, lesson, parsed.data.answers);
  res.json({ result, newBadges, profile });
});

// Document-to-Lesson Studio (PDF, DOCX, TXT, MD, CSV, or pasted text)
app.post('/api/documents/convert', upload.single('file'), async (req, res) => {
  const profile = getAuthenticatedProfile(req);
  const rl = checkRateLimit(`doc:${profile.id}:${req.ip}`, 10, 60_000);
  if (!rl.allowed) {
    res.status(429).json({ error: `Please wait ${rl.retryAfterSec}s before converting another document.` });
    return;
  }

  try {
    let filename = 'study-notes.txt';
    let text = '';
    let wordCount = 0;

    if (req.file) {
      const parsed = await parseUploadedDocument(req.file.originalname, req.file.buffer);
      filename = parsed.filename;
      text = parsed.text;
      wordCount = parsed.wordCount;
    } else if (typeof req.body?.text === 'string' && req.body.text.trim().length >= 30) {
      filename = typeof req.body.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 80) : 'Pasted Study Notes';
      text = req.body.text.trim().slice(0, 60000);
      wordCount = text.split(/\s+/).length;
    } else {
      res.status(400).json({ error: 'Please upload a PDF, DOCX, TXT, MD, or CSV file—or paste at least 30 characters of notes.' });
      return;
    }

    if (text.length < 20) {
      res.status(400).json({ error: 'Could not extract readable text from that file. Try a text-based PDF, DOCX, or paste the notes directly.' });
      return;
    }

    const { lesson, generatedBy, synthesisNote } = await documentStudioService.convertDocument(profile, filename, text);
    // Persist raw extracted document text privately so the Doc Studio AI Agent can chat over it and regenerate anytime
    db.saveSourceDocument({
      docId: lesson.id,
      userId: profile.id,
      filename,
      title: lesson.title,
      text,
      wordCount,
      createdAt: lesson.createdAt ?? new Date().toISOString(),
    });
    void memoryService.remember(
      profile.id,
      'doc_fact',
      `Uploaded "${lesson.title}" (${filename}, ${wordCount} words): ${lesson.summary.slice(0, 220)}`,
      { docId: lesson.id, docTitle: lesson.title },
    );

    res.status(201).json({
      id: lesson.id,
      filename,
      wordCount,
      ageGroup: profile.ageGroup,
      generatedBy,
      synthesisNote,
      lesson,
      profile,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to convert document right now.';
    res.status(400).json({ error: message });
  }
});

// Re-synthesize an existing uploaded document lesson using the latest AI engine
app.post('/api/documents/:docId/regenerate', async (req, res) => {
  const profile = getAuthenticatedProfile(req);
  const rl = checkRateLimit(`doc-regen:${profile.id}:${req.ip}`, 8, 60_000);
  if (!rl.allowed) {
    res.status(429).json({ error: `Please wait ${rl.retryAfterSec}s before regenerating again.` });
    return;
  }

  const docId = String(req.params.docId || '').slice(0, 100);
  const existingLesson = db.getLessonById(docId);
  const sourceDoc = db.getSourceDocument(profile.id, docId);

  if (!existingLesson && !sourceDoc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }

  if (!sourceDoc) {
    res.status(409).json({
      error: 'Original file text was not saved for this older upload. Please re-upload the PDF in Document Studio for a fresh deep synthesis.',
    });
    return;
  }

  try {
    const { lesson, generatedBy, synthesisNote } = await documentStudioService.convertDocument(
      profile,
      sourceDoc.filename,
      sourceDoc.text,
      { existingLessonId: docId, skipRewards: true },
    );
    db.saveSourceDocument({
      ...sourceDoc,
      title: lesson.title,
    });
    res.json({
      id: lesson.id,
      filename: sourceDoc.filename,
      wordCount: sourceDoc.wordCount,
      ageGroup: profile.ageGroup,
      generatedBy,
      synthesisNote,
      lesson,
      profile,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to regenerate document lesson right now.';
    res.status(500).json({ error: message });
  }
});

// Document Studio AI Agent & Hindsight Memory endpoints
app.get('/api/studio/documents', (req, res) => {
  const profile = getAuthenticatedProfile(req);
  res.json({ documents: db.listSourceDocuments(profile.id) });
});

app.get('/api/studio/memories', (req, res) => {
  const profile = getAuthenticatedProfile(req);
  res.json({
    memories: memoryService.getLocalSummary(profile.id),
    memorySource: getIntegrationStatus().hindsightConfigured ? 'hindsight' : 'local',
  });
});

app.post('/api/studio/memories', async (req, res) => {
  const profile = getAuthenticatedProfile(req);
  const schema = z.object({
    content: z.string().min(3).max(400),
    kind: z.enum(['preference', 'mistake', 'lesson_note', 'strength', 'doc_fact', 'doc_question', 'confusion']).optional(),
    docId: z.string().max(80).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please write a short study memory (at least 3 characters).' });
    return;
  }
  const doc = parsed.data.docId ? db.getSourceDocument(profile.id, parsed.data.docId) : null;
  const item = await memoryService.remember(
    profile.id,
    parsed.data.kind ?? 'lesson_note',
    parsed.data.content,
    doc ? { docId: doc.docId, docTitle: doc.title } : undefined,
  );
  res.status(201).json({
    item,
    memories: memoryService.getLocalSummary(profile.id),
    memorySource: getIntegrationStatus().hindsightConfigured ? 'hindsight' : 'local',
  });
});

app.delete('/api/studio/memories/:id', (req, res) => {
  const profile = getAuthenticatedProfile(req);
  const removed = memoryService.forgetMemory(profile.id, req.params.id);
  res.json({
    removed,
    memories: memoryService.getLocalSummary(profile.id),
  });
});

app.get('/api/studio/agent/history/:docId', (req, res) => {
  const profile = getAuthenticatedProfile(req);
  const doc = db.getSourceDocument(profile.id, req.params.docId);
  if (!doc) {
    res.json({ messages: [] });
    return;
  }
  res.json({ messages: db.getDocChatHistory(profile.id, doc.docId) });
});

app.delete('/api/studio/agent/history/:docId', (req, res) => {
  const profile = getAuthenticatedProfile(req);
  db.clearDocChatHistory(profile.id, req.params.docId);
  res.json({ ok: true });
});

app.post('/api/studio/agent/chat', async (req, res) => {
  const profile = getAuthenticatedProfile(req);
  const rl = checkRateLimit(`docagent:${profile.id}:${req.ip}`, 25, 60_000);
  if (!rl.allowed) {
    res.status(429).json({ error: `Please wait ${rl.retryAfterSec}s before sending another message.` });
    return;
  }

  const schema = z.object({
    docId: z.string().min(1).max(100),
    message: z.string().min(1).max(1200),
    mode: z.enum(['tutor', 'quiz_me', 'summarize', 'eli5']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select a document and enter a valid question.' });
    return;
  }

  const doc = db.getSourceDocument(profile.id, parsed.data.docId);
  if (!doc) {
    res.status(404).json({ error: 'Uploaded document not found. Please upload or convert a document first.' });
    return;
  }

  try {
    const result = await runDocAgentTurn({
      profile,
      doc,
      message: parsed.data.message,
      mode: parsed.data.mode ?? 'tutor',
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach document agent right now.';
    res.status(500).json({ error: message });
  }
});

// Aggregate-only Group Competition / Quarter Cup standings (zero individual student data exposed)
app.get('/api/groups', (_req, res) => {
  res.json(db.getQuarterCupSummary());
});

// Badges, Facts, Recommendations, Feedback
app.get('/api/badges', (_req, res) => {
  res.json({ badges: db.getBadges() });
});

app.get('/api/facts', (req, res) => {
  const rawAge = req.query.ageGroup;
  const ageGroup: AgeGroup | undefined =
    rawAge === 'under_14' || rawAge === '14_plus' ? rawAge : undefined;
  res.json({ facts: db.getFacts(ageGroup) });
});

app.get('/api/recommendations', (req, res) => {
  const profile = getAuthenticatedProfile(req);
  const lessons = db.getLessons(profile.ageGroup);
  const unfinished = lessons.filter((l) => !profile.progress[l.id]?.completed);
  const needsReview = lessons.filter((l) => (profile.progress[l.id]?.missedConcepts?.length ?? 0) > 0);
  res.json({
    recommendedLesson: unfinished[0] ?? lessons[0] ?? null,
    reviewLesson: needsReview[0] ?? null,
  });
});

app.post('/api/feedback', (req, res) => {
  const schema = z.object({
    message: z.string().min(3).max(1000),
    lessonId: z.string().max(80).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a short feedback message.' });
    return;
  }
  const profile = getAuthenticatedProfile(req);
  const record = db.addFeedback(profile.id, parsed.data.message, parsed.data.lessonId);
  res.status(201).json({ ok: true, id: record.id });
});

async function startServer() {
  if (config.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(config.port, '0.0.0.0', () => {
    console.log(`enlight server listening on http://localhost:${config.port}`);
  });
}

void startServer();
