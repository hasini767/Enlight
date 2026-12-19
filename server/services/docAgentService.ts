import type {
  AgentTraceStep,
  DocAgentChatResponse,
  DocAgentMode,
  DocAgentMessage,
  DocCitation,
  MemoryKind,
  StudentProfile,
} from '../../shared/types.ts';
import { db, type SourceDocumentRecord } from '../db.ts';
import { generateStructuredJson } from './aiService.ts';
import { memoryService } from './hindsightService.ts';

interface Chunk {
  index: number;
  label: string;
  text: string;
}

interface AgentModelOutput {
  reply: string;
  followUps: string[];
  memoriesToSave: Array<{ kind: MemoryKind; content: string }>;
}

const STOP = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'what', 'when',
  'where', 'which', 'about', 'into', 'your', 'does', 'could', 'would', 'should',
  'there', 'their', 'been', 'will', 'just', 'like', 'more', 'some', 'very',
  'also', 'can', 'how', 'why', 'are', 'was', 'were', 'you', 'our', 'not', 'tell',
  'explain', 'give', 'make', 'please', 'help',
]);

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP.has(t));
}

function splitIntoChunks(text: string): Chunk[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 20);

  const chunks: Chunk[] = [];
  let buffer = '';
  for (const para of paragraphs) {
    if ((buffer + ' ' + para).length <= 680) {
      buffer = buffer ? `${buffer} ${para}` : para;
    } else {
      if (buffer) {
        chunks.push({
          index: chunks.length + 1,
          label: `Section ${chunks.length + 1}`,
          text: buffer,
        });
      }
      if (para.length > 680) {
        for (let i = 0; i < para.length; i += 600) {
          chunks.push({
            index: chunks.length + 1,
            label: `Section ${chunks.length + 1}`,
            text: para.slice(i, i + 640).trim(),
          });
        }
        buffer = '';
      } else {
        buffer = para;
      }
    }
  }
  if (buffer) {
    chunks.push({
      index: chunks.length + 1,
      label: `Section ${chunks.length + 1}`,
      text: buffer,
    });
  }
  if (chunks.length === 0 && text.trim()) {
    chunks.push({ index: 1, label: 'Section 1', text: text.trim().slice(0, 680) });
  }
  return chunks;
}

function searchDocumentChunks(docText: string, query: string, limit = 3): DocCitation[] {
  const chunks = splitIntoChunks(docText);
  const qTokens = tokenize(query);

  if (qTokens.length === 0) {
    return chunks.slice(0, limit).map((c) => ({
      sectionLabel: c.label,
      excerpt: c.text.slice(0, 320).trim(),
    }));
  }

  const ranked = chunks
    .map((chunk) => {
      const lower = chunk.text.toLowerCase();
      let score = 0;
      for (const tok of qTokens) {
        if (lower.includes(tok)) {
          score += 2;
          // Small bonus for multiple hits
          const count = lower.split(tok).length - 1;
          score += Math.min(2, count - 1) * 0.5;
        }
      }
      return { chunk, score };
    })
    .sort((a, b) => b.score - a.score);

  const top = ranked.filter((r) => r.score > 0).slice(0, limit);
  const chosen = top.length > 0 ? top.map((r) => r.chunk) : chunks.slice(0, limit);

  return chosen.map((c) => ({
    sectionLabel: c.label,
    excerpt: c.text.slice(0, 320).trim(),
  }));
}

function modeInstructions(mode: DocAgentMode): string {
  switch (mode) {
    case 'quiz_me':
      return 'Act as an encouraging coach. Ask 1 sharp, document-grounded check-in question (plus a quick hint), or evaluate the student’s previous answer clearly.';
    case 'summarize':
      return 'Give a crisp structured summary grounded strictly in the retrieved passages, highlighting 3 core takeaways in plain language.';
    case 'eli5':
      return 'Explain using everyday analogies and simple, concrete language—zero unnecessary jargon—grounded in the document.';
    default:
      return 'Act as an engaging, humane study tutor. Answer directly from the uploaded document, connect gently to any recalled memories, and guide understanding step by step.';
  }
}

function buildLocalFallbackReply(
  doc: SourceDocumentRecord,
  question: string,
  mode: DocAgentMode,
  citations: DocCitation[],
  recalledTexts: string[],
): AgentModelOutput {
  const leadExcerpt = citations[0]?.excerpt ?? doc.text.slice(0, 260).trim();
  const secondExcerpt = citations[1]?.excerpt;
  const memoryCue =
    recalledTexts.length > 0
      ? `\n\nConnecting to what I recall from your study memory: "${recalledTexts[0].slice(0, 140)}"`
      : '';

  let reply = '';
  if (mode === 'quiz_me') {
    const keySentence = leadExcerpt.split(/(?<=[.!?])\s+/)[0] || leadExcerpt.slice(0, 160);
    reply = `Quick check-in from "${doc.title}" (${citations[0]?.sectionLabel ?? 'Section 1'}):\n\nBased on this passage—"${keySentence}"—how would you explain the main cause or takeaway in your own words?${memoryCue}`;
  } else if (mode === 'summarize') {
    const bullets = citations
      .slice(0, 3)
      .map((c) => `• ${c.sectionLabel}: ${c.excerpt.split(/(?<=[.!?])\s+/)[0] || c.excerpt.slice(0, 150)}`)
      .join('\n');
    reply = `Here is a grounded recap from "${doc.title}":\n\n${bullets}${memoryCue}`;
  } else if (mode === 'eli5') {
    reply = `Here is the simple version from "${doc.title}" (${citations[0]?.sectionLabel ?? 'Section 1'}):\n\n${leadExcerpt.slice(0, 280)}${
      secondExcerpt ? `\n\nIn the next part (${citations[1]?.sectionLabel}), it adds: ${secondExcerpt.slice(0, 200)}` : ''
    }${memoryCue}`;
  } else {
    reply = `From "${doc.title}" (${citations[0]?.sectionLabel ?? 'Section 1'}):\n\n${leadExcerpt}${
      secondExcerpt ? `\n\nRelated detail (${citations[1]?.sectionLabel}): ${secondExcerpt.slice(0, 220)}` : ''
    }${memoryCue}\n\nNote: Running in grounded local mode right now (connect GROQ_API_KEY or GEMINI_API_KEY for full conversational synthesis).`;
  }

  const trimmedQuestion = question.slice(0, 120).trim();
  const memoriesToSave: Array<{ kind: MemoryKind; content: string }> = [];
  if (/(confus|stuck|don't understand|dont understand|hard|tricky|why)/i.test(question)) {
    memoriesToSave.push({
      kind: 'confusion',
      content: `Asked for clarity on "${doc.title}": ${trimmedQuestion}`,
    });
  } else if (trimmedQuestion.length >= 10) {
    memoriesToSave.push({
      kind: 'doc_question',
      content: `Explored in "${doc.title}": ${trimmedQuestion}`,
    });
  }

  return {
    reply,
    followUps: [
      'Quiz me on this section',
      'Explain that even more simply',
      'Summarize the 3 biggest takeaways',
    ],
    memoriesToSave,
  };
}

function validateModelOutput(raw: unknown): AgentModelOutput | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const reply = typeof obj.reply === 'string' ? obj.reply.trim() : '';
  if (reply.length < 4) return null;

  const followUps = Array.isArray(obj.followUps)
    ? obj.followUps
        .filter((f): f is string => typeof f === 'string' && f.trim().length > 0)
        .map((f) => f.trim().slice(0, 90))
        .slice(0, 3)
    : ['Quiz me on this part', 'Give me an everyday analogy', 'Summarize this doc'];

  const allowedKinds = new Set<MemoryKind>([
    'preference',
    'mistake',
    'lesson_note',
    'strength',
    'doc_fact',
    'doc_question',
    'confusion',
  ]);
  const memoriesToSave = Array.isArray(obj.memoriesToSave)
    ? obj.memoriesToSave
        .filter((m): m is { kind?: unknown; content?: unknown } => Boolean(m && typeof m === 'object'))
        .map((m) => ({
          kind: (typeof m.kind === 'string' && allowedKinds.has(m.kind as MemoryKind)
            ? m.kind
            : 'doc_fact') as MemoryKind,
          content: typeof m.content === 'string' ? m.content.trim().slice(0, 260) : '',
        }))
        .filter((m) => m.content.length >= 8)
        .slice(0, 2)
    : [];

  return {
    reply: reply.slice(0, 2200),
    followUps,
    memoriesToSave,
  };
}

export async function runDocAgentTurn(params: {
  profile: StudentProfile;
  doc: SourceDocumentRecord;
  message: string;
  mode: DocAgentMode;
}): Promise<DocAgentChatResponse> {
  const { profile, doc, message, mode } = params;
  const cleanMsg = message.trim().slice(0, 1200);
  const now = new Date().toISOString();

  // Step 1: Recall context & prior study memories from Hindsight
  const recall = await memoryService.recallDetailed(
    profile.id,
    `${doc.title} ${cleanMsg}`,
    { docId: doc.docId, limit: 6 },
  );

  // Step 2: Retrieve relevant passages from the uploaded document
  const citations = searchDocumentChunks(doc.text, cleanMsg, 3);

  // Recent short chat history for multi-turn continuity
  const priorHistory = db.getDocChatHistory(profile.id, doc.docId).slice(-6);
  const historyBlock = priorHistory
    .map((m) => `${m.role === 'user' ? 'Student' : 'Agent'}: ${m.content.slice(0, 450)}`)
    .join('\n');

  const systemPrompt = [
    `You are enlight's Document Study Agent—a warm, precise, interactive tutor for a student in the "${
      profile.ageGroup === 'under_14' ? 'Below 14' : '14 and above'
    }" track (learner profile: ${profile.learnerTitle}, prefers: ${profile.preferences.join(', ')}).`,
    modeInstructions(mode),
    'Ground every claim in the provided uploaded document excerpts. If the document does not contain the answer, say so honestly instead of guessing.',
    'Use any recalled Hindsight memories naturally (e.g., noting a past topic they struggled with or connecting to a preferred learning style) without sounding creepy.',
    'Return strictly valid JSON with keys:',
    '{ "reply": string (clear, humane, formatted with short paragraphs/bullets, max ~240 words), "followUps": string[] (3 crisp next prompts the student can click), "memoriesToSave": [{ "kind": "doc_fact"|"confusion"|"doc_question"|"strength"|"preference", "content": string }] (0-2 genuinely useful memories worth recalling later) }',
  ].join('\n');

  const userPrompt = [
    `Document Title: ${doc.title} (${doc.filename})`,
    '',
    'Recalled Hindsight Memories:',
    recall.texts.length > 0 ? recall.texts.map((t, i) => `${i + 1}. ${t}`).join('\n') : '(No prior memories yet.)',
    '',
    'Relevant Document Excerpts:',
    citations.map((c) => `[${c.sectionLabel}] ${c.excerpt}`).join('\n\n'),
    '',
    historyBlock ? `Recent Conversation:\n${historyBlock}\n` : '',
    `Student Message (${mode}): ${cleanMsg}`,
  ].join('\n');

  // Step 3: Reason via Groq -> Gemini Interactions API -> grounded local fallback
  const aiResult = await generateStructuredJson<AgentModelOutput>(
    systemPrompt,
    userPrompt,
    validateModelOutput,
  );

  const output =
    aiResult.data ??
    buildLocalFallbackReply(doc, cleanMsg, mode, citations, recall.texts);

  const provider: 'groq' | 'gemini' | 'local' = aiResult.data ? aiResult.provider as 'groq' | 'gemini' : 'local';

  // Step 4: Store newly learned memories back into Hindsight
  const savedTexts: string[] = [];
  for (const mem of output.memoriesToSave) {
    const saved = await memoryService.remember(profile.id, mem.kind, mem.content, {
      docId: doc.docId,
      docTitle: doc.title,
    });
    if (saved) savedTexts.push(saved.content);
  }

  const trace: AgentTraceStep[] = [
    {
      tool: 'recall_memory',
      label: `Recalled ${recall.texts.length} ${recall.texts.length === 1 ? 'memory' : 'memories'}`,
      detail:
        recall.source === 'hindsight'
          ? 'Queried Hindsight Cloud memory bank for context.'
          : 'Ranked persisted local memory mirror by relevance.',
    },
    {
      tool: 'search_document',
      label: `Scanned ${citations.length} doc ${citations.length === 1 ? 'passage' : 'passages'}`,
      detail: citations.map((c) => c.sectionLabel).join(', '),
    },
    {
      tool: 'reason',
      label:
        provider === 'groq'
          ? 'Synthesized with Groq'
          : provider === 'gemini'
            ? 'Synthesized with Gemini'
            : 'Grounded local synthesis',
      detail: `Mode: ${mode.replace('_', ' ')}`,
    },
  ];

  if (savedTexts.length > 0) {
    trace.push({
      tool: 'store_memory',
      label: `Saved ${savedTexts.length} new ${savedTexts.length === 1 ? 'memory' : 'memories'}`,
      detail:
        recall.source === 'hindsight'
          ? 'Synced to Hindsight Cloud + local mirror.'
          : 'Persisted to local memory mirror.',
    });
  }

  const userMessage: DocAgentMessage = {
    id: `msg_u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    role: 'user',
    content: cleanMsg,
    mode,
    createdAt: now,
  };

  const assistantMessage: DocAgentMessage = {
    id: `msg_a_${Date.now() + 1}_${Math.random().toString(36).slice(2, 6)}`,
    role: 'assistant',
    content: output.reply,
    mode,
    provider,
    memorySource: recall.source,
    recalledMemories: recall.texts.slice(0, 4),
    savedMemories: savedTexts,
    citations,
    followUps: output.followUps,
    trace,
    createdAt: new Date().toISOString(),
  };

  db.appendDocChatMessages(profile.id, doc.docId, [userMessage, assistantMessage]);

  return {
    userMessage,
    assistantMessage,
    memories: memoryService.getLocalSummary(profile.id),
    memorySource: recall.source,
  };
}
