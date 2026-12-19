import { config } from '../config.ts';
import type { HindsightMemoryItem, MemoryKind } from '../../shared/types.ts';

export type MemoryItem = HindsightMemoryItem;

export interface RecallResult {
  items: MemoryItem[];
  texts: string[];
  source: 'hindsight' | 'local';
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'what', 'when',
  'where', 'which', 'about', 'into', 'your', 'does', 'could', 'would', 'should',
  'there', 'their', 'been', 'will', 'just', 'like', 'more', 'some', 'very',
  'also', 'can', 'how', 'why', 'are', 'was', 'were', 'you', 'our', 'not',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function rankLocalMemories(
  items: MemoryItem[],
  query: string,
  docId?: string,
  limit = 6,
): MemoryItem[] {
  const qTokens = tokenize(query);
  const scored = items.map((item, idx) => {
    const cTokens = new Set(tokenize(`${item.content} ${item.docTitle ?? ''} ${item.kind}`));
    let score = 0;
    for (const tok of qTokens) {
      if (cTokens.has(tok)) score += 3;
    }
    // Slight boost for memories tied to the currently open document or confusion/mistakes
    if (docId && item.docId === docId) score += 2.5;
    if (item.kind === 'confusion' || item.kind === 'mistake') score += 1;
    // Gentle recency preference
    score += Math.max(0, 1.5 - idx * 0.08);
    return { item, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.item);
}

/**
 * Abstraction layer for Hindsight memory/context service.
 * Persists a local mirror for instant relevance recall & inspection, and syncs
 * with Hindsight Cloud when HINDSIGHT_API_KEY is configured.
 */
export class HindsightService {
  private localMemories = new Map<string, MemoryItem[]>();
  private persistHook: ((all: Record<string, MemoryItem[]>) => void) | null = null;

  hydrate(snapshot: Record<string, MemoryItem[]> | undefined) {
    if (!snapshot || typeof snapshot !== 'object') return;
    this.localMemories.clear();
    for (const [userId, items] of Object.entries(snapshot)) {
      if (Array.isArray(items)) {
        this.localMemories.set(userId, items.slice(0, 60));
      }
    }
  }

  onPersist(hook: (all: Record<string, MemoryItem[]>) => void) {
    this.persistHook = hook;
  }

  private flush() {
    if (!this.persistHook) return;
    const obj: Record<string, MemoryItem[]> = {};
    for (const [k, v] of this.localMemories.entries()) {
      obj[k] = v;
    }
    this.persistHook(obj);
  }

  private bankIdFor(userId: string) {
    return `enlight-${userId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  }

  async remember(
    userId: string,
    kind: MemoryKind,
    content: string,
    meta?: { docId?: string; docTitle?: string },
  ): Promise<MemoryItem | null> {
    const cleanContent = content.replace(/\s+/g, ' ').slice(0, 500).trim();
    if (!cleanContent) return null;

    const existing = this.localMemories.get(userId) ?? [];
    // Deduplicate near-identical entries
    const normalized = cleanContent.toLowerCase();
    if (existing.some((m) => m.content.toLowerCase() === normalized)) {
      return existing.find((m) => m.content.toLowerCase() === normalized) ?? null;
    }

    const item: MemoryItem = {
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      userId,
      docId: meta?.docId,
      docTitle: meta?.docTitle,
      kind,
      content: cleanContent,
      createdAt: new Date().toISOString(),
    };
    this.localMemories.set(userId, [item, ...existing].slice(0, 60));
    this.flush();

    if (!config.hindsightApiKey) return item;

    try {
      const bankId = this.bankIdFor(userId);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      await fetch(`${config.hindsightApiUrl}/v1/default/banks/${encodeURIComponent(bankId)}/memories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.hindsightApiKey}`,
        },
        body: JSON.stringify({
          items: [
            {
              content: meta?.docTitle
                ? `[${kind} | ${meta.docTitle}] ${cleanContent}`
                : `[${kind}] ${cleanContent}`,
            },
          ],
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
    } catch {
      // Hindsight is optional; keep local persisted mirror seamlessly.
    }

    return item;
  }

  async recall(userId: string, query: string): Promise<string[]> {
    const result = await this.recallDetailed(userId, query);
    return result.texts;
  }

  async recallDetailed(
    userId: string,
    query: string,
    opts?: { docId?: string; limit?: number },
  ): Promise<RecallResult> {
    const limit = opts?.limit ?? 6;
    const allLocal = this.localMemories.get(userId) ?? [];
    const rankedLocal = rankLocalMemories(allLocal, query, opts?.docId, limit);

    if (!config.hindsightApiKey) {
      return {
        items: rankedLocal,
        texts: rankedLocal.map((m) => m.content),
        source: 'local',
      };
    }

    try {
      const bankId = this.bankIdFor(userId);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `${config.hindsightApiUrl}/v1/default/banks/${encodeURIComponent(bankId)}/memories/recall`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${config.hindsightApiKey}`,
          },
          body: JSON.stringify({ query: query.slice(0, 240), limit }),
          signal: controller.signal,
        },
      );
      clearTimeout(timeout);

      if (!res.ok) {
        return {
          items: rankedLocal,
          texts: rankedLocal.map((m) => m.content),
          source: 'local',
        };
      }

      const data = (await res.json()) as { results?: Array<{ text?: string; content?: string }> };
      const remoteTexts = (data.results ?? [])
        .map((r) => (r.text || r.content || '').trim())
        .filter((s) => s.length > 0);

      if (remoteTexts.length > 0) {
        return {
          items: rankedLocal,
          texts: remoteTexts.slice(0, limit),
          source: 'hindsight',
        };
      }
      return {
        items: rankedLocal,
        texts: rankedLocal.map((m) => m.content),
        source: 'local',
      };
    } catch {
      return {
        items: rankedLocal,
        texts: rankedLocal.map((m) => m.content),
        source: 'local',
      };
    }
  }

  getLocalSummary(userId: string): MemoryItem[] {
    return (this.localMemories.get(userId) ?? []).slice(0, 20);
  }

  forgetMemory(userId: string, memoryId: string): boolean {
    const existing = this.localMemories.get(userId) ?? [];
    const next = existing.filter((m) => m.id !== memoryId);
    if (next.length === existing.length) return false;
    this.localMemories.set(userId, next);
    this.flush();
    return true;
  }

  clearUserMemories(userId: string): void {
    this.localMemories.delete(userId);
    this.flush();
  }
}

export const memoryService = new HindsightService();
