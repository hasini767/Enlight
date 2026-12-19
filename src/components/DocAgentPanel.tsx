import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Brain,
  ChevronDown,
  ChevronUp,
  FileText,
  Lightbulb,
  Loader2,
  Pin,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/context.tsx';
import type {
  DocAgentMessage,
  DocAgentMode,
  HindsightMemoryItem,
  StudioDocumentSummary,
} from '../../shared/types.ts';

interface DocAgentPanelProps {
  documents: StudioDocumentSummary[];
  selectedDocId: string | null;
  onSelectDoc: (docId: string) => void;
  onGoUpload: () => void;
}

const MODE_OPTIONS: { id: DocAgentMode; label: string; hint: string }[] = [
  { id: 'tutor', label: 'Tutor', hint: 'Ask anything & get step-by-step help' },
  { id: 'quiz_me', label: 'Quiz me', hint: 'Active recall check-in from your doc' },
  { id: 'summarize', label: 'Summarize', hint: '3 crisp key takeaways grounded in text' },
  { id: 'eli5', label: 'Explain simply', hint: 'Everyday analogies, zero jargon' },
];

const KIND_LABELS: Record<HindsightMemoryItem['kind'], string> = {
  preference: 'Preference',
  mistake: 'Review',
  lesson_note: 'Pinned note',
  strength: 'Strength',
  doc_fact: 'Doc insight',
  doc_question: 'Question',
  confusion: 'Clarity focus',
};

const STARTER_PROMPTS = [
  { label: 'Summarize the main ideas', mode: 'summarize' as DocAgentMode },
  { label: 'Quiz me on the trickiest concept in this document', mode: 'quiz_me' as DocAgentMode },
  { label: 'Explain this document simply using an everyday example', mode: 'eli5' as DocAgentMode },
  { label: 'What should I pay closest attention to when studying this?', mode: 'tutor' as DocAgentMode },
];

export const DocAgentPanel: React.FC<DocAgentPanelProps> = ({
  documents,
  selectedDocId,
  onSelectDoc,
  onGoUpload,
}) => {
  const { notify } = useApp();
  const [mode, setMode] = useState<DocAgentMode>('tutor');
  const [messages, setMessages] = useState<DocAgentMessage[]>([]);
  const [memories, setMemories] = useState<HindsightMemoryItem[]>([]);
  const [memorySource, setMemorySource] = useState<'hindsight' | 'local'>('local');
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [expandedTraceIds, setExpandedTraceIds] = useState<Set<string>>(new Set());
  const [expandedCiteIds, setExpandedCiteIds] = useState<Set<string>>(new Set());
  const [showMemoryRail, setShowMemoryRail] = useState(true);
  const [newMemoryText, setNewMemoryText] = useState('');
  const [savingMemory, setSavingMemory] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const activeDoc = documents.find((d) => d.docId === selectedDocId) ?? documents[0] ?? null;

  useEffect(() => {
    let active = true;
    async function loadMemories() {
      try {
        const res = await api.getStudioMemories();
        if (!active) return;
        setMemories(res.memories);
        setMemorySource(res.memorySource);
      } catch {
        // ignore transient error
      }
    }
    void loadMemories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeDoc) {
      setMessages([]);
      return;
    }
    let active = true;
    setLoadingHistory(true);
    api
      .getDocChatHistory(activeDoc.docId)
      .then((res) => {
        if (!active) return;
        setMessages(res.messages);
      })
      .catch(() => {
        if (active) setMessages([]);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [activeDoc?.docId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  const toggleSet = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSend = async (overrideText?: string, overrideMode?: DocAgentMode) => {
    if (!activeDoc || sending) return;
    const text = (overrideText ?? input).trim();
    if (!text) return;

    const activeMode = overrideMode ?? mode;
    if (overrideMode) setMode(overrideMode);
    if (!overrideText) setInput('');
    setSending(true);

    const optimisticUser: DocAgentMessage = {
      id: `temp_${Date.now()}`,
      role: 'user',
      content: text,
      mode: activeMode,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await api.chatWithDocAgent({
        docId: activeDoc.docId,
        message: text,
        mode: activeMode,
      });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        res.userMessage,
        res.assistantMessage,
      ]);
      setMemories(res.memories);
      setMemorySource(res.memorySource);
      // Automatically show the trace on the newest assistant response for agent transparency
      setExpandedTraceIds((prev) => {
        const next = new Set(prev);
        next.add(res.assistantMessage.id);
        return next;
      });
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
      notify(err instanceof Error ? err.message : 'Unable to reach document agent.', 'warning');
    } finally {
      setSending(false);
    }
  };

  const handleClearChat = async () => {
    if (!activeDoc) return;
    try {
      await api.clearDocChatHistory(activeDoc.docId);
      setMessages([]);
      notify('Conversation cleared. Your Hindsight memories stay intact.', 'info');
    } catch {
      notify('Could not clear conversation right now.', 'warning');
    }
  };

  const handlePinMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMemoryText.trim();
    if (clean.length < 3 || savingMemory) return;
    setSavingMemory(true);
    try {
      const res = await api.saveStudioMemory({
        content: clean,
        kind: 'lesson_note',
        docId: activeDoc?.docId,
      });
      setMemories(res.memories);
      setMemorySource(res.memorySource);
      setNewMemoryText('');
      notify('Pinned note to Hindsight memory.', 'success');
    } catch {
      notify('Could not save memory note.', 'warning');
    } finally {
      setSavingMemory(false);
    }
  };

  const handleForgetMemory = async (id: string) => {
    try {
      const res = await api.forgetStudioMemory(id);
      setMemories(res.memories);
      notify('Removed memory item.', 'info');
    } catch {
      notify('Could not remove memory item.', 'warning');
    }
  };

  if (documents.length === 0) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center space-y-4 border border-blue-200/80 dark:border-white/[0.1]">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-blue-900/15">
          <Bot className="w-7 h-7" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Upload a document to activate your AI agent
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Once you convert a PDF, DOCX, TXT file, or pasted notes, you can chat directly with it here. Your agent recalls context from Hindsight memory, quotes exact sections, quizzes you, and remembers what you want to revisit.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoUpload}
          className="btn-futuristic inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white text-sm font-semibold cursor-pointer"
        >
          Upload or paste notes
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Main Agent Conversation Stage */}
      <div
        className={`${showMemoryRail ? 'xl:col-span-8' : 'xl:col-span-12'} glass-panel rounded-3xl overflow-hidden flex flex-col border border-blue-200/80 dark:border-white/[0.1]`}
      >
        {/* Top Agent Control Bar */}
        <div className="px-5 py-4 border-b border-blue-100 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.02] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-display font-bold text-base text-slate-900 dark:text-white">
                    Document Study Agent
                  </span>
                  <span className="text-[11px] font-mono text-blue-700 dark:text-cyan-300">
                    · {memorySource === 'hindsight' ? 'Hindsight Cloud' : 'Memory Vault'} ({memories.length})
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  Chatting on <strong className="text-slate-800 dark:text-slate-200">{activeDoc?.title}</strong>
                  {activeDoc ? ` · ${activeDoc.wordCount.toLocaleString()} words` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowMemoryRail((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  showMemoryRail
                    ? 'border-blue-400/60 bg-blue-500/10 text-blue-800 dark:text-cyan-300'
                    : 'border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300'
                }`}
              >
                <Brain className="w-3.5 h-3.5" />
                Memory
              </button>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleClearChat()}
                  title="Clear conversation thread"
                  aria-label="Clear conversation thread"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-500 hover:text-rose-600 hover:border-rose-300 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Document Selector + Mode Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {documents.map((doc) => {
                const active = doc.docId === activeDoc?.docId;
                return (
                  <button
                    key={doc.docId}
                    type="button"
                    onClick={() => onSelectDoc(doc.docId)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'border-blue-500 bg-blue-600 text-white'
                        : 'border-blue-200/80 dark:border-white/[0.1] bg-white/80 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 hover:border-blue-400'
                    }`}
                  >
                    <FileText className="w-3 h-3 shrink-0" />
                    <span className="max-w-[140px] truncate">{doc.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 shrink-0 flex-wrap">
              {MODE_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  title={m.hint}
                  onClick={() => setMode(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    mode === m.id
                      ? 'bg-sky-500/15 text-blue-800 dark:text-cyan-200 border border-sky-400/50'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Stream */}
        <div className="p-5 space-y-5 min-h-[380px] max-h-[560px] overflow-y-auto">
          {loadingHistory ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              Loading conversation history...
            </div>
          ) : messages.length === 0 ? (
            <div className="py-6 space-y-6">
              <div className="text-center space-y-1.5 max-w-md mx-auto">
                <p className="text-xs font-mono uppercase tracking-wide text-blue-700 dark:text-cyan-300">
                  Ready · Grounded in your document
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Ask anything about &ldquo;{activeDoc?.title}&rdquo;
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  I will recall relevant Hindsight study memories, scan matching sections of your document, answer with citations, and remember key takeaways for next time.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl mx-auto">
                {STARTER_PROMPTS.map((sp) => (
                  <button
                    key={sp.label}
                    type="button"
                    onClick={() => void handleSend(sp.label, sp.mode)}
                    className="text-left rounded-xl border border-blue-200/80 dark:border-white/[0.1] bg-white/85 dark:bg-white/[0.04] hover:border-blue-500 p-3.5 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer flex items-start gap-2.5"
                  >
                    <Lightbulb className="w-4 h-4 text-sky-600 dark:text-cyan-300 shrink-0 mt-0.5" />
                    <span>{sp.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-br-sm btn-futuristic text-white px-4 py-3 text-sm leading-relaxed shadow-sm">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              const traceOpen = expandedTraceIds.has(msg.id);
              const citesOpen = expandedCiteIds.has(msg.id);

              return (
                <div key={msg.id} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/35 text-blue-700 dark:text-cyan-300 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2.5 max-w-[90%]">
                    {/* Agent Action Trace Pill Bar */}
                    {msg.trace && msg.trace.length > 0 && (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => toggleSet(setExpandedTraceIds, msg.id)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-mono text-blue-700 dark:text-cyan-300 hover:underline cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>
                            {msg.trace.map((t) => t.label).join(' · ')}
                          </span>
                          {traceOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                        {traceOpen && (
                          <div className="rounded-xl border border-blue-200/70 dark:border-white/[0.08] bg-blue-50/60 dark:bg-white/[0.03] px-3.5 py-2.5 space-y-1.5">
                            {msg.trace.map((step, i) => (
                              <div key={`${msg.id}-tr-${i}`} className="flex items-start gap-2 text-[11px]">
                                {step.tool === 'recall_memory' || step.tool === 'store_memory' ? (
                                  <Brain className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300 shrink-0 mt-0.5" />
                                ) : step.tool === 'search_document' ? (
                                  <Search className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-300 shrink-0 mt-0.5" />
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-300 shrink-0 mt-0.5" />
                                )}
                                <span className="text-slate-700 dark:text-slate-300">
                                  <strong className="text-slate-900 dark:text-white">{step.label}:</strong> {step.detail}
                                </span>
                              </div>
                            ))}
                            {msg.recalledMemories && msg.recalledMemories.length > 0 && (
                              <div className="pt-1.5 border-t border-blue-200/60 dark:border-white/[0.08] text-[11px] text-violet-800 dark:text-violet-200">
                                <strong>Recalled context:</strong> {msg.recalledMemories.join(' | ')}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Main Response Bubble */}
                    <div className="rounded-2xl rounded-tl-sm border border-blue-200/80 dark:border-white/[0.1] bg-white/95 dark:bg-white/[0.04] px-4 py-3.5 text-sm leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap shadow-sm">
                      {msg.content}
                    </div>

                    {/* Saved to Hindsight Confirmation */}
                    {msg.savedMemories && msg.savedMemories.length > 0 && (
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300 flex items-start gap-1.5">
                        <Brain className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          <strong>Saved to Hindsight:</strong> {msg.savedMemories[0]}
                        </span>
                      </div>
                    )}

                    {/* Citations toggle */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => toggleSet(setExpandedCiteIds, msg.id)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-cyan-300 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{citesOpen ? 'Hide' : 'Show'} {msg.citations.length} matched doc excerpts</span>
                        </button>
                        {citesOpen && (
                          <div className="grid grid-cols-1 gap-2">
                            {msg.citations.map((cite, idx) => (
                              <div
                                key={`${msg.id}-c-${idx}`}
                                className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/85 dark:bg-slate-900/60 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300"
                              >
                                <span className="font-mono font-bold text-blue-700 dark:text-cyan-300 mr-1.5">
                                  {cite.sectionLabel}
                                </span>
                                &ldquo;{cite.excerpt}&rdquo;
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Clickable Follow-ups */}
                    {msg.followUps && msg.followUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.followUps.map((f) => (
                          <button
                            key={f}
                            type="button"
                            disabled={sending}
                            onClick={() => void handleSend(f)}
                            className="px-2.5 py-1 rounded-lg border border-blue-200/90 dark:border-white/[0.1] bg-blue-50/60 dark:bg-white/[0.03] hover:border-blue-500 text-[11px] font-medium text-blue-900 dark:text-sky-200 cursor-pointer transition-colors disabled:opacity-50"
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/35 text-blue-700 dark:text-cyan-300 flex items-center justify-center shrink-0">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <div className="rounded-2xl rounded-tl-sm border border-blue-200/80 dark:border-white/[0.1] bg-blue-50/70 dark:bg-white/[0.03] px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                Recalling Hindsight memory &amp; scanning &ldquo;{activeDoc?.title}&rdquo;...
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-4 border-t border-blue-100 dark:border-white/[0.08] bg-white/80 dark:bg-white/[0.02] flex items-end gap-2.5"
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={`Ask the agent about "${activeDoc?.title ?? 'your document'}"...`}
            aria-label="Message the Document Study Agent"
            className="flex-1 resize-none rounded-xl border border-blue-200 dark:border-white/[0.12] bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="btn-futuristic px-4 py-2.5 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>

      {/* Hindsight Memory Bank Rail */}
      {showMemoryRail && (
        <aside className="xl:col-span-4 glass-panel rounded-3xl p-5 space-y-4 border border-violet-200/80 dark:border-violet-400/20">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-violet-700 dark:text-violet-300 uppercase tracking-wide">
                <Brain className="w-4 h-4" />
                <span>Hindsight Memory</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {memorySource === 'hindsight'
                  ? 'Connected to Hindsight Cloud. Your agent recalls these automatically across chats.'
                  : 'Persisted private memory mirror. Recalls your key facts, questions, and study preferences.'}
              </p>
            </div>
          </div>

          {/* Pin custom study memory */}
          <form onSubmit={handlePinMemory} className="flex gap-2">
            <input
              type="text"
              value={newMemoryText}
              onChange={(e) => setNewMemoryText(e.target.value)}
              placeholder="Pin a note to remember..."
              aria-label="Pin a note to Hindsight memory"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-violet-200 dark:border-white/[0.12] bg-white/90 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-400/40"
            />
            <button
              type="submit"
              disabled={savingMemory || newMemoryText.trim().length < 3}
              className="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Pin className="w-3.5 h-3.5" />
              Pin
            </button>
          </form>

          {/* Memory Items */}
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
            {memories.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                No memories saved yet. Ask a question or pin a note—your agent will remember it!
              </p>
            ) : (
              memories.map((mem) => (
                <div
                  key={mem.id}
                  className="rounded-xl border border-violet-200/70 dark:border-white/[0.08] bg-white/85 dark:bg-white/[0.03] p-3 space-y-1 group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                      {KIND_LABELS[mem.kind]}
                      {mem.docTitle ? ` · ${mem.docTitle.slice(0, 22)}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleForgetMemory(mem.id)}
                      aria-label="Forget memory"
                      title="Forget this memory"
                      className="text-slate-400 hover:text-rose-600 opacity-70 group-hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {mem.content}
                  </p>
                </div>
              ))
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
