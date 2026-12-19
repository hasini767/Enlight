import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AgeGroup,
  Badge,
  DocAgentMessage,
  GroupId,
  HindsightMemoryItem,
  Lesson,
  QuarterCupSummary,
  RandomFact,
  StudentGroup,
  StudentProfile,
  StudioDocumentSummary,
  Subject,
} from '../shared/types.ts';
import { under14Lessons, under14Subjects } from './seedUnder14.ts';
import { plus14Lessons, plus14Subjects } from './seed14Plus.ts';
import { badges, createDemoProfile, initialGroups, randomFacts } from './seedMeta.ts';
import { memoryService } from './services/hindsightService.ts';

interface FeedbackRecord {
  id: string;
  userId: string;
  lessonId?: string;
  message: string;
  createdAt: string;
}

export interface SourceDocumentRecord {
  docId: string;
  userId: string;
  filename: string;
  title: string;
  text: string;
  wordCount: number;
  createdAt: string;
}

interface StoreShape {
  profiles: Record<string, StudentProfile>;
  groups: StudentGroup[];
  quarterLabel: string;
  previousChampionGroupId: GroupId;
  customLessons: Lesson[];
  sourceDocuments: Record<string, SourceDocumentRecord>;
  docChats: Record<string, DocAgentMessage[]>;
  memories: Record<string, HindsightMemoryItem[]>;
  feedback: FeedbackRecord[];
  sessions: Record<string, { userId: string; mode: 'demo' | 'clerk'; createdAt: string }>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'enlight-store.json');

function getCurrentQuarterLabel(): string {
  const now = new Date();
  const q = Math.floor(now.getMonth() / 3) + 1;
  return `Q${q} ${now.getFullYear()}`;
}

class EnlightStore {
  private state: StoreShape;

  constructor() {
    const seededGroups = initialGroups.map((g) => ({ ...g }));
    const demo = createDemoProfile('14_plus', 'solar_dominion');
    this.state = {
      profiles: {
        'demo-student': demo,
      },
      groups: seededGroups,
      quarterLabel: getCurrentQuarterLabel(),
      previousChampionGroupId: 'solar_dominion',
      customLessons: [],
      sourceDocuments: {},
      docChats: {},
      memories: {},
      feedback: [],
      sessions: {},
    };
    this.loadFromDisk();
    memoryService.hydrate(this.state.memories);
    memoryService.onPersist((all) => {
      this.state.memories = all;
      this.saveToDisk();
    });
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<StoreShape>;
        if (Array.isArray(parsed.groups) && parsed.groups.length === 5) {
          this.state.groups = parsed.groups;
        }
        if (typeof parsed.quarterLabel === 'string' && parsed.quarterLabel) {
          this.state.quarterLabel = parsed.quarterLabel;
        }
        if (parsed.previousChampionGroupId) {
          this.state.previousChampionGroupId = parsed.previousChampionGroupId;
        }
        if (parsed.profiles && typeof parsed.profiles === 'object') {
          const migrated: Record<string, StudentProfile> = {};
          for (const [id, prof] of Object.entries(parsed.profiles)) {
            const groupId = this.isValidGroupId(prof.groupId) ? prof.groupId : this.pickBalancedGroupId();
            migrated[id] = {
              ...prof,
              groupId,
              groupContributedXp: typeof prof.groupContributedXp === 'number' ? prof.groupContributedXp : prof.xp ?? 0,
              quarterTrophiesWon:
                typeof prof.quarterTrophiesWon === 'number'
                  ? prof.quarterTrophiesWon
                  : groupId === this.state.previousChampionGroupId
                    ? 1
                    : 0,
            };
          }
          this.state.profiles = migrated;
        }
        if (Array.isArray(parsed.customLessons)) {
          this.state.customLessons = parsed.customLessons;
        }
        if (parsed.sourceDocuments && typeof parsed.sourceDocuments === 'object') {
          this.state.sourceDocuments = parsed.sourceDocuments;
        }
        if (parsed.docChats && typeof parsed.docChats === 'object') {
          this.state.docChats = parsed.docChats;
        }
        if (parsed.memories && typeof parsed.memories === 'object') {
          this.state.memories = parsed.memories;
        }
        if (Array.isArray(parsed.feedback)) {
          this.state.feedback = parsed.feedback;
        }
      }
    } catch {
      // Keep clean seeded defaults if snapshot is unavailable or malformed.
    }
  }

  private saveToDisk() {
    try {
      if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) return;
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(
        STORE_PATH,
        JSON.stringify(
          {
            profiles: this.state.profiles,
            groups: this.state.groups,
            quarterLabel: this.state.quarterLabel,
            previousChampionGroupId: this.state.previousChampionGroupId,
            customLessons: this.state.customLessons.slice(0, 40),
            feedback: this.state.feedback.slice(0, 200),
          },
          null,
          2,
        ),
        'utf-8',
      );
    } catch {
      // Non-fatal in read-only containers
    }
  }

  private isValidGroupId(id: unknown): id is GroupId {
    return this.state.groups.some((g) => g.id === id);
  }

  private pickBalancedGroupId(): GroupId {
    const minCount = Math.min(...this.state.groups.map((g) => g.memberCount));
    const tied = this.state.groups.filter((g) => g.memberCount === minCount);
    const idx = crypto.randomInt(0, tied.length);
    return tied[idx].id;
  }

  /**
   * Assigns a student randomly among the least-populated group(s) with ZERO parameters
   * so every group maintains equal population fairness.
   */
  assignBalancedGroup(): GroupId {
    const chosenId = this.pickBalancedGroupId();
    const group = this.state.groups.find((g) => g.id === chosenId);
    if (group) {
      group.memberCount += 1;
    }
    this.saveToDisk();
    return chosenId;
  }

  contributeXpToGroup(groupId: GroupId, delta: number): void {
    if (delta <= 0) return;
    const group = this.state.groups.find((g) => g.id === groupId);
    if (!group) return;
    group.quarterXp += delta;
    group.allTimeXp += delta;
    this.saveToDisk();
  }

  getQuarterCupSummary(): QuarterCupSummary {
    const sorted = [...this.state.groups].sort((a, b) => b.quarterXp - a.quarterXp);
    return {
      quarterLabel: this.state.quarterLabel,
      leadingGroupId: sorted[0]?.id ?? 'solar_dominion',
      previousChampionGroupId: this.state.previousChampionGroupId,
      groups: sorted,
      privacyNote:
        'Only aggregate group totals are shown. Individual student names, emails, and XP are always kept private.',
    };
  }

  getSubjects(ageGroup?: AgeGroup): Subject[] {
    const all = [...under14Subjects, ...plus14Subjects];
    return ageGroup ? all.filter((s) => s.ageGroup === ageGroup) : all;
  }

  getLessons(ageGroup?: AgeGroup, userCustomOnly = false): Lesson[] {
    const base = userCustomOnly ? [] : [...under14Lessons, ...plus14Lessons];
    const all = [...this.state.customLessons, ...base];
    return ageGroup ? all.filter((l) => l.ageGroup === ageGroup) : all;
  }

  getLessonById(id: string): Lesson | undefined {
    return (
      this.state.customLessons.find((l) => l.id === id) ||
      under14Lessons.find((l) => l.id === id) ||
      plus14Lessons.find((l) => l.id === id)
    );
  }

  addCustomLesson(lesson: Lesson): Lesson {
    const existingIdx = this.state.customLessons.findIndex((l) => l.id === lesson.id);
    if (existingIdx !== -1) {
      this.state.customLessons[existingIdx] = lesson;
    } else {
      this.state.customLessons.unshift(lesson);
    }
    this.saveToDisk();
    return lesson;
  }

  getBadges(): Badge[] {
    return badges;
  }

  getFacts(ageGroup?: AgeGroup): RandomFact[] {
    if (!ageGroup) return randomFacts;
    return randomFacts.filter((f) => !f.ageGroup || f.ageGroup === 'both' || f.ageGroup === ageGroup);
  }

  getProfile(userId: string): StudentProfile | null {
    return this.state.profiles[userId] ?? null;
  }

  saveProfile(profile: StudentProfile): StudentProfile {
    this.state.profiles[profile.id] = profile;
    this.saveToDisk();
    return profile;
  }

  deleteProfile(userId: string): boolean {
    const existing = this.state.profiles[userId];
    if (existing) {
      const grp = this.state.groups.find((g) => g.id === existing.groupId);
      if (grp && grp.memberCount > 0) {
        grp.memberCount -= 1;
      }
    }
    const existed = Boolean(existing);
    delete this.state.profiles[userId];
    // Clean up private documents, chat history, and memories belonging to deleted account
    for (const [docId, doc] of Object.entries(this.state.sourceDocuments)) {
      if (doc.userId === userId) {
        delete this.state.sourceDocuments[docId];
        delete this.state.docChats[`${userId}:${docId}`];
      }
    }
    for (const chatKey of Object.keys(this.state.docChats)) {
      if (chatKey.startsWith(`${userId}:`)) {
        delete this.state.docChats[chatKey];
      }
    }
    memoryService.clearUserMemories(userId);
    for (const [token, sess] of Object.entries(this.state.sessions)) {
      if (sess.userId === userId) {
        delete this.state.sessions[token];
      }
    }
    this.saveToDisk();
    return existed;
  }

  saveSourceDocument(doc: SourceDocumentRecord): SourceDocumentRecord {
    this.state.sourceDocuments[doc.docId] = {
      ...doc,
      text: doc.text.slice(0, 24000),
    };
    this.saveToDisk();
    return this.state.sourceDocuments[doc.docId];
  }

  getSourceDocument(userId: string, docId: string): SourceDocumentRecord | null {
    const doc = this.state.sourceDocuments[docId];
    if (!doc) return null;
    if (doc.userId !== userId) return null;
    return doc;
  }

  listSourceDocuments(userId: string): StudioDocumentSummary[] {
    return Object.values(this.state.sourceDocuments)
      .filter((d) => d.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((d) => ({
        docId: d.docId,
        filename: d.filename,
        title: d.title,
        wordCount: d.wordCount,
        preview: d.text.replace(/\s+/g, ' ').slice(0, 180).trim(),
        createdAt: d.createdAt,
        messageCount: (this.state.docChats[`${userId}:${d.docId}`] ?? []).length,
      }));
  }

  getDocChatHistory(userId: string, docId: string): DocAgentMessage[] {
    return this.state.docChats[`${userId}:${docId}`] ?? [];
  }

  appendDocChatMessages(userId: string, docId: string, messages: DocAgentMessage[]): DocAgentMessage[] {
    const key = `${userId}:${docId}`;
    const existing = this.state.docChats[key] ?? [];
    const next = [...existing, ...messages].slice(-40);
    this.state.docChats[key] = next;
    this.saveToDisk();
    return next;
  }

  clearDocChatHistory(userId: string, docId: string): void {
    delete this.state.docChats[`${userId}:${docId}`];
    this.saveToDisk();
  }

  createSession(token: string, userId: string, mode: 'demo' | 'clerk') {
    this.state.sessions[token] = { userId, mode, createdAt: new Date().toISOString() };
  }

  getSession(token: string): { userId: string; mode: 'demo' | 'clerk' } | null {
    const sess = this.state.sessions[token];
    return sess ? { userId: sess.userId, mode: sess.mode } : null;
  }

  deleteSession(token: string) {
    delete this.state.sessions[token];
  }

  addFeedback(userId: string, message: string, lessonId?: string): FeedbackRecord {
    const record: FeedbackRecord = {
      id: `fb_${Date.now()}`,
      userId,
      lessonId,
      message: message.slice(0, 1000).trim(),
      createdAt: new Date().toISOString(),
    };
    this.state.feedback.unshift(record);
    this.saveToDisk();
    return record;
  }

  searchLessons(query: string, ageGroup?: AgeGroup): Lesson[] {
    const q = query.trim().toLowerCase();
    if (!q) return this.getLessons(ageGroup);
    return this.getLessons(ageGroup).filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.subjectName.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q) ||
        l.subtitle.toLowerCase().includes(q),
    );
  }
}

export const db = new EnlightStore();
